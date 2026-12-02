import { onRequest } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { setGlobalOptions, logger } from 'firebase-functions/v2';
import { defineString } from 'firebase-functions/params';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { computeModel, computeAirport, rollTo, refreshDoc, todayStr } from './model.js';
import { AIRPORTS, PRODUCTS, REGIONS, generateInventory } from './seed.js';

setGlobalOptions({ region: 'europe-west6', maxInstances: 3, memory: '256MiB' });
initializeApp();
const db = getFirestore();

// Key required for write endpoints (set in functions/.env, never committed).
const ADMIN_KEY = defineString('ADMIN_KEY');

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

// --- Reads, with a 60 s in-memory cache per instance (keeps Firestore reads low) ---
let cache = { at: 0, data: null };
async function loadAll() {
  if (cache.data && Date.now() - cache.at < 60_000) return cache.data;
  const [inv, aps, prs] = await Promise.all([
    db.collection('inventory').get(),
    db.collection('airports').get(),
    db.collection('products').get(),
  ]);
  if (inv.empty) throw new HttpError(503, 'Base vide : lancer POST /api/seed');
  const today = todayStr();
  const data = {
    docs: inv.docs.map((d) => rollTo(d.data(), today)),
    airports: aps.docs.map((d) => d.data()),
    products: prs.docs.map((d) => d.data()),
  };
  cache = { at: Date.now(), data };
  return data;
}

const intParam = (v, allowed, dflt) => (allowed.includes(Number(v)) ? Number(v) : dflt);

async function getDashboard(q) {
  const { docs, airports, products } = await loadAll();
  return computeModel(docs, airports, products, {
    period: intParam(q.period, [7, 30, 90], 30),
    region: q.region || 'all',
    category: q.category || 'all',
    regions: REGIONS,
  });
}

async function getAirport(q) {
  const { docs, airports, products } = await loadAll();
  const airport = airports.find((a) => a.code === q.code);
  if (!airport) throw new HttpError(404, 'Aéroport inconnu');
  return computeAirport(docs.filter((d) => d.airport === airport.code), airport, products, {
    period: intParam(q.period, [7, 30, 90], 30),
    category: q.category || 'all',
  });
}

// --- Writes (transactions so concurrent sales never oversell) ---
function parseMove(body) {
  const units = Number(body?.units);
  if (!Number.isInteger(units) || units < 1 || units > 10000) throw new HttpError(400, 'units doit être un entier entre 1 et 10000');
  if (!/^[A-Z]{3}$/.test(body?.airport || '') || !/^AV-[A-Z]\d{2}$/.test(body?.sku || '')) throw new HttpError(400, 'airport ou sku invalide');
  return { airport: body.airport, sku: body.sku, units };
}

async function applyMove(type, body) {
  const { airport, sku, units } = parseMove(body);
  const ref = db.doc(`inventory/${airport}_${sku}`);
  const result = await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) throw new HttpError(404, 'Référence inconnue pour cet aéroport');
    let d = rollTo(snap.data(), todayStr());
    if (type === 'sale') {
      if (d.stock < units) throw new HttpError(409, `Stock insuffisant (${d.stock} en stock)`);
      d.stock -= units;
      d.units = [...d.units];
      d.units[d.units.length - 1] += units;
    } else {
      // Goods received: add to stock, and take them off the in-transit quantity.
      d.stock += units;
      d.transit = Math.max(0, d.transit - units);
    }
    d = refreshDoc(d);
    tx.set(ref, { ...d, updatedAt: FieldValue.serverTimestamp() });
    tx.create(db.collection('movements').doc(), { type, airport, sku, units, stockAfter: d.stock, at: FieldValue.serverTimestamp() });
    return d;
  });
  cache.at = 0; // invalidate this instance's cache
  const { units: _history, ...rest } = result;
  return rest;
}

async function seed() {
  const writer = db.bulkWriter();
  AIRPORTS.forEach((a) => writer.set(db.doc(`airports/${a.code}`), a));
  PRODUCTS.forEach((p) => writer.set(db.doc(`products/${p.sku}`), p));
  const docs = generateInventory();
  docs.forEach(({ id, ...d }) => writer.set(db.doc(`inventory/${id}`), { ...d, updatedAt: FieldValue.serverTimestamp() }));
  await writer.close();
  await writeSummary(docs);
  cache.at = 0;
  return { airports: AIRPORTS.length, products: PRODUCTS.length, inventory: docs.length };
}

async function writeSummary(docs) {
  const counts = { rupture: 0, critique: 0, faible: 0, ok: 0 };
  docs.forEach((d) => counts[d.status]++);
  await db.doc('meta/summary').set({ counts, dataDate: todayStr(), refreshedAt: FieldValue.serverTimestamp() });
}

// --- Single HTTP entry point, exposed by Firebase Hosting under /api/** ---
export const api = onRequest(async (req, res) => {
  const route = `${req.method} ${req.path.replace(/^\/api/, '') || '/'}`;
  try {
    const needsKey = req.method === 'POST';
    if (needsKey && req.get('x-admin-key') !== ADMIN_KEY.value()) throw new HttpError(401, 'Clé admin invalide');
    let out;
    switch (route) {
      case 'GET /dashboard': out = await getDashboard(req.query); break;
      case 'GET /airport': out = await getAirport(req.query); break;
      case 'POST /sale': out = await applyMove('sale', req.body); break;
      case 'POST /restock': out = await applyMove('restock', req.body); break;
      case 'POST /seed': out = await seed(); break;
      default: throw new HttpError(404, `Route inconnue : ${route}`);
    }
    if (req.method === 'GET') res.set('Cache-Control', 'public, max-age=30');
    res.json(out);
  } catch (e) {
    if (!(e instanceof HttpError)) logger.error(route, e);
    res.status(e.status || 500).json({ error: e instanceof HttpError ? e.message : 'Erreur serveur' });
  }
});

// --- Nightly job: roll sales windows to today and recompute cover / status / reorder ---
export const nightlyStockRefresh = onSchedule({ schedule: 'every day 02:00', timeZone: 'Europe/Zurich' }, async () => {
  const snap = await db.collection('inventory').get();
  const today = todayStr();
  const writer = db.bulkWriter();
  const docs = snap.docs.map((s) => {
    const d = refreshDoc(rollTo(s.data(), today));
    writer.set(s.ref, { ...d, updatedAt: FieldValue.serverTimestamp() });
    return d;
  });
  await writer.close();
  await writeSummary(docs);
  logger.info(`Refreshed ${docs.length} inventory docs`);
});

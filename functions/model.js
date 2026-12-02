// Pure data logic shared by the API and the nightly job (no Firestore calls here).

export const HISTORY = 180; // days of daily sales kept per inventory doc

export const todayStr = () => new Date().toISOString().slice(0, 10);
export function addDays(s, n) {
  const d = new Date(`${s}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
const diffDays = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);

export function statusOf(stock, cover) {
  if (stock <= 0) return 'rupture';
  if (cover < 7) return 'critique';
  if (cover < 14) return 'faible';
  return 'ok';
}
function availabilityStatus(share) {
  if (share >= 0.9) return 'ok';
  if (share >= 0.75) return 'faible';
  if (share >= 0.6) return 'critique';
  return 'rupture';
}

// Shift the daily-sales window so that its last slot is `today` (new days = 0 sales).
export function rollTo(doc, today) {
  const end = addDays(doc.startDate, doc.units.length - 1);
  const gap = diffDays(end, today);
  if (gap <= 0) return doc;
  const units = doc.units.concat(new Array(Math.min(gap, HISTORY)).fill(0)).slice(-HISTORY);
  return { ...doc, units, startDate: addDays(today, -(units.length - 1)) };
}

// Recompute the derived stock fields from stock + recent sales.
export function refreshDoc(doc) {
  const last = doc.units.slice(-28);
  const avg = last.reduce((s, u) => s + u, 0) / 28;
  const cover = avg > 0 ? doc.stock / avg : 999;
  return {
    ...doc,
    avg: Math.round(avg * 100) / 100,
    cover: Math.round(cover * 10) / 10,
    status: statusOf(doc.stock, cover),
    reorder: Math.max(0, Math.ceil(avg * 30 - doc.stock - doc.transit)),
  };
}

const at = (arr, i) => (i >= 0 ? arr[i] ?? 0 : 0);

function stockRow(d, airport, product) {
  return {
    airport: { code: airport.code, name: airport.name },
    product: { sku: product.sku, name: product.name, category: product.category },
    stock: d.stock, transit: d.transit, avg: d.avg, cover: d.cover, status: d.status, reorder: d.reorder,
  };
}

export function computeModel(docs, airports, products, { period, region, category, regions }) {
  const end = todayStr();
  const apMap = new Map(airports.map((a) => [a.code, a]));
  const prMap = new Map(products.map((p) => [p.sku, p]));
  const fAirports = airports.filter((a) => region === 'all' || a.region === region);
  const fProducts = products.filter((p) => category === 'all' || p.category === category);
  const aSet = new Set(fAirports.map((a) => a.code));
  const pSet = new Set(fProducts.map((p) => p.sku));
  const bucket = period > 30 ? 7 : 1;
  const nBuckets = Math.ceil(period / bucket);
  const regionsShown = region === 'all' ? regions : [region];

  const series = Array.from({ length: nBuckets }, (_, k) => {
    const row = { date: addDays(end, -(period - 1) + k * bucket) };
    regionsShown.forEach((r) => (row[r] = 0));
    return row;
  });
  const agg = new Map(fAirports.map((a) => [a.code, { rev: 0, units: 0, prev: 0, ok: 0, n: 0, ruptures: 0 }]));
  const byProduct = new Map(fProducts.map((p) => [p.sku, 0]));
  const counts = { rupture: 0, critique: 0, faible: 0, ok: 0 };
  let rev = 0, units = 0, prevRev = 0, prevUnits = 0, stockValue = 0, stockUnits = 0;
  const rows = [];

  for (const d of docs) {
    if (!aSet.has(d.airport) || !pSet.has(d.sku)) continue;
    const a = apMap.get(d.airport);
    const p = prMap.get(d.sku);
    const g = agg.get(d.airport);
    const n = d.units.length;
    for (let k = 0; k < period; k++) {
      const u = at(d.units, n - period + k);
      const v = u * p.price;
      g.rev += v; g.units += u;
      byProduct.set(d.sku, byProduct.get(d.sku) + v);
      series[Math.floor(k / bucket)][a.region] += v;
    }
    for (let k = 0; k < period; k++) {
      const u = at(d.units, n - 2 * period + k);
      g.prev += u * p.price;
      prevUnits += u;
    }
    g.n++;
    if (d.status === 'ok') g.ok++;
    if (d.status === 'rupture') g.ruptures++;
    counts[d.status]++;
    stockValue += d.stock * p.price;
    stockUnits += d.stock;
    rows.push(stockRow(d, a, p));
  }

  const airportsOut = fAirports.map((a) => {
    const g = agg.get(a.code);
    rev += g.rev; units += g.units; prevRev += g.prev;
    const share = g.n ? g.ok / g.n : 1;
    return { ...a, rev: g.rev, units: g.units, prev: g.prev, availability: share, health: availabilityStatus(share), ruptures: g.ruptures };
  });
  const topProducts = fProducts.map((p) => ({ ...p, rev: byProduct.get(p.sku) })).sort((x, y) => y.rev - x.rev);

  return {
    dataDate: end, rev, units, prevRev, prevUnits, stockValue, stockUnits, counts, rows,
    airports: airportsOut, series, bucket, topProducts, regionsShown,
    allAirports: airports.map(({ code, name, region: r }) => ({ code, name, region: r })),
  };
}

const RANK = { rupture: 0, critique: 1, faible: 2, ok: 3 };

export function computeAirport(docs, airport, products, { period, category }) {
  const end = todayStr();
  const prMap = new Map(products.map((p) => [p.sku, p]));
  const daily = Array.from({ length: period }, (_, k) => ({ date: addDays(end, -(period - 1) + k), rev: 0 }));
  let rev = 0, units = 0, prevRev = 0;
  const rows = [];
  for (const d of docs) {
    const p = prMap.get(d.sku);
    if (!p || (category !== 'all' && p.category !== category)) continue;
    const n = d.units.length;
    let pRev = 0, pUnits = 0;
    for (let k = 0; k < period; k++) {
      const u = at(d.units, n - period + k);
      pRev += u * p.price; pUnits += u;
      daily[k].rev += u * p.price;
      prevRev += at(d.units, n - 2 * period + k) * p.price;
    }
    rev += pRev; units += pUnits;
    rows.push({ ...stockRow(d, airport, p), rev: pRev, units: pUnits });
  }
  rows.sort((x, y) => RANK[x.status] - RANK[y.status] || y.rev - x.rev);
  return { airport, rev, units, prevRev, daily, products: rows };
}

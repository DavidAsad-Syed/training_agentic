// Fictitious demo data, generated with a fixed seed (same numbers on every reload).

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = mulberry32(20261202);
const rand = (min, max) => min + rng() * (max - min);

export const BRAND = { name: 'Maison Avelline', tagline: 'Travel Retail · Parfums & Beauté' };

export const REGIONS = ['Europe', 'Moyen-Orient', 'Asie-Pacifique', 'Amériques', 'Afrique'];
// Categorical palette, fixed order (validated reference palette, slots 1-5).
export const REGION_COLORS = {
  Europe: '#257de0',
  'Moyen-Orient': '#f47230',
  'Asie-Pacifique': '#00b894',
  'Amériques': '#f2a600',
  Afrique: '#ee7fac',
};
export const CATEGORIES = ['Parfum femme', 'Parfum homme', 'Soin', 'Maquillage', 'Coffrets'];

export const AIRPORTS = [
  ['CDG', 'Paris Charles-de-Gaulle', 'France', 'Europe', 49.01, 2.55, 1.0],
  ['LHR', 'Londres Heathrow', 'Royaume-Uni', 'Europe', 51.47, -0.45, 1.05],
  ['FRA', 'Francfort', 'Allemagne', 'Europe', 50.04, 8.56, 0.8],
  ['AMS', 'Amsterdam Schiphol', 'Pays-Bas', 'Europe', 52.31, 4.76, 0.75],
  ['MAD', 'Madrid Barajas', 'Espagne', 'Europe', 40.47, -3.56, 0.6],
  ['FCO', 'Rome Fiumicino', 'Italie', 'Europe', 41.8, 12.25, 0.55],
  ['ZRH', 'Zurich', 'Suisse', 'Europe', 47.46, 8.55, 0.5],
  ['GVA', 'Genève', 'Suisse', 'Europe', 46.24, 6.11, 0.35],
  ['MUC', 'Munich', 'Allemagne', 'Europe', 48.35, 11.79, 0.55],
  ['IST', 'Istanbul', 'Turquie', 'Europe', 41.26, 28.74, 0.85],
  ['DXB', 'Dubaï', 'Émirats arabes unis', 'Moyen-Orient', 25.25, 55.36, 1.3],
  ['DOH', 'Doha Hamad', 'Qatar', 'Moyen-Orient', 25.27, 51.61, 0.8],
  ['AUH', 'Abu Dhabi', 'Émirats arabes unis', 'Moyen-Orient', 24.43, 54.65, 0.55],
  ['RUH', 'Riyad', 'Arabie saoudite', 'Moyen-Orient', 24.96, 46.7, 0.45],
  ['SIN', 'Singapour Changi', 'Singapour', 'Asie-Pacifique', 1.36, 103.99, 1.1],
  ['HKG', 'Hong Kong', 'Chine', 'Asie-Pacifique', 22.31, 113.91, 0.95],
  ['ICN', 'Séoul Incheon', 'Corée du Sud', 'Asie-Pacifique', 37.46, 126.44, 1.15],
  ['NRT', 'Tokyo Narita', 'Japon', 'Asie-Pacifique', 35.77, 140.39, 0.7],
  ['PVG', 'Shanghai Pudong', 'Chine', 'Asie-Pacifique', 31.14, 121.81, 0.9],
  ['BKK', 'Bangkok Suvarnabhumi', 'Thaïlande', 'Asie-Pacifique', 13.69, 100.75, 0.65],
  ['SYD', 'Sydney', 'Australie', 'Asie-Pacifique', -33.94, 151.18, 0.5],
  ['DEL', 'Delhi', 'Inde', 'Asie-Pacifique', 28.56, 77.1, 0.5],
  ['JFK', 'New York JFK', 'États-Unis', 'Amériques', 40.64, -73.78, 0.85],
  ['LAX', 'Los Angeles', 'États-Unis', 'Amériques', 33.94, -118.41, 0.7],
  ['MIA', 'Miami', 'États-Unis', 'Amériques', 25.79, -80.29, 0.6],
  ['YYZ', 'Toronto Pearson', 'Canada', 'Amériques', 43.68, -79.63, 0.45],
  ['MEX', 'Mexico', 'Mexique', 'Amériques', 19.44, -99.07, 0.4],
  ['GRU', 'São Paulo Guarulhos', 'Brésil', 'Amériques', -23.43, -46.47, 0.5],
  ['JNB', 'Johannesburg', 'Afrique du Sud', 'Afrique', -26.14, 28.24, 0.4],
  ['CMN', 'Casablanca', 'Maroc', 'Afrique', 33.37, -7.59, 0.3],
  ['CAI', 'Le Caire', 'Égypte', 'Afrique', 30.12, 31.41, 0.35],
  ['ADD', 'Addis-Abeba', 'Éthiopie', 'Afrique', 8.98, 38.8, 0.25],
].map(([code, name, country, region, lat, lon, traffic]) => ({ code, name, country, region, lat, lon, traffic }));

export const PRODUCTS = [
  ['AV-F01', "Éclat d'Ambre · EDP 100 ml", 'Parfum femme', 142, 1.3],
  ['AV-F02', 'Fleur de Minuit · EDP 50 ml', 'Parfum femme', 98, 1.1],
  ['AV-F03', 'Soie Blanche · EDT 100 ml', 'Parfum femme', 89, 0.8],
  ['AV-H01', 'Bois Noir · EDP 100 ml', 'Parfum homme', 128, 1.2],
  ['AV-H02', 'Cèdre Marin · EDT 100 ml', 'Parfum homme', 84, 0.9],
  ['AV-H03', 'Intense Absolu · Parfum 75 ml', 'Parfum homme', 165, 0.6],
  ['AV-S01', 'Sérum Éclat · 30 ml', 'Soin', 112, 0.9],
  ['AV-S02', 'Crème Régénérante · 50 ml', 'Soin', 135, 0.7],
  ['AV-S03', 'Huile Précieuse · 30 ml', 'Soin', 76, 0.5],
  ['AV-M01', 'Rouge Velours', 'Maquillage', 42, 1.0],
  ['AV-M02', 'Fond de teint Lumière', 'Maquillage', 58, 0.7],
  ['AV-M03', 'Palette Nuances', 'Maquillage', 64, 0.5],
  ['AV-C01', 'Coffret Voyage Duo', 'Coffrets', 155, 0.6],
  ['AV-C02', 'Coffret Découverte', 'Coffrets', 69, 0.8],
].map(([sku, name, category, price, pop]) => ({ sku, name, category, price, pop }));

export const DAYS = 180;
export const END_DATE = new Date(2026, 11, 2);
export const DATES = Array.from({ length: DAYS }, (_, i) => {
  const d = new Date(END_DATE);
  d.setDate(d.getDate() - (DAYS - 1 - i));
  return d;
});

const AFFINITY = {
  Europe: {},
  'Moyen-Orient': { 'Parfum homme': 1.6, 'Parfum femme': 1.3, Coffrets: 1.2 },
  'Asie-Pacifique': { Soin: 1.8, Maquillage: 1.3, 'Parfum homme': 0.7 },
  'Amériques': { Coffrets: 1.3, Soin: 0.8 },
  Afrique: { 'Parfum homme': 1.2 },
};

// SALES[airport][product] = units sold per day (Uint16Array of length DAYS)
export const SALES = AIRPORTS.map((a) =>
  PRODUCTS.map((p) => {
    const arr = new Uint16Array(DAYS);
    const base = a.traffic * p.pop * (AFFINITY[a.region][p.category] ?? 1) * 5 * rand(0.7, 1.3);
    const growth = rand(-0.35, 0.3);
    for (let d = 0; d < DAYS; d++) {
      const date = DATES[d];
      const dow = date.getDay();
      const weekly = dow === 5 || dow === 0 ? 1.2 : dow === 2 || dow === 3 ? 0.88 : 1;
      const m = date.getMonth();
      const season = m === 6 || m === 7 ? 1.25 : m === 11 || (m === 10 && date.getDate() > 20) ? 1.3 : 1;
      const lambda = base * weekly * season * (1 + (growth * d) / DAYS);
      arr[d] = Math.max(0, Math.round(lambda + (rng() - 0.5) * 2.4 * Math.sqrt(lambda)));
    }
    return arr;
  })
);

// STOCK[airport][product] = { stock, transit, avg (units/day over the last 28 days) }
export const STOCK = AIRPORTS.map((a, ai) =>
  PRODUCTS.map((p, pi) => {
    const s = SALES[ai][pi];
    let sum = 0;
    for (let d = DAYS - 28; d < DAYS; d++) sum += s[d];
    const avg = sum / 28;
    const x = rng();
    const cover = x < 0.04 ? 0 : x < 0.1 ? rand(1, 7) : x < 0.18 ? rand(7, 14) : rand(14, 75);
    const stock = Math.round(avg * cover);
    const transit = rng() < 0.3 ? Math.round(avg * rand(7, 21)) : 0;
    return { stock, transit, avg };
  })
);

// Status palette (reserved colors, always shown with icon + label).
export const STATUS = {
  rupture: { label: 'Rupture', color: '#dc3c3d', icon: '✕', rank: 0 },
  critique: { label: 'Critique < 7 j', color: '#f18a59', icon: '▲', rank: 1 },
  faible: { label: 'Faible < 14 j', color: '#fbb315', icon: '!', rank: 2 },
  ok: { label: 'OK', color: '#0aac23', icon: '✓', rank: 3 },
};
export const STATUS_KEYS = ['rupture', 'critique', 'faible', 'ok'];

export function statusOf(stock, cover) {
  if (stock <= 0) return 'rupture';
  if (cover < 7) return 'critique';
  if (cover < 14) return 'faible';
  return 'ok';
}

// Airport-level availability (share of references with healthy stock) -> status bucket for the map.
export function availabilityStatus(share) {
  if (share >= 0.9) return 'ok';
  if (share >= 0.75) return 'faible';
  if (share >= 0.6) return 'critique';
  return 'rupture';
}
export const AVAIL_LABELS = { ok: '≥ 90 %', faible: '75–90 %', critique: '60–75 %', rupture: '< 60 %' };

const moneyCompact = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 });
const money = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const int = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
const pct = new Intl.NumberFormat('fr-FR', { style: 'percent', maximumFractionDigits: 1 });
export const fmtMoney = (v) => moneyCompact.format(v);
export const fmtMoneyFull = (v) => money.format(v);
export const fmtInt = (v) => int.format(v);
export const fmtPct = (v) => pct.format(v);
export const fmtDate = (d) => d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });

function stockRow(ai, pi) {
  const st = STOCK[ai][pi];
  const cover = st.avg > 0 ? st.stock / st.avg : 999;
  const status = statusOf(st.stock, cover);
  return {
    airport: AIRPORTS[ai],
    product: PRODUCTS[pi],
    stock: st.stock,
    transit: st.transit,
    avg: st.avg,
    cover,
    status,
    reorder: Math.max(0, Math.ceil(st.avg * 30 - st.stock - st.transit)),
  };
}

// Everything the overview and alert views need, for the current filters.
export function computeModel(period, region, category) {
  const aIdx = AIRPORTS.map((_, i) => i).filter((i) => region === 'all' || AIRPORTS[i].region === region);
  const pIdx = PRODUCTS.map((_, i) => i).filter((i) => category === 'all' || PRODUCTS[i].category === category);
  const start = DAYS - period;
  const pstart = DAYS - 2 * period;
  const bucket = period > 30 ? 7 : 1;

  let rev = 0, units = 0, prevRev = 0, prevUnits = 0, stockValue = 0, stockUnits = 0;
  const byProduct = PRODUCTS.map(() => 0);
  const nBuckets = Math.ceil(period / bucket);
  const series = Array.from({ length: nBuckets }, (_, k) => {
    const row = { date: DATES[Math.min(DAYS - 1, start + k * bucket)] };
    REGIONS.forEach((r) => (row[r] = 0));
    return row;
  });
  const counts = { rupture: 0, critique: 0, faible: 0, ok: 0 };
  const rows = [];
  const airports = [];

  for (const ai of aIdx) {
    const a = AIRPORTS[ai];
    let aRev = 0, aUnits = 0, aPrev = 0, aOk = 0, aRupt = 0;
    for (const pi of pIdx) {
      const s = SALES[ai][pi];
      const price = PRODUCTS[pi].price;
      for (let d = start; d < DAYS; d++) {
        const v = s[d] * price;
        aRev += v;
        aUnits += s[d];
        byProduct[pi] += v;
        series[Math.floor((d - start) / bucket)][a.region] += v;
      }
      for (let d = pstart; d < start; d++) {
        aPrev += s[d] * price;
        prevUnits += s[d];
      }
      const row = stockRow(ai, pi);
      rows.push(row);
      counts[row.status]++;
      if (row.status === 'ok') aOk++;
      if (row.status === 'rupture') aRupt++;
      stockValue += row.stock * price;
      stockUnits += row.stock;
    }
    rev += aRev;
    units += aUnits;
    prevRev += aPrev;
    const share = pIdx.length ? aOk / pIdx.length : 1;
    airports.push({ ...a, rev: aRev, units: aUnits, prev: aPrev, availability: share, health: availabilityStatus(share), ruptures: aRupt });
  }

  const topProducts = pIdx
    .map((pi) => ({ ...PRODUCTS[pi], rev: byProduct[pi] }))
    .sort((x, y) => y.rev - x.rev);

  return { rev, units, prevRev, prevUnits, stockValue, stockUnits, counts, rows, airports, series, bucket, topProducts, regionsShown: region === 'all' ? REGIONS : [region] };
}

export function computeAirport(code, period, category) {
  const ai = AIRPORTS.findIndex((a) => a.code === code);
  const pIdx = PRODUCTS.map((_, i) => i).filter((i) => category === 'all' || PRODUCTS[i].category === category);
  const start = DAYS - period;
  const pstart = DAYS - 2 * period;
  let rev = 0, units = 0, prevRev = 0;
  const daily = Array.from({ length: period }, (_, k) => ({ date: DATES[start + k], rev: 0 }));
  const products = pIdx.map((pi) => {
    const s = SALES[ai][pi];
    const price = PRODUCTS[pi].price;
    let pRev = 0, pUnits = 0;
    for (let d = start; d < DAYS; d++) {
      pRev += s[d] * price;
      pUnits += s[d];
      daily[d - start].rev += s[d] * price;
    }
    for (let d = pstart; d < start; d++) prevRev += s[d] * price;
    rev += pRev;
    units += pUnits;
    return { ...stockRow(ai, pi), rev: pRev, units: pUnits };
  });
  products.sort((x, y) => STATUS[x.status].rank - STATUS[y.status].rank || y.rev - x.rev);
  return { airport: AIRPORTS[ai], rev, units, prevRev, daily, products };
}

// Fictitious demo data (fixed seed). History ends today, so the demo always looks current.
import { HISTORY, todayStr, addDays, refreshDoc } from './model.js';

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const REGIONS = ['Europe', 'Moyen-Orient', 'Asie-Pacifique', 'Amériques', 'Afrique'];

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

const AFFINITY = {
  Europe: {},
  'Moyen-Orient': { 'Parfum homme': 1.6, 'Parfum femme': 1.3, Coffrets: 1.2 },
  'Asie-Pacifique': { Soin: 1.8, Maquillage: 1.3, 'Parfum homme': 0.7 },
  'Amériques': { Coffrets: 1.3, Soin: 0.8 },
  Afrique: { 'Parfum homme': 1.2 },
};

export function generateInventory() {
  const rng = mulberry32(20261202);
  const rand = (min, max) => min + rng() * (max - min);
  const end = todayStr();
  const startDate = addDays(end, -(HISTORY - 1));
  const dates = Array.from({ length: HISTORY }, (_, i) => new Date(`${addDays(startDate, i)}T00:00:00Z`));
  const docs = [];

  for (const a of AIRPORTS) {
    for (const p of PRODUCTS) {
      const base = a.traffic * p.pop * (AFFINITY[a.region][p.category] ?? 1) * 5 * rand(0.7, 1.3);
      const growth = rand(-0.35, 0.3);
      const units = dates.map((date, d) => {
        const dow = date.getUTCDay();
        const weekly = dow === 5 || dow === 0 ? 1.2 : dow === 2 || dow === 3 ? 0.88 : 1;
        const m = date.getUTCMonth();
        const season = m === 6 || m === 7 ? 1.25 : m === 11 || (m === 10 && date.getUTCDate() > 20) ? 1.3 : 1;
        const lambda = base * weekly * season * (1 + (growth * d) / HISTORY);
        return Math.max(0, Math.round(lambda + (rng() - 0.5) * 2.4 * Math.sqrt(lambda)));
      });
      const avg = units.slice(-28).reduce((s, u) => s + u, 0) / 28;
      const x = rng();
      const cover = x < 0.04 ? 0 : x < 0.1 ? rand(1, 7) : x < 0.18 ? rand(7, 14) : rand(14, 75);
      const transit = rng() < 0.3 ? Math.round(avg * rand(7, 21)) : 0;
      docs.push(refreshDoc({
        id: `${a.code}_${p.sku}`, airport: a.code, sku: p.sku, region: a.region, category: p.category,
        price: p.price, stock: Math.round(avg * cover), transit, startDate, units,
      }));
    }
  }
  return docs;
}

// Display constants + API client. All data comes from Firestore through the Cloud Function `api`.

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

// Status palette (reserved colors, always shown with icon + label).
export const STATUS = {
  rupture: { label: 'Rupture', color: '#dc3c3d', icon: '✕', rank: 0 },
  critique: { label: 'Critique < 7 j', color: '#f18a59', icon: '▲', rank: 1 },
  faible: { label: 'Faible < 14 j', color: '#fbb315', icon: '!', rank: 2 },
  ok: { label: 'OK', color: '#0aac23', icon: '✓', rank: 3 },
};
export const STATUS_KEYS = ['rupture', 'critique', 'faible', 'ok'];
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

const toDate = (s) => new Date(`${s}T00:00:00`);

async function call(method, path, { query, body, key } = {}) {
  const qs = query ? `?${new URLSearchParams(query)}` : '';
  const res = await fetch(`/api${path}${qs}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json', ...(key ? { 'x-admin-key': key } : {}) } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || `Erreur ${res.status}`);
  return json;
}

export async function fetchDashboard(period, region, category) {
  const m = await call('GET', '/dashboard', { query: { period, region, category } });
  m.series.forEach((s) => (s.date = toDate(s.date)));
  m.dataDate = toDate(m.dataDate);
  return m;
}

export async function fetchAirport(code, period, category) {
  const d = await call('GET', '/airport', { query: { code, period, category } });
  d.daily.forEach((s) => (s.date = toDate(s.date)));
  return d;
}

export const postMove = (type, body, key) => call('POST', type === 'sale' ? '/sale' : '/restock', { body, key });

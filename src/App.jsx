import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  BarChart, Bar, LineChart, Line,
} from 'recharts';
import WorldMap from './WorldMap';
import {
  BRAND, REGIONS, REGION_COLORS, CATEGORIES, STATUS, STATUS_KEYS,
  fetchDashboard, fetchAirport, postMove, fmtMoney, fmtMoneyFull, fmtInt, fmtPct, fmtDate,
} from './data';

// Re-fetches whenever deps change; keeps the previous data on screen while loading.
function useApi(fn, deps) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true }));
    fn()
      .then((data) => alive && setState({ data, error: null, loading: false }))
      .catch((error) => alive && setState((s) => ({ ...s, error, loading: false })));
    return () => { alive = false; };
  }, [...deps, tick]); // eslint-disable-line react-hooks/exhaustive-deps
  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { ...state, reload };
}

function MoveForm({ airport, products, onDone }) {
  const [sku, setSku] = useState(products[0]?.product.sku);
  const [units, setUnits] = useState(1);
  const [key, setKey] = useState(() => localStorage.getItem('adminKey') || '');
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  const send = async (type) => {
    setBusy(true);
    setMsg(null);
    try {
      localStorage.setItem('adminKey', key);
      const r = await postMove(type, { airport, sku, units: Number(units) }, key);
      setMsg({ ok: true, text: `${type === 'sale' ? 'Vente' : 'Réception'} enregistrée · stock ${fmtInt(r.stock)} · ${STATUS[r.status].label}` });
      onDone();
    } catch (e) {
      setMsg({ ok: false, text: e.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card">
      <div className="card-head"><h2>Saisie terrain (écrit dans Firestore via Cloud Function)</h2></div>
      <div className="row wrap">
        <select value={sku} onChange={(e) => setSku(e.target.value)}>
          {products.map((p) => <option key={p.product.sku} value={p.product.sku}>{p.product.name}</option>)}
        </select>
        <input className="qty" type="number" min="1" value={units} onChange={(e) => setUnits(e.target.value)} />
        <input className="search" type="password" placeholder="Clé admin" value={key} onChange={(e) => setKey(e.target.value)} />
        <button className="btn" disabled={busy} onClick={() => send('sale')}>Enregistrer une vente</button>
        <button className="btn" disabled={busy} onClick={() => send('restock')}>Réception marchandise</button>
      </div>
      {msg && <div className={`small ${msg.ok ? 'ok-txt' : 'warn-txt'}`} style={{ marginTop: 8 }}>{msg.text}</div>}
    </div>
  );
}

const PERIODS = [7, 30, 90];
const GRID = '#e7e7e7';
const AXIS = { fontSize: 12, fill: '#666' };

function Delta({ value }) {
  if (!isFinite(value)) return null;
  const up = value >= 0;
  return (
    <span className={up ? 'delta up' : 'delta down'}>
      {up ? '▲' : '▼'} {fmtPct(Math.abs(value))} <span className="muted">vs période préc.</span>
    </span>
  );
}

function Kpi({ label, value, delta, sub, tone }) {
  return (
    <div className={`card kpi ${tone || ''}`}>
      <div className="kpi-label">{label}</div>
      <div className="kpi-value">{value}</div>
      {delta !== undefined ? <Delta value={delta} /> : <div className="muted small">{sub}</div>}
    </div>
  );
}

function StatusBadge({ status }) {
  const s = STATUS[status];
  return (
    <span className="badge" style={{ '--c': s.color }}>
      <span className="badge-icon">{s.icon}</span>{s.label}
    </span>
  );
}

function MoneyTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const total = payload.reduce((s, p) => s + p.value, 0);
  return (
    <div className="tooltip static">
      <strong>{label instanceof Date ? fmtDate(label) : label}</strong>
      {payload.length > 1 && [...payload].reverse().map((p) => (
        <div key={p.dataKey} className="tt-row">
          <span><i className="dot" style={{ background: p.color }} />{p.name}</span><b>{fmtMoney(p.value)}</b>
        </div>
      ))}
      <div className="tt-row total"><span>Total</span><b>{fmtMoneyFull(total)}</b></div>
    </div>
  );
}

function Overview({ m, period, onAirport }) {
  const [mapMode, setMapMode] = useState('sales');
  const topAirports = [...m.airports].sort((a, b) => b.rev - a.rev).slice(0, 6);
  const maxA = topAirports[0]?.rev || 1;
  const lowStock = m.counts.critique + m.counts.faible;

  return (
    <>
      <div className="kpis">
        <Kpi label="Chiffre d'affaires" value={fmtMoney(m.rev)} delta={m.rev / m.prevRev - 1} />
        <Kpi label="Unités vendues" value={fmtInt(m.units)} delta={m.units / m.prevUnits - 1} />
        <Kpi label="Valeur du stock (prix public)" value={fmtMoney(m.stockValue)} sub={`${fmtInt(m.stockUnits)} unités en rayon · ${m.airports.length} points de vente`} />
        <Kpi label="Ruptures de stock" value={m.counts.rupture} sub={`${lowStock} références en stock bas`} tone="alert" />
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-head">
            <h2>Réseau mondial · {period} derniers jours</h2>
            <div className="seg">
              <button className={mapMode === 'sales' ? 'on' : ''} onClick={() => setMapMode('sales')}>Ventes</button>
              <button className={mapMode === 'stock' ? 'on' : ''} onClick={() => setMapMode('stock')}>Santé du stock</button>
            </div>
          </div>
          <WorldMap airports={m.airports} mode={mapMode} onSelect={onAirport} />
        </div>

        <div className="card">
          <div className="card-head"><h2>Top aéroports</h2></div>
          <ul className="rank">
            {topAirports.map((a, i) => (
              <li key={a.code} onClick={() => onAirport(a.code)}>
                <span className="rank-n">{i + 1}</span>
                <div className="rank-body">
                  <div className="rank-line">
                    <span><b>{a.code}</b> <span className="muted">{a.name}</span></span>
                    <b className="num">{fmtMoney(a.rev)}</b>
                  </div>
                  <div className="bar-track"><div className="bar-fill" style={{ width: `${(a.rev / maxA) * 100}%` }} /></div>
                  <div className="rank-line small">
                    <Delta value={a.rev / a.prev - 1} />
                    {a.ruptures > 0 && <span className="warn-txt">✕ {a.ruptures} rupture{a.ruptures > 1 ? 's' : ''}</span>}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-head">
            <h2>Chiffre d'affaires par région</h2>
            <span className="muted small">{m.bucket === 7 ? 'par semaine' : 'par jour'}</span>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={m.series} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid stroke={GRID} vertical={false} />
              <XAxis dataKey="date" tickFormatter={fmtDate} tick={AXIS} axisLine={{ stroke: '#c2c2c2' }} tickLine={false} minTickGap={24} />
              <YAxis tickFormatter={fmtMoney} tick={AXIS} axisLine={false} tickLine={false} width={70} />
              <Tooltip content={<MoneyTooltip />} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
              {m.regionsShown.map((r) => (
                <Area key={r} type="monotone" dataKey={r} name={r} stackId="1" stroke="#fff" strokeWidth={1.5}
                  fill={REGION_COLORS[r]} fillOpacity={0.9} />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <div className="card-head"><h2>Top produits</h2></div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={m.topProducts.slice(0, 8)} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }} barCategoryGap={6}>
              <CartesianGrid stroke={GRID} horizontal={false} />
              <XAxis type="number" tickFormatter={fmtMoney} tick={AXIS} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="name" width={170} tick={{ ...AXIS, fill: '#191919' }} axisLine={false} tickLine={false}
                tickFormatter={(n) => n.split(' · ')[0]} />
              <Tooltip cursor={{ fill: 'rgba(0,0,0,0.04)' }}
                content={({ active, payload }) => active && payload?.length ? (
                  <div className="tooltip static">
                    <strong>{payload[0].payload.name}</strong>
                    <div className="muted">{payload[0].payload.sku} · {payload[0].payload.category}</div>
                    <div className="tt-row"><span>CA</span><b>{fmtMoneyFull(payload[0].value)}</b></div>
                  </div>
                ) : null} />
              <Bar dataKey="rev" fill="#257de0" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </>
  );
}

function Alerts({ m, onAirport }) {
  const [show, setShow] = useState({ rupture: true, critique: true, faible: true, ok: false });
  const [q, setQ] = useState('');
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return m.rows
      .filter((r) => show[r.status])
      .filter((r) => !s || `${r.airport.code} ${r.airport.name} ${r.product.name} ${r.product.sku}`.toLowerCase().includes(s))
      .sort((a, b) => STATUS[a.status].rank - STATUS[b.status].rank || a.cover - b.cover);
  }, [m, show, q]);

  const exportCsv = () => {
    const head = ['Statut', 'Aéroport', 'SKU', 'Produit', 'Stock', 'En transit', 'Ventes/jour', 'Couverture (j)', 'Réassort suggéré'];
    const lines = rows.map((r) => [STATUS[r.status].label, r.airport.code, r.product.sku, r.product.name, r.stock, r.transit,
      r.avg.toFixed(1), r.cover > 365 ? '' : r.cover.toFixed(0), r.reorder]);
    const csv = [head, ...lines].map((l) => l.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\n');
    const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'alertes_stock.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="card">
      <div className="card-head wrap">
        <div className="chips">
          {STATUS_KEYS.map((k) => (
            <button key={k} className={`chip ${show[k] ? 'on' : ''}`} style={{ '--c': STATUS[k].color }}
              onClick={() => setShow({ ...show, [k]: !show[k] })}>
              <span className="badge-icon">{STATUS[k].icon}</span>{STATUS[k].label} <b>{m.counts[k]}</b>
            </button>
          ))}
        </div>
        <div className="row">
          <input className="search" placeholder="Rechercher aéroport, produit, SKU…" value={q} onChange={(e) => setQ(e.target.value)} />
          <button className="btn" onClick={exportCsv}>Exporter CSV</button>
        </div>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Statut</th><th>Aéroport</th><th>Produit</th><th className="r">Stock</th><th className="r">En transit</th>
              <th className="r">Ventes / jour</th><th className="r">Couverture</th><th className="r">Réassort suggéré</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, 300).map((r) => (
              <tr key={r.airport.code + r.product.sku}>
                <td><StatusBadge status={r.status} /></td>
                <td><a onClick={() => onAirport(r.airport.code)}><b>{r.airport.code}</b> <span className="muted">{r.airport.name}</span></a></td>
                <td>{r.product.name} <span className="muted small">{r.product.sku}</span></td>
                <td className="r num">{fmtInt(r.stock)}</td>
                <td className="r num">{r.transit ? fmtInt(r.transit) : '–'}</td>
                <td className="r num">{r.avg.toFixed(1)}</td>
                <td className="r num">{r.cover > 365 ? '–' : `${r.cover.toFixed(0)} j`}</td>
                <td className="r num">{r.reorder ? <b>{fmtInt(r.reorder)}</b> : '–'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length > 300 && <div className="muted small pad">300 premières lignes sur {rows.length}. Affinez avec les filtres.</div>}
        {rows.length === 0 && <div className="muted pad">Aucune ligne ne correspond.</div>}
      </div>
    </div>
  );
}

function AirportDetail({ code, setCode, period, category, allAirports, onChanged }) {
  const { data: d, error, reload } = useApi(() => fetchAirport(code, period, category), [code, period, category]);
  if (error && !d) return <div className="card warn-txt">Erreur : {error.message}</div>;
  if (!d) return <div className="card muted">Chargement…</div>;
  const alerts = d.products.filter((p) => p.status !== 'ok').length;
  const ruptures = d.products.filter((p) => p.status === 'rupture').length;

  return (
    <>
      <div className="card-head detail-head">
        <div>
          <h1>{d.airport.code} · {d.airport.name}</h1>
          <div className="muted">{d.airport.country} · {d.airport.region}</div>
        </div>
        <select value={code} onChange={(e) => setCode(e.target.value)}>
          {REGIONS.map((r) => (
            <optgroup key={r} label={r}>
              {allAirports.filter((a) => a.region === r).map((a) => <option key={a.code} value={a.code}>{a.code} · {a.name}</option>)}
            </optgroup>
          ))}
        </select>
      </div>

      <div className="kpis">
        <Kpi label="Chiffre d'affaires" value={fmtMoney(d.rev)} delta={d.rev / d.prevRev - 1} />
        <Kpi label="Unités vendues" value={fmtInt(d.units)} sub={`${fmtInt(d.units / period)} / jour en moyenne`} />
        <Kpi label="Références en alerte" value={`${alerts} / ${d.products.length}`} sub="stock < 14 jours de ventes" />
        <Kpi label="Ruptures" value={ruptures} sub={ruptures ? 'à réassortir en priorité' : 'aucune rupture'} tone={ruptures ? 'alert' : ''} />
      </div>

      <div className="card">
        <div className="card-head"><h2>Chiffre d'affaires quotidien</h2></div>
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={d.daily} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid stroke={GRID} vertical={false} />
            <XAxis dataKey="date" tickFormatter={fmtDate} tick={AXIS} axisLine={{ stroke: '#c2c2c2' }} tickLine={false} minTickGap={24} />
            <YAxis tickFormatter={fmtMoney} tick={AXIS} axisLine={false} tickLine={false} width={70} />
            <Tooltip content={<MoneyTooltip />} cursor={{ stroke: '#c2c2c2' }} />
            <Line type="monotone" dataKey="rev" name="CA" stroke="#257de0" strokeWidth={2} dot={false} activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <MoveForm airport={code} products={d.products} onDone={() => { reload(); onChanged(); }} />

      <div className="card">
        <div className="card-head"><h2>Stock et ventes par référence</h2></div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Statut</th><th>Produit</th><th>Catégorie</th><th className="r">CA période</th><th className="r">Unités</th>
                <th className="r">Stock</th><th className="r">En transit</th><th className="r">Couverture</th><th className="r">Réassort suggéré</th>
              </tr>
            </thead>
            <tbody>
              {d.products.map((p) => (
                <tr key={p.product.sku}>
                  <td><StatusBadge status={p.status} /></td>
                  <td>{p.product.name} <span className="muted small">{p.product.sku}</span></td>
                  <td className="muted">{p.product.category}</td>
                  <td className="r num">{fmtMoneyFull(p.rev)}</td>
                  <td className="r num">{fmtInt(p.units)}</td>
                  <td className="r num">{fmtInt(p.stock)}</td>
                  <td className="r num">{p.transit ? fmtInt(p.transit) : '–'}</td>
                  <td className="r num">{p.cover > 365 ? '–' : `${p.cover.toFixed(0)} j`}</td>
                  <td className="r num">{p.reorder ? <b>{fmtInt(p.reorder)}</b> : '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

export default function App() {
  const [tab, setTab] = useState('overview');
  const [period, setPeriod] = useState(30);
  const [region, setRegion] = useState('all');
  const [category, setCategory] = useState('all');
  const [airport, setAirport] = useState('CDG');

  const { data: m, error, loading, reload } = useApi(() => fetchDashboard(period, region, category), [period, region, category]);
  const openAirport = (code) => { setAirport(code); setTab('airport'); window.scrollTo(0, 0); };

  return (
    <div className="app">
      <header className="top">
        <div className="brand">
          <div className="logo">A</div>
          <div>
            <div className="brand-name">{BRAND.name}</div>
            <div className="muted small">{BRAND.tagline}</div>
          </div>
        </div>
        <nav className="tabs">
          <button className={tab === 'overview' ? 'on' : ''} onClick={() => setTab('overview')}>Vue globale</button>
          <button className={tab === 'alerts' ? 'on' : ''} onClick={() => setTab('alerts')}>
            Alertes stock {m && <span className="count">{m.counts.rupture + m.counts.critique}</span>}
          </button>
          <button className={tab === 'airport' ? 'on' : ''} onClick={() => setTab('airport')}>Détail aéroport</button>
        </nav>
        <div className="muted small updated">
          {loading ? 'Mise à jour…' : m ? `Données Firestore au ${m.dataDate.toLocaleDateString('fr-FR')}` : ''}
        </div>
      </header>

      <div className="filters">
        <div className="seg">
          {PERIODS.map((p) => (
            <button key={p} className={period === p ? 'on' : ''} onClick={() => setPeriod(p)}>{p} jours</button>
          ))}
        </div>
        {tab !== 'airport' && (
          <select value={region} onChange={(e) => setRegion(e.target.value)}>
            <option value="all">Toutes les régions</option>
            {REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        )}
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="all">Toutes les catégories</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <main className={loading && m ? 'stale' : ''}>
        {error && !m && <div className="card warn-txt">Impossible de charger les données : {error.message}</div>}
        {!m && !error && <div className="card muted">Chargement des données…</div>}
        {m && tab === 'overview' && <Overview m={m} period={period} onAirport={openAirport} />}
        {m && tab === 'alerts' && <Alerts m={m} onAirport={openAirport} />}
        {m && tab === 'airport' && (
          <AirportDetail code={airport} setCode={setAirport} period={period} category={category}
            allAirports={m.allAirports} onChanged={reload} />
        )}
      </main>

      <footer className="muted small">Démo · données fictives · marque fictive</footer>
    </div>
  );
}

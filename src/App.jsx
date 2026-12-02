import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  BarChart, Bar, LineChart, Line, LabelList,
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

// Chart chrome (reference palette: recessive grid and axes, one accent for single series).
const PERIODS = [7, 30, 90];
const ACCENT = '#257de0';
const GRID = '#ebe8e6';
const BASE = '#c9c4c1';
const AXIS = { fontSize: 12, fill: '#6b6468' };

function StatusIcon({ status }) {
  const s = STATUS[status];
  return <span className={`badge-icon s-${status}`} style={{ '--c': s.color }} aria-hidden="true">{s.icon}</span>;
}

function StatusBadge({ status }) {
  return <span className="badge"><StatusIcon status={status} />{STATUS[status].label}</span>;
}

function Delta({ value, label = 'vs période préc.' }) {
  if (!isFinite(value)) return null;
  const up = value >= 0;
  return (
    <span className={up ? 'delta up' : 'delta down'}>
      <span aria-hidden="true">{up ? '▲' : '▼'}</span> {up ? '+' : '−'}{fmtPct(Math.abs(value))}
      {label && <span className="muted"> {label}</span>}
    </span>
  );
}

// Sparkline: de-emphasised line, latest point in the accent, hover gives the value.
function Spark({ data }) {
  if (!data?.length) return null;
  const last = data.length - 1;
  return (
    <div className="spark">
      <ResponsiveContainer width="100%" height={40}>
        <LineChart data={data} margin={{ top: 6, right: 6, left: 6, bottom: 4 }}>
          <Tooltip cursor={{ stroke: BASE }} wrapperStyle={{ zIndex: 20 }}
            content={({ active, payload }) => active && payload?.length ? (
              <div className="tooltip static mini">
                <span className="muted">{fmtDate(payload[0].payload.date)}</span> <b>{fmtMoney(payload[0].value)}</b>
              </div>
            ) : null} />
          <Line dataKey="v" stroke="#a49ca0" strokeWidth={1.5} isAnimationActive={false}
            dot={(p) => p.index === last
              ? <circle key="last" cx={p.cx} cy={p.cy} r={3.5} fill={ACCENT} stroke="#fff" strokeWidth={1.5} />
              : <g key={p.index} />}
            activeDot={{ r: 3.5, fill: ACCENT, stroke: '#fff', strokeWidth: 1.5 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function Kpi({ label, value, delta, sub, status, trend }) {
  return (
    <div className="card kpi">
      <div className="kpi-label">{status && <StatusIcon status={status} />}{label}</div>
      <div className="kpi-value">{value}</div>
      {delta !== undefined ? <Delta value={delta} /> : <div className="muted small">{sub}</div>}
      {trend && <Spark data={trend} />}
    </div>
  );
}

function PageHead({ title, children, right }) {
  return (
    <div className="page-head">
      <div className="page-title">
        <h1>{title}</h1>
        {children && <p className="lede">{children}</p>}
      </div>
      {right}
    </div>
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
      <div className={payload.length > 1 ? 'tt-row total' : 'tt-row'}><span>{payload.length > 1 ? 'Total' : "Chiffre d'affaires"}</span><b>{fmtMoneyFull(total)}</b></div>
    </div>
  );
}

function Skeleton({ detail }) {
  return (
    <div className="skeleton" aria-busy="true" aria-label="Chargement des données">
      <div className="page-head"><div className="page-title"><i className="sk" style={{ width: 260, height: 36 }} /><i className="sk" style={{ width: '60%', height: 16, marginTop: 12 }} /></div></div>
      <div className="kpis">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="card kpi"><i className="sk" style={{ width: '50%', height: 13 }} /><i className="sk" style={{ width: '65%', height: 30, margin: '12px 0 10px' }} /><i className="sk" style={{ width: '40%', height: 12 }} /></div>
        ))}
      </div>
      <div className={detail ? '' : 'grid-2'}>
        <div className="card"><i className="sk" style={{ width: 180, height: 16 }} /><i className="sk" style={{ height: detail ? 220 : 360, marginTop: 16 }} /></div>
        {!detail && <div className="card"><i className="sk" style={{ width: 120, height: 16 }} /><i className="sk" style={{ height: 360, marginTop: 16 }} /></div>}
      </div>
    </div>
  );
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
      setMsg({ ok: true, status: r.status, text: `${type === 'sale' ? 'Vente' : 'Réception'} enregistrée · stock ${fmtInt(r.stock)}` });
      onDone();
    } catch (e) {
      setMsg({ ok: false, text: e.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card">
      <div className="card-head">
        <div><h2>Saisie terrain</h2><div className="muted small">Écrit dans Firestore via la Cloud Function</div></div>
      </div>
      <div className="form-row">
        <label className="field grow"><span>Produit</span>
          <select id="move-sku" value={sku} onChange={(e) => setSku(e.target.value)}>
            {products.map((p) => <option key={p.product.sku} value={p.product.sku}>{p.product.name}</option>)}
          </select>
        </label>
        <label className="field"><span>Unités</span>
          <input id="move-units" className="qty" type="number" min="1" value={units} onChange={(e) => setUnits(e.target.value)} />
        </label>
        <label className="field"><span>Clé admin</span>
          <input id="move-key" className="search" type="password" placeholder="Requise pour écrire" value={key} onChange={(e) => setKey(e.target.value)} />
        </label>
        <div className="actions">
          <button className="btn primary" disabled={busy} onClick={() => send('sale')}>Enregistrer une vente</button>
          <button className="btn" disabled={busy} onClick={() => send('restock')}>Réception marchandise</button>
        </div>
      </div>
      {msg && (
        <div className={`form-msg ${msg.ok ? 'ok-txt' : 'warn-txt'}`} role="status">
          {msg.text}{msg.ok && <> · <StatusBadge status={msg.status} /></>}
        </div>
      )}
    </div>
  );
}

function Overview({ m, period, onAirport }) {
  const [mapMode, setMapMode] = useState('sales');
  const topAirports = [...m.airports].sort((a, b) => b.rev - a.rev).slice(0, 6);
  const maxA = topAirports[0]?.rev || 1;
  const lowStock = m.counts.critique + m.counts.faible;
  const revDelta = m.rev / m.prevRev - 1;
  const hit = m.airports.filter((a) => a.ruptures > 0).length;
  const trend = m.series.map((s) => ({ date: s.date, v: m.regionsShown.reduce((t, r) => t + (s[r] || 0), 0) }));

  return (
    <>
      <PageHead title="Vue globale">
        {fmtMoney(m.rev)} de chiffre d'affaires sur {period} jours
        {isFinite(revDelta) && <>, {revDelta >= 0 ? 'en hausse' : 'en baisse'} de {fmtPct(Math.abs(revDelta))}</>}.
        {' '}{m.counts.rupture ? `${m.counts.rupture} rupture${m.counts.rupture > 1 ? 's' : ''} dans ${hit} aéroport${hit > 1 ? 's' : ''}.` : 'Aucune rupture.'}
      </PageHead>

      <div className="kpis">
        <Kpi label="Chiffre d'affaires" value={fmtMoney(m.rev)} delta={revDelta} trend={trend} />
        <Kpi label="Unités vendues" value={fmtInt(m.units)} delta={m.units / m.prevUnits - 1} />
        <Kpi label="Valeur du stock (prix public)" value={fmtMoney(m.stockValue)} sub={`${fmtInt(m.stockUnits)} unités en rayon · ${m.airports.length} points de vente`} />
        <Kpi label="Ruptures de stock" status="rupture" value={fmtInt(m.counts.rupture)} sub={`${lowStock} références en stock bas`} />
      </div>

      <div className="grid-2">
        <div className="card map-card">
          <div className="card-head">
            <div><h2>Réseau mondial</h2><div className="muted small">{m.airports.length} boutiques · {period} derniers jours</div></div>
            <div className="seg" role="tablist" aria-label="Mode de la carte">
              <button className={mapMode === 'sales' ? 'on' : ''} onClick={() => setMapMode('sales')}>Ventes</button>
              <button className={mapMode === 'stock' ? 'on' : ''} onClick={() => setMapMode('stock')}>Santé du stock</button>
            </div>
          </div>
          <WorldMap airports={m.airports} mode={mapMode} onSelect={onAirport} />
        </div>

        <div className="card">
          <div className="card-head"><div><h2>Top aéroports</h2><div className="muted small">Chiffre d'affaires sur la période</div></div></div>
          <ol className="rank">
            {topAirports.map((a, i) => (
              <li key={a.code}>
                <button className="rank-btn" onClick={() => onAirport(a.code)}>
                  <span className="rank-n">{i + 1}</span>
                  <span className="rank-body">
                    <span className="rank-line">
                      <span className="rank-name"><b>{a.code}</b> <span className="muted">{a.name}</span></span>
                      <b className="num">{fmtMoney(a.rev)}</b>
                    </span>
                    <span className="bar-track"><span className="bar-fill" style={{ width: `${(a.rev / maxA) * 100}%` }} /></span>
                    <span className="rank-line small">
                      <Delta value={a.rev / a.prev - 1} label="" />
                      {a.ruptures > 0 && <span className="badge small-badge"><StatusIcon status="rupture" />{a.ruptures} rupture{a.ruptures > 1 ? 's' : ''}</span>}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-head">
            <div><h2>Chiffre d'affaires par région</h2><div className="muted small">{m.bucket === 7 ? 'Cumul hebdomadaire' : 'Cumul quotidien'}, empilé</div></div>
          </div>
          <div className="chart-legend">
            {m.regionsShown.map((r) => <span key={r} className="legend-item"><i className="dot" style={{ background: REGION_COLORS[r] }} />{r}</span>)}
          </div>
          <ResponsiveContainer width="100%" height={268}>
            <AreaChart data={m.series} margin={{ top: 4, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid stroke={GRID} vertical={false} />
              <XAxis dataKey="date" tickFormatter={fmtDate} tick={AXIS} axisLine={{ stroke: BASE }} tickLine={false} minTickGap={28} />
              <YAxis tickFormatter={fmtMoney} tick={AXIS} axisLine={false} tickLine={false} width={78} />
              <Tooltip content={<MoneyTooltip />} cursor={{ stroke: BASE }} />
              {m.regionsShown.map((r) => (
                <Area key={r} type="monotone" dataKey={r} name={r} stackId="1" stroke="#fff" strokeWidth={1.5}
                  fill={REGION_COLORS[r]} fillOpacity={1} activeDot={{ r: 4, stroke: '#fff', strokeWidth: 2 }} />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <div className="card-head"><div><h2>Top produits</h2><div className="muted small">Chiffre d'affaires, 8 premières références</div></div></div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={m.topProducts.slice(0, 8)} layout="vertical" margin={{ top: 0, right: 56, left: 0, bottom: 0 }} barCategoryGap={8}>
              <XAxis type="number" hide />
              <YAxis type="category" dataKey="name" width={150} tick={{ ...AXIS, fill: '#1f1a1d' }} axisLine={{ stroke: BASE }} tickLine={false}
                tickFormatter={(n) => n.split(' · ')[0]} />
              <Tooltip cursor={{ fill: 'rgba(31,23,32,0.04)' }}
                content={({ active, payload }) => active && payload?.length ? (
                  <div className="tooltip static">
                    <strong>{payload[0].payload.name}</strong>
                    <div className="muted">{payload[0].payload.sku} · {payload[0].payload.category}</div>
                    <div className="tt-row"><span>Chiffre d'affaires</span><b>{fmtMoneyFull(payload[0].value)}</b></div>
                  </div>
                ) : null} />
              <Bar dataKey="rev" fill={ACCENT} radius={[0, 4, 4, 0]} maxBarSize={20}>
                <LabelList dataKey="rev" position="right" formatter={fmtMoney} style={{ fontSize: 12, fill: '#3a3337' }} />
              </Bar>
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

  const urgent = m.counts.rupture + m.counts.critique;
  return (
    <>
      <PageHead title="Alertes stock">
        {urgent} référence{urgent > 1 ? 's' : ''} à traiter en priorité ({m.counts.rupture} en rupture, {m.counts.critique} sous 7 jours de couverture), {m.counts.faible} sous 14 jours.
      </PageHead>
      <div className="card flush">
        <div className="card-head wrap pad-x">
          <div className="chips" role="group" aria-label="Filtrer par statut">
            {STATUS_KEYS.map((k) => (
              <button key={k} className={`chip ${show[k] ? 'on' : ''}`} aria-pressed={show[k]} style={{ '--c': STATUS[k].color }}
                onClick={() => setShow({ ...show, [k]: !show[k] })}>
                <StatusIcon status={k} />{STATUS[k].label} <b className="num">{fmtInt(m.counts[k])}</b>
              </button>
            ))}
          </div>
          <div className="row">
            <input id="alerts-search" className="search" type="search" placeholder="Rechercher aéroport, produit, SKU…" value={q} onChange={(e) => setQ(e.target.value)} />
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
                  <td><button className="link" onClick={() => onAirport(r.airport.code)}><b>{r.airport.code}</b> <span className="muted">{r.airport.name}</span></button></td>
                  <td>{r.product.name} <span className="sku">{r.product.sku}</span></td>
                  <td className="r num">{fmtInt(r.stock)}</td>
                  <td className="r num">{r.transit ? fmtInt(r.transit) : '–'}</td>
                  <td className="r num">{r.avg.toFixed(1)}</td>
                  <td className="r num">{r.cover > 365 ? '–' : `${r.cover.toFixed(0)} j`}</td>
                  <td className="r num">{r.reorder ? <b>{fmtInt(r.reorder)}</b> : '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length > 300 && <div className="muted small pad">300 premières lignes sur {fmtInt(rows.length)}. Affinez avec les filtres.</div>}
          {rows.length === 0 && <div className="empty">Aucune ligne ne correspond à ces filtres.</div>}
        </div>
      </div>
    </>
  );
}

function AirportDetail({ code, setCode, period, category, allAirports, onChanged }) {
  const { data: d, error, loading, reload } = useApi(() => fetchAirport(code, period, category), [code, period, category]);
  if (error && !d) return <div className="card error">Erreur : {error.message}</div>;
  if (!d) return <Skeleton detail />;
  const alerts = d.products.filter((p) => p.status !== 'ok').length;
  const ruptures = d.products.filter((p) => p.status === 'rupture').length;
  const revDelta = d.rev / d.prevRev - 1;

  return (
    <div className={`stack ${loading ? 'stale' : ''}`}>
      <PageHead
        title={<>{d.airport.code} <span className="title-soft">{d.airport.name}</span></>}
        right={(
          <label className="field">
            <span>Changer d'aéroport</span>
            <select id="airport-select" value={code} onChange={(e) => setCode(e.target.value)}>
              {REGIONS.map((r) => (
                <optgroup key={r} label={r}>
                  {allAirports.filter((a) => a.region === r).map((a) => <option key={a.code} value={a.code}>{a.code} · {a.name}</option>)}
                </optgroup>
              ))}
            </select>
          </label>
        )}
      >
        {d.airport.country} · {d.airport.region}. {fmtMoney(d.rev)} sur {period} jours, {alerts} référence{alerts > 1 ? 's' : ''} en alerte sur {d.products.length}.
      </PageHead>

      <div className="kpis">
        <Kpi label="Chiffre d'affaires" value={fmtMoney(d.rev)} delta={revDelta} trend={d.daily.map((x) => ({ date: x.date, v: x.rev }))} />
        <Kpi label="Unités vendues" value={fmtInt(d.units)} sub={`${fmtInt(d.units / period)} / jour en moyenne`} />
        <Kpi label="Références en alerte" status={alerts ? 'faible' : 'ok'} value={`${alerts} / ${d.products.length}`} sub="Stock < 14 jours de ventes" />
        <Kpi label="Ruptures" status={ruptures ? 'rupture' : 'ok'} value={ruptures} sub={ruptures ? 'À réassortir en priorité' : 'Aucune rupture'} />
      </div>

      <div className="card">
        <div className="card-head"><div><h2>Chiffre d'affaires quotidien</h2><div className="muted small">{period} derniers jours</div></div></div>
        <ResponsiveContainer width="100%" height={240}>
          <AreaChart data={d.daily} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="dailyFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={ACCENT} stopOpacity={0.16} />
                <stop offset="100%" stopColor={ACCENT} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke={GRID} vertical={false} />
            <XAxis dataKey="date" tickFormatter={fmtDate} tick={AXIS} axisLine={{ stroke: BASE }} tickLine={false} minTickGap={28} />
            <YAxis tickFormatter={fmtMoney} tick={AXIS} axisLine={false} tickLine={false} width={78} />
            <Tooltip content={<MoneyTooltip />} cursor={{ stroke: BASE }} />
            <Area type="monotone" dataKey="rev" name="CA" stroke={ACCENT} strokeWidth={2} fill="url(#dailyFill)"
              activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <MoveForm airport={code} products={d.products} onDone={() => { reload(); onChanged(); }} />

      <div className="card flush">
        <div className="card-head pad-x"><div><h2>Stock et ventes par référence</h2><div className="muted small">Trié par urgence puis chiffre d'affaires</div></div></div>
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
                  <td>{p.product.name} <span className="sku">{p.product.sku}</span></td>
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
          {d.products.length === 0 && <div className="empty">Aucune référence pour cette catégorie.</div>}
        </div>
      </div>
    </div>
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
  const TABS = [['overview', 'Vue globale'], ['alerts', 'Alertes stock'], ['airport', 'Détail aéroport']];

  return (
    <div className="app">
      <header className="masthead">
        <div className="masthead-in">
          <div className="brand">
            <div className="monogram" aria-hidden="true">A</div>
            <div>
              <div className="brand-name">{BRAND.name}</div>
              <div className="brand-tag">{BRAND.tagline}</div>
            </div>
          </div>
          <nav className="tabs" aria-label="Sections">
            {TABS.map(([k, label]) => (
              <button key={k} className={tab === k ? 'on' : ''} aria-current={tab === k ? 'page' : undefined} onClick={() => setTab(k)}>
                {label}
                {k === 'alerts' && m && <span className="count">{m.counts.rupture + m.counts.critique}</span>}
              </button>
            ))}
          </nav>
          <div className="updated">
            <span className={`live ${loading ? 'busy' : ''}`} aria-hidden="true" />
            {loading ? 'Mise à jour…' : m ? `Données au ${m.dataDate.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}` : ''}
          </div>
        </div>
      </header>

      <div className="filters">
        <div className="filters-in">
          <div className="seg" role="group" aria-label="Période">
            {PERIODS.map((p) => (
              <button key={p} className={period === p ? 'on' : ''} onClick={() => setPeriod(p)}>{p} jours</button>
            ))}
          </div>
          {tab !== 'airport' && (
            <select id="filter-region" aria-label="Région" value={region} onChange={(e) => setRegion(e.target.value)}>
              <option value="all">Toutes les régions</option>
              {REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          )}
          <select id="filter-category" aria-label="Catégorie" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="all">Toutes les catégories</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>

      <main className={loading && m && tab !== 'airport' ? 'stale' : ''}>
        {error && !m && <div className="card error">Impossible de charger les données : {error.message}</div>}
        {!m && !error && <Skeleton />}
        {m && tab === 'overview' && <Overview m={m} period={period} onAirport={openAirport} />}
        {m && tab === 'alerts' && <Alerts m={m} onAirport={openAirport} />}
        {m && tab === 'airport' && (
          <AirportDetail code={airport} setCode={setAirport} period={period} category={category}
            allAirports={m.allAirports} onChanged={reload} />
        )}
      </main>

      <footer>Démo · données fictives · marque fictive</footer>
    </div>
  );
}

import { useState } from 'react';
import { geoNaturalEarth1, geoPath, geoGraticule10 } from 'd3-geo';
import { feature } from 'topojson-client';
import world from 'world-atlas/countries-110m.json';
import { STATUS, STATUS_KEYS, AVAIL_LABELS, fmtMoney, fmtInt, fmtPct } from './data';

const W = 960;
const H = 470;
const countries = feature(world, world.objects.countries);
countries.features = countries.features.filter((f) => f.id !== '010'); // drop Antarctica
const projection = geoNaturalEarth1().fitExtent([[10, 10], [W - 10, H - 10]], countries);
const path = geoPath(projection);
const LAND = countries.features.map((f) => path(f)).filter(Boolean);
const GRATICULE = path(geoGraticule10());

// Sequential blue ramp (light -> dark = low -> high revenue).
const SEQ = ['#9dc8f7', '#6aabf1', '#338ced', '#2370cd', '#1757ac', '#0e3d7e'];
// Glyph ink on a status fill: near-black on the yellow "warning" step, white elsewhere.
const glyphInk = (k) => (k === 'faible' ? '#0b0b0b' : '#fff');

export default function WorldMap({ airports, mode, onSelect }) {
  const [hover, setHover] = useState(null);
  const max = Math.max(1, ...airports.map((a) => a.rev));
  const sorted = [...airports].sort((a, b) => b.rev - a.rev); // big first, small on top
  // Label the biggest shops, skipping any label that would collide with one already placed.
  const labels = [];
  for (const a of sorted) {
    if (labels.length === 6) break;
    const [x, y] = projection([a.lon, a.lat]);
    const r = mode === 'sales' ? 4 + 18 * Math.sqrt(a.rev / max) : 10;
    const ly = y - r - 6;
    if (labels.every((l) => Math.abs(l.x - x) > 34 || Math.abs(l.y - ly) > 16)) labels.push({ code: a.code, x, y: ly });
  }
  const sales = mode === 'sales';
  // In stock mode, draw the worst statuses last so they sit on top.
  const drawn = sales ? sorted : [...airports].sort((a, b) => STATUS[b.health].rank - STATUS[a.health].rank);

  const tipStyle = hover && {
    left: `${(hover.x / W) * 100}%`,
    top: `${(hover.y / H) * 100}%`,
  };
  const tipClass = hover ? [
    'tooltip', 'map-tip',
    hover.y / H < 0.4 ? 'below' : 'above',
    hover.x / W < 0.2 ? 'from-left' : hover.x / W > 0.8 ? 'from-right' : '',
  ].join(' ') : '';

  return (
    <div className="map-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} className="map" role="img" aria-label="Carte des points de vente">
        <path d={GRATICULE} className="graticule" />
        <g>{LAND.map((d, i) => <path key={i} d={d} className="land" />)}</g>
        {drawn.map((a) => {
          const [x, y] = projection([a.lon, a.lat]);
          const r = sales ? 4 + 18 * Math.sqrt(a.rev / max) : 10;
          const fill = sales ? SEQ[Math.min(5, Math.floor((a.rev / max) * 6))] : STATUS[a.health].color;
          const on = hover?.a.code === a.code;
          return (
            <g
              key={a.code}
              transform={`translate(${x},${y})`}
              className={`pin ${on ? 'on' : ''}`}
              tabIndex={0}
              role="button"
              aria-label={`${a.code} ${a.name}, ${fmtMoney(a.rev)}`}
              onMouseEnter={() => setHover({ a, x, y })}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover({ a, x, y })}
              onBlur={() => setHover(null)}
              onClick={() => onSelect(a.code)}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onSelect(a.code)}
            >
              <circle r={r + 6} fill="transparent" />
              <circle r={r} fill={fill} fillOpacity={sales ? 0.88 : 1} stroke="#fff" strokeWidth={1.5} className="pin-dot" />
              {!sales && (
                <text className="pin-glyph" dy="0.35em" textAnchor="middle" fill={glyphInk(a.health)}>{STATUS[a.health].icon}</text>
              )}
            </g>
          );
        })}
        <g aria-hidden="true">
          {labels.map((l) => <text key={l.code} x={l.x} y={l.y} textAnchor="middle" className="pin-label">{l.code}</text>)}
        </g>
      </svg>

      <div className="map-legend">
        {sales ? (
          <>
            <span className="legend-title">Chiffre d'affaires</span>
            <span className="legend-item">
              <span className="muted">faible</span>
              <span className="ramp">{SEQ.map((c) => <i key={c} style={{ background: c }} />)}</span>
              <span className="muted">élevé</span>
            </span>
            <span className="muted">Taille du cercle proportionnelle au CA</span>
          </>
        ) : (
          <>
            <span className="legend-title">Disponibilité des références</span>
            {STATUS_KEYS.map((k) => (
              <span key={k} className="legend-item">
                <span className="badge-icon" style={{ '--c': STATUS[k].color, color: glyphInk(k) }}>{STATUS[k].icon}</span>
                {AVAIL_LABELS[k]}
              </span>
            ))}
          </>
        )}
      </div>

      {hover && (
        <div className={tipClass} style={tipStyle}>
          <strong>{hover.a.code} · {hover.a.name}</strong>
          <div className="muted">{hover.a.country} · {hover.a.region}</div>
          <div className="tt-row"><span>Chiffre d'affaires</span><b>{fmtMoney(hover.a.rev)}</b></div>
          <div className="tt-row"><span>Unités</span><b>{fmtInt(hover.a.units)}</b></div>
          <div className="tt-row">
            <span>Disponibilité</span>
            <b className="tt-status">
              <span className="badge-icon" style={{ '--c': STATUS[hover.a.health].color, color: glyphInk(hover.a.health) }}>{STATUS[hover.a.health].icon}</span>
              {fmtPct(hover.a.availability)}
            </b>
          </div>
          <div className="tt-row"><span>Ruptures</span><b>{hover.a.ruptures}</b></div>
          <div className="tt-hint">Cliquer pour ouvrir le détail</div>
        </div>
      )}
    </div>
  );
}

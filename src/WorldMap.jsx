import { useState } from 'react';
import { geoNaturalEarth1, geoPath } from 'd3-geo';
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

// Sequential blue ramp (light -> dark = low -> high revenue).
const SEQ = ['#9dc8f7', '#6aabf1', '#338ced', '#2370cd', '#1757ac', '#0e3d7e'];

export default function WorldMap({ airports, mode, onSelect }) {
  const [hover, setHover] = useState(null);
  const max = Math.max(1, ...airports.map((a) => a.rev));
  const sorted = [...airports].sort((a, b) => b.rev - a.rev); // big first, small on top
  const labelled = new Set(sorted.slice(0, 6).map((a) => a.code));

  return (
    <div className="map-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} className="map" role="img" aria-label="Carte des points de vente">
        <g>{LAND.map((d, i) => <path key={i} d={d} className="land" />)}</g>
        {sorted.map((a) => {
          const [x, y] = projection([a.lon, a.lat]);
          const r = 4 + 18 * Math.sqrt(a.rev / max);
          const fill = mode === 'sales' ? SEQ[Math.min(5, Math.floor((a.rev / max) * 6))] : STATUS[a.health].color;
          return (
            <g
              key={a.code}
              transform={`translate(${x},${y})`}
              className="pin"
              onMouseEnter={() => setHover({ a, x, y })}
              onMouseLeave={() => setHover(null)}
              onClick={() => onSelect(a.code)}
            >
              <circle r={r + 6} fill="transparent" />
              <circle r={r} fill={fill} fillOpacity={0.9} stroke="#fff" strokeWidth={2} />
              {labelled.has(a.code) && (
                <text y={-r - 5} textAnchor="middle" className="pin-label">{a.code}</text>
              )}
            </g>
          );
        })}
      </svg>

      <div className="map-legend">
        {mode === 'sales' ? (
          <>
            <span className="muted">Chiffre d'affaires</span>
            <span className="ramp">{SEQ.map((c) => <i key={c} style={{ background: c }} />)}</span>
            <span className="muted">faible → élevé · taille = CA</span>
          </>
        ) : (
          <>
            <span className="muted">Disponibilité des références</span>
            {STATUS_KEYS.map((k) => (
              <span key={k} className="legend-item">
                <i className="dot" style={{ background: STATUS[k].color }} />
                {AVAIL_LABELS[k]}
              </span>
            ))}
          </>
        )}
      </div>

      {hover && (
        <div className="tooltip" style={{ left: `${(hover.x / W) * 100}%`, top: `${(hover.y / H) * 100}%` }}>
          <strong>{hover.a.code} · {hover.a.name}</strong>
          <div className="muted">{hover.a.country} · {hover.a.region}</div>
          <div className="tt-row"><span>CA</span><b>{fmtMoney(hover.a.rev)}</b></div>
          <div className="tt-row"><span>Unités</span><b>{fmtInt(hover.a.units)}</b></div>
          <div className="tt-row"><span>Disponibilité</span><b>{fmtPct(hover.a.availability)}</b></div>
          <div className="tt-row"><span>Ruptures</span><b>{hover.a.ruptures}</b></div>
          <div className="muted small">Cliquer pour le détail</div>
        </div>
      )}
    </div>
  );
}

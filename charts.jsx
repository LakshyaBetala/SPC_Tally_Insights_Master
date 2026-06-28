// SPC — chart primitives (pure SVG, theme-aware via CSS vars)
const { useState, useMemo, useRef, useEffect } = React;

function buildScale(values, padTop = 0.12, padBot = 0.04) {
  const min = Math.min(...values), max = Math.max(...values);
  const range = (max - min) || 1;
  return { lo: min - range * padBot, hi: max + range * padTop };
}
function smoothPath(pts) {
  if (!pts.length) return '';
  if (pts.length === 1) return `M${pts[0][0]},${pts[0][1]}`;
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    const cx = (x0 + x1) / 2;
    d += ` C${cx},${y0} ${cx},${y1} ${x1},${y1}`;
  }
  return d;
}
function useWidth(ref, init = 600) {
  const [w, setW] = useState(init);
  useEffect(() => {
    if (!ref.current) return;
    const measure = () => setW(ref.current ? ref.current.clientWidth : init);
    measure();
    window.addEventListener('resize', measure);
    const t = setTimeout(measure, 60);
    return () => { window.removeEventListener('resize', measure); clearTimeout(t); };
  }, []);
  return w;
}

// ── Sparkline ──
function Sparkline({ data, w = 80, h = 30, stroke = "var(--brand)", fill = true }) {
  if (!data || data.length < 2) return null;
  const { lo, hi } = buildScale(data, 0.2, 0.2);
  const pts = data.map((v, i) => [(i / (data.length - 1)) * w, h - ((v - lo) / (hi - lo || 1)) * h]);
  const path = smoothPath(pts);
  const last = pts[pts.length - 1];
  return (
    <svg width={w} height={h} className="kpi__spark" viewBox={`0 0 ${w} ${h}`} style={{ display: 'block' }}>
      {fill && <path d={`${path} L${w},${h} L0,${h} Z`} fill={stroke} opacity="0.09" />}
      <path d={path} stroke={stroke} fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={last[0]} cy={last[1]} r="2.4" fill={stroke} />
    </svg>
  );
}

// ── Line/Area chart (multi-series, YoY) ──
function LineChart({ data, series, height = 240, yFmt = (v) => v, xKey = "m", showLegend = true }) {
  const ref = useRef(null);
  const w = useWidth(ref);
  const [hover, setHover] = useState(null);
  const pad = { l: 46, r: 16, t: 16, b: 30 };
  const iw = Math.max(0, w - pad.l - pad.r), ih = height - pad.t - pad.b;
  const allV = series.flatMap(s => data.map(d => d[s.key])).filter(v => v != null && v > 0);
  const { lo, hi } = buildScale(allV, 0.16, 0);
  const x = i => pad.l + (i / (data.length - 1)) * iw;
  const y = v => pad.t + ih - ((v - lo) / (hi - lo || 1)) * ih;
  const ticks = useMemo(() => Array.from({ length: 5 }, (_, i) => lo + ((hi - lo) * i) / 4), [lo, hi]);

  return (
    <div ref={ref} style={{ position: 'relative', width: '100%' }}>
      <svg width={w} height={height}>
        {ticks.map((t, i) => (
          <g key={i}>
            <line x1={pad.l} x2={w - pad.r} y1={y(t)} y2={y(t)} stroke="var(--line-soft)" strokeDasharray={i === 0 ? "0" : "2 4"} />
            <text x={pad.l - 9} y={y(t) + 3.5} fontSize="10.5" fill="var(--ink-faint)" fontFamily="IBM Plex Mono, monospace" textAnchor="end">{yFmt(t)}</text>
          </g>
        ))}
        {data.map((d, i) => (
          <text key={i} x={x(i)} y={height - 10} fontSize="10.5" fill="var(--ink-faint)" fontFamily="IBM Plex Mono, monospace" textAnchor="middle">{d[xKey]}</text>
        ))}
        {series.map((s) => {
          const pts = data.map((d, i) => [x(i), y(d[s.key])]).filter((_, i) => data[i][s.key] > 0);
          const path = smoothPath(pts);
          return (
            <g key={s.key}>
              {s.area !== false && <path d={`${path} L${pts[pts.length-1][0]},${pad.t+ih} L${pts[0][0]},${pad.t+ih} Z`} fill={s.color} opacity={s.dashed ? 0 : 0.07} />}
              <path d={path} stroke={s.color} strokeWidth={s.dashed ? 1.5 : 2.2} fill="none" strokeDasharray={s.dashed ? "5 4" : "0"} strokeLinecap="round" strokeLinejoin="round" opacity={s.dashed ? 0.7 : 1} />
              {!s.dashed && pts.map(([px, py], i) => <circle key={i} cx={px} cy={py} r="2.6" fill="var(--panel)" stroke={s.color} strokeWidth="1.6" />)}
            </g>
          );
        })}
        {hover != null && <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={pad.t + ih} stroke="var(--line-2)" strokeDasharray="3 3" />}
        {data.map((d, i) => (
          <rect key={i} x={x(i) - iw / data.length / 2} y={pad.t} width={iw / data.length} height={ih} fill="transparent"
            onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} />
        ))}
      </svg>
      {hover != null && (
        <div className="chart-tip" style={{ left: Math.min(Math.max(x(hover), 60), w - 60), top: pad.t + 2 }}>
          <div className="tl">{data[hover][xKey]}</div>
          {series.map(s => <div key={s.key}><span style={{ color: s.color }}>● </span>{s.name} {yFmt(data[hover][s.key])}</div>)}
        </div>
      )}
      {showLegend && (
        <div className="legend" style={{ marginTop: 10 }}>
          {series.map(s => <span key={s.key}><span className="legend__sw" style={{ background: s.color, opacity: s.dashed ? 0.6 : 1 }}></span>{s.name}</span>)}
        </div>
      )}
    </div>
  );
}

// ── Grouped bars (YoY by month) ──
function GroupedBars({ data, height = 240, yFmt = (v) => v, xKey = "m", a = { key: "cy", name: "This year", color: "var(--c-1)" }, b = { key: "ly", name: "Last year", color: "var(--ink-faint)" } }) {
  const ref = useRef(null);
  const w = useWidth(ref);
  const [hover, setHover] = useState(null);
  const pad = { l: 42, r: 14, t: 14, b: 30 };
  const iw = Math.max(0, w - pad.l - pad.r), ih = height - pad.t - pad.b;
  const max = Math.max(...data.flatMap(d => [d[a.key], d[b.key]])) * 1.12;
  const slot = iw / data.length;
  const bw = Math.min(16, slot * 0.32);
  const yB = pad.t + ih;
  return (
    <div ref={ref} style={{ position: 'relative', width: '100%' }}>
      <svg width={w} height={height}>
        {[0, 0.25, 0.5, 0.75, 1].map((t, i) => (
          <g key={i}>
            <line x1={pad.l} x2={w - pad.r} y1={pad.t + ih * t} y2={pad.t + ih * t} stroke="var(--line-soft)" strokeDasharray={i === 4 ? "0" : "2 4"} />
            <text x={pad.l - 8} y={pad.t + ih * t + 3.5} fontSize="10.5" fill="var(--ink-faint)" fontFamily="IBM Plex Mono, monospace" textAnchor="end">{yFmt(max * (1 - t))}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const cx = pad.l + slot * i + slot / 2;
          const hA = (d[a.key] / max) * ih, hB = (d[b.key] / max) * ih;
          return (
            <g key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={cx - bw - 1.5} y={yB - hB} width={bw} height={hB} fill={b.color} opacity="0.55" rx="2" />
              <rect x={cx + 1.5} y={yB - hA} width={bw} height={hA} fill={a.color} rx="2" />
              <text x={cx} y={height - 10} fontSize="10.5" fill="var(--ink-faint)" fontFamily="IBM Plex Mono, monospace" textAnchor="middle">{d[xKey]}</text>
              {hover === i && <rect x={pad.l + slot * i} y={pad.t} width={slot} height={ih} fill="var(--ink)" opacity="0.03" />}
            </g>
          );
        })}
      </svg>
      {hover != null && (
        <div className="chart-tip" style={{ left: Math.min(Math.max(pad.l + slot * hover + slot / 2, 60), w - 60), top: pad.t + 2 }}>
          <div className="tl">{data[hover][xKey]}</div>
          <div><span style={{ color: a.color }}>● </span>{a.name} {yFmt(data[hover][a.key])}</div>
          <div><span style={{ color: b.color }}>● </span>{b.name} {yFmt(data[hover][b.key])}</div>
        </div>
      )}
      <div className="legend" style={{ marginTop: 10 }}>
        <span><span className="legend__sw" style={{ background: a.color }}></span>{a.name}</span>
        <span><span className="legend__sw" style={{ background: b.color, opacity: 0.55 }}></span>{b.name}</span>
      </div>
    </div>
  );
}

// ── Donut ──
function Donut({ data, size = 180, thickness = 26, centerLabel, centerValue, valFmt = (v) => v }) {
  const total = data.reduce((a, b) => a + b.value, 0);
  const r = (size - thickness) / 2, cx = size / 2, cy = size / 2;
  let cum = 0; const gap = 0.014;
  const arcs = data.map(d => {
    const start = cum, end = cum + d.value / total; cum = end;
    const a0 = (start + gap / 2) * 2 * Math.PI - Math.PI / 2;
    const a1 = (end - gap / 2) * 2 * Math.PI - Math.PI / 2;
    const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    const large = end - start > 0.5 ? 1 : 0;
    return { d, path: `M${x0},${y0} A${r},${r} 0 ${large} 1 ${x1},${y1}` };
  });
  return (
    <div style={{ display: 'flex', gap: 22, alignItems: 'center', flexWrap: 'wrap' }}>
      <svg width={size} height={size} style={{ flex: '0 0 auto' }}>
        {arcs.map((a, i) => <path key={i} d={a.path} stroke={a.d.color} strokeWidth={thickness} fill="none" strokeLinecap="butt" />)}
        {centerValue && (
          <g>
            <text x={cx} y={cy - 1} textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="22" fontWeight="500" fill="var(--ink)">{centerValue}</text>
            <text x={cx} y={cy + 17} textAnchor="middle" fontSize="9.5" fill="var(--ink-3)" letterSpacing="0.1em" style={{ textTransform: 'uppercase' }}>{centerLabel}</text>
          </g>
        )}
      </svg>
      <div style={{ flex: 1, minWidth: 160 }}>
        {data.map((d, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', padding: '6px 0', borderBottom: i < data.length - 1 ? '1px dashed var(--line)' : 'none' }}>
            <span className="legend__sw" style={{ background: d.color, marginRight: 10 }}></span>
            <span style={{ flex: 1, fontSize: 12.5, color: 'var(--ink-2)' }}>{d.label}</span>
            <span className="num" style={{ fontSize: 12.5, color: 'var(--ink)', fontWeight: 500 }}>{valFmt(d.value)}</span>
            <span className="num" style={{ fontSize: 11, color: 'var(--ink-faint)', width: 48, textAlign: 'right' }}>{((d.value / total) * 100).toFixed(0)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── HBars ──
function HBars({ rows, valKey = "cy", labelKey = "name", subKey, valFmt = (v) => `₹${v.toFixed(4)} Cr`, color = "var(--brand)", onRowClick }) {
  const max = Math.max(...rows.map(r => r[valKey]));
  return (
    <div>
      {rows.map((r, i) => (
        <div key={i} className={`hbar-row ${onRowClick ? 'clickable' : ''}`} onClick={onRowClick ? () => onRowClick(r) : undefined}>
          <div className="hbar-top">
            <span className="hbar-left"><span className="rank">{String(i + 1).padStart(2, '0')}</span><span className="hbar-name">{r[labelKey]}</span>{subKey && <span className="hbar-sub">{r[subKey]}</span>}</span>
            <span className="hbar-val">{valFmt(r[valKey])}</span>
          </div>
          <div className="bar"><i style={{ width: `${(r[valKey] / max) * 100}%`, background: r.color || color }} /></div>
        </div>
      ))}
    </div>
  );
}

// ── Aging buckets ──
function AgingBars({ rows, unit = "Cr", countKey = "parties", countLabel = "parties" }) {
  const max = Math.max(...rows.map(r => r.amt));
  const total = rows.reduce((a, b) => a + b.amt, 0);
  return (
    <div>
      <div className="spread" style={{ marginBottom: 16 }}>
        <span className="muted" style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 700 }}>Total outstanding</span>
        <span className="num" style={{ fontSize: 20, fontWeight: 600 }}>₹{total.toFixed(4)} {unit}</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${rows.length}, 1fr)`, gap: 12 }}>
        {rows.map((r, i) => (
          <div key={i}>
            <div style={{ display: 'flex', alignItems: 'flex-end', height: 96, paddingBottom: 4 }}>
              <div style={{ width: '100%', height: `${(r.amt / max) * 100}%`, background: r.color, borderRadius: '5px 5px 0 0', minHeight: 4 }} />
            </div>
            <div style={{ borderTop: '2px solid var(--line)', paddingTop: 8 }}>
              <div className="num" style={{ fontSize: 14, fontWeight: 600, color: 'var(--ink)' }}>₹{r.amt.toFixed(4)}</div>
              <div className="muted" style={{ fontSize: 10.5, marginTop: 2 }}>{r.bucket}</div>
              <div className="muted" style={{ fontSize: 10, marginTop: 1 }}>{r[countKey]} {countLabel}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

Object.assign(window, { Sparkline, LineChart, GroupedBars, Donut, HBars, AgingBars });

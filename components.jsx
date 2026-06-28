// SPC — shared components
function Icon({ name, size = 17 }) {
  const s = { width: size, height: size, fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' };
  switch (name) {
    case 'pulse':    return <svg {...s} viewBox="0 0 24 24"><path d="M3 12h4l2-7 4 14 2-7h6"/></svg>;
    case 'sales':    return <svg {...s} viewBox="0 0 24 24"><path d="M3 3v18h18"/><path d="M7 14l3-4 3 2 5-7"/></svg>;
    case 'udhaari':  return <svg {...s} viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/><circle cx="8" cy="14.5" r="1.2"/></svg>;
    case 'stock':    return <svg {...s} viewBox="0 0 24 24"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22" x2="12" y2="12"/></svg>;
    case 'supply':   return <svg {...s} viewBox="0 0 24 24"><path d="M1 3h15v13H1z"/><path d="M16 8h4l3 3v5h-7V8z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>;
    case 'search':   return <svg {...s} viewBox="0 0 24 24" width="15" height="15"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>;
    case 'download': return <svg {...s} viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>;
    case 'print':    return <svg {...s} viewBox="0 0 24 24"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>;
    case 'filter':   return <svg {...s} viewBox="0 0 24 24"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>;
    case 'up':       return <svg {...s} viewBox="0 0 24 24"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>;
    case 'down':     return <svg {...s} viewBox="0 0 24 24"><line x1="7" y1="7" x2="17" y2="17"/><polyline points="17 7 17 17 7 17"/></svg>;
    case 'sun':      return <svg {...s} viewBox="0 0 24 24" width="15" height="15"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>;
    case 'moon':     return <svg {...s} viewBox="0 0 24 24" width="15" height="15"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>;
    case 'bell':     return <svg {...s} viewBox="0 0 24 24"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>;
    case 'calendar': return <svg {...s} viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>;
    case 'phone':    return <svg {...s} viewBox="0 0 24 24" width="14" height="14"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3-8.6A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.2-1.2a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.7 2z"/></svg>;
    case 'collapse': return <svg {...s} viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="9" y1="4" x2="9" y2="20"/><path d="m15 9-2 3 2 3"/></svg>;
    case 'expand':   return <svg {...s} viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="9" y1="4" x2="9" y2="20"/><path d="m13 9 2 3-2 3"/></svg>;
    case 'settings': return <svg {...s} viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>;
    default: return null;
  }
}

// Clean actuals-focused KPI
function KPI({ d, accent, span }) {
  const cls = d.tone === 'warn' ? 'accent-warn' : d.tone === 'good' ? 'accent-good' : '';
  const stroke = d.tone === 'warn' ? 'var(--warn)' : d.tone === 'good' ? 'var(--ok)' : (accent || 'var(--brand)');
  
  let val = d.value;
  let unit = d.unit;
  
  if ((d.id === 'revenue' || d.id === 'rev') && window.SPC.TURNOVER_SPLIT && span) {
    const split = window.SPC.TURNOVER_SPLIT[span];
    if (split) {
      val = split.value;
      unit = split.unit;
    }
  } else if (d.id === 'profit' && window.SPC.PROFIT_SPLIT && span) {
    const split = window.SPC.PROFIT_SPLIT[span];
    if (split) {
      val = split.value;
      unit = split.unit;
    }
  } else if (d.id === 'spend' && window.SPC.PURCHASES_SPLIT && span) {
    const split = window.SPC.PURCHASES_SPLIT[span];
    if (split) {
      val = split.value;
      unit = split.unit;
    }
  }

  return (
    <div className={`kpi ${cls}`}>
      <div className="kpi__label">{d.label}</div>
      {d.sub && <div className="kpi__sub">{d.sub}</div>}
      <div className="kpi__val">{val}{unit && <span className="unit">{unit}</span>}</div>
      <div className="kpi__strip" style={{ marginTop: 12 }}><Sparkline data={d.series} w={190} h={26} stroke={stroke} /></div>
      <div className={`kpi__note ${d.tone === 'warn' ? 'warn' : ''}`}>{d.note}</div>
    </div>
  );
}

function Panel({ title, sub, tools, footer, children, flush }) {
  return (
    <div className="panel">
      {(title || tools) && (
        <div className="panel__head">
          {title && <div><div className="panel__title">{title}</div>{sub && <div className="panel__sub">{sub}</div>}</div>}
          {tools && <div className="panel__tools">{tools}</div>}
        </div>
      )}
      <div className={`panel__body ${flush ? 'flush' : ''}`}>{children}</div>
      {footer && <div className="panel__foot">{footer}</div>}
    </div>
  );
}

function Seg({ options, value, onChange }) {
  return <div className="seg">{options.map(o => <button key={o} className={value === o ? 'is-on' : ''} onClick={() => onChange(o)}>{o}</button>)}</div>;
}

function PageHead({ title, sub, filters }) {
  return (
    <div className="page__head">
      <div><h1 className="page__title">{title}</h1><div className="page__sub">{sub}</div></div>
      <div className="page__filters">{filters}</div>
    </div>
  );
}

function AlertsList({ items }) {
  return (
    <div>
      {items.map((a, i) => (
        <div key={i} className={`alert ${a.sev}`}>
          <span className="alert__dot"></span>
          <span className="alert__tag">{a.tag}</span>
          <span className="alert__msg">{a.msg}</span>
          {a.action ? <button className="alert__action">{a.action}</button> : <span></span>}
        </div>
      ))}
    </div>
  );
}

// ── Export utilities ──
function exportTableToExcel(tableEl, filename) {
  if (!window.XLSX) { showToast('SheetJS library not loaded'); return; }
  const wb = XLSX.utils.table_to_book(tableEl, { sheet: 'Sheet1' });
  XLSX.writeFile(wb, `${filename}.xlsx`);
  showToast(`Exported ${filename}.xlsx`);
}

function exportDashboardPDF() {
  showToast('PDF export — available with jsPDF integration');
}

function showToast(msg) {
  const existing = document.querySelector('.export-toast');
  if (existing) existing.remove();
  const el = document.createElement('div');
  el.className = 'export-toast';
  el.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>${msg}`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

Object.assign(window, { Icon, KPI, Panel, Seg, PageHead, AlertsList, exportTableToExcel, exportDashboardPDF, showToast });

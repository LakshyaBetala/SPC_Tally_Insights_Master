// SPC — Views C: Alerts center, Reports library
const Sc = window.SPC;

// ════════════ ALERTS ════════════
function AlertsView() {
  const [filter, setFilter] = React.useState('All');
  const all = Sc.ALERTS_FULL;
  const counts = {
    All: all.length,
    Critical: all.filter(a => a.sev === 'critical').length,
    Warning: all.filter(a => a.sev === 'warning').length,
    Info: all.filter(a => a.sev === 'info').length,
  };
  const shown = filter === 'All' ? all : all.filter(a => a.sev === filter.toLowerCase());
  const unread = all.filter(a => !a.read).length;

  return (
    <div className="page">
      <PageHead title="Alerts" sub={`${unread} unread · what the books are flagging right now`}
        filters={<>
          <Seg options={['All', 'Critical', 'Warning', 'Info']} value={filter} onChange={setFilter} />
          <button className="btn">Mark all read</button>
        </>} />

      {/* severity summary */}
      <div className="grid cols-4">
        {[
          { k: 'Critical', n: counts.Critical, c: 'var(--bad)', bg: 'var(--neg-bg)', sub: 'needs action today' },
          { k: 'Warning', n: counts.Warning, c: 'var(--warn)', bg: 'var(--warn-bg)', sub: 'review this week' },
          { k: 'Info', n: counts.Info, c: 'var(--c-2)', bg: 'color-mix(in srgb,var(--c-2) 14%,transparent)', sub: 'for your awareness' },
          { k: 'Resolved (7d)', n: 14, c: 'var(--ok)', bg: 'var(--pos-bg)', sub: 'cleared this week' },
        ].map((x, i) => (
          <div key={i} className="kpi" style={{ minHeight: 0 }}>
            <div className="kpi__label" style={{ color: x.c }}>{x.k}</div>
            <div className="kpi__val" style={{ marginTop: 8 }}>{x.n}</div>
            <div className="kpi__note" style={{ borderTop: 'none', paddingTop: 6 }}>{x.sub}</div>
          </div>
        ))}
      </div>

      <Panel title={filter === 'All' ? 'All Alerts' : `${filter} Alerts`} sub="Newest first · click an item to open the related screen" flush>
        <div>
          {shown.map((a, i) => (
            <div key={a.id || i} className={`alertc ${a.sev} ${a.read ? '' : 'unread'}`}
              onClick={() => a.route && window.__goRoute(a.route, a.party)}
              style={{ cursor: a.route ? 'pointer' : 'default' }}>
              <span className="alertc__dot"></span>
              <div className="alertc__main">
                <div className="alertc__top">
                  <span className="alertc__title">{a.title}</span>
                  <span className={`pill ${a.sev === 'critical' ? 'bad' : a.sev === 'warning' ? 'warn' : 'info'}`}><span className="dot"></span>{a.tag}</span>
                </div>
                <div className="alertc__msg">{a.msg}</div>
                <div className="alertc__meta">
                  <span>{a.when}</span><span className="dimdot">·</span><span>from {a.source}</span>
                </div>
              </div>
              {a.action && <button className="alert__action" onClick={(e) => { e.stopPropagation(); a.route && window.__goRoute(a.route, a.party); }}>{a.action}</button>}
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="Alert Rules" sub="When the system should notify you — and where"
        tools={<button className="btn">+ New rule</button>} flush>
        <table className="table">
          <thead><tr><th>Rule</th><th>Trigger condition</th><th>Channel</th><th className="num">Status</th></tr></thead>
          <tbody>
            {Sc.ALERT_RULES.map((r, i) => (
              <tr key={i}>
                <td className="strong">{r.name}</td>
                <td className="muted">{r.desc}</td>
                <td className="muted">{r.channel}</td>
                <td className="num"><span className={`toggle ${r.on ? 'on' : ''}`}><span className="toggle__knob"></span></span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}

// ════════════ REPORTS ════════════
function ReportsView() {
  return (
    <div className="page">
      <PageHead title="Reports" sub="Pull any statement on demand, or schedule it — all sourced from Tally"
        filters={<>
          <div className="search-wrap"><Icon name="search" /><input className="search" style={{ width: 220 }} placeholder="Search reports" /></div>
          <button className="btn is-primary"><Icon name="download" size={15} />New export</button>
        </>} />

      {/* quick stats */}
      <div className="grid cols-4">
        {[
          { l: 'Report templates', v: '16', n: 'across 4 groups' },
          { l: 'Scheduled', v: '3', n: 'running automatically' },
          { l: 'Generated this month', v: '212', n: 'PDF · XLSX · JSON' },
          { l: 'Last Tally sync', v: Sc.META?.syncedAt ? new Date(Sc.META.syncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '06:10', n: `today · ${Sc.META?.vouchersCount || 1284} vouchers` },
        ].map((x, i) => (
          <div key={i} className="kpi" style={{ minHeight: 0 }}>
            <div className="kpi__label">{x.l}</div>
            <div className="kpi__val" style={{ marginTop: 8 }}>{x.v}</div>
            <div className="kpi__note" style={{ borderTop: 'none', paddingTop: 6 }}>{x.n}</div>
          </div>
        ))}
      </div>

      {/* scheduled */}
      <Panel title="Scheduled Reports" sub="Auto-generated and delivered — owner never has to ask"
        tools={<button className="btn">+ Schedule</button>} flush>
        <table className="table">
          <thead><tr><th>Report</th><th>When</th><th>Sent to</th><th>Delivery</th><th className="num">Active</th></tr></thead>
          <tbody>
            {Sc.SCHEDULED.map((s, i) => (
              <tr key={i}>
                <td className="strong">{s.name}</td>
                <td className="muted num" style={{ fontSize: 11.5 }}>{s.when}</td>
                <td className="muted">{s.to}</td>
                <td className="muted">{s.fmt}</td>
                <td className="num"><span className={`toggle ${s.on ? 'on' : ''}`}><span className="toggle__knob"></span></span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      {/* report library */}
      {Sc.REPORT_GROUPS.map((g, gi) => (
        <div key={gi}>
          <div className="report-group-head">{g.group}</div>
          <div className="grid cols-2">
            {g.reports.map((r, i) => (
              <div key={i} className="report-card">
                <div className="report-card__main">
                  <div className="report-card__name">{r.name}</div>
                  <div className="report-card__desc">{r.desc}</div>
                  <div className="report-card__tally"><Icon name="stock" size={12} /> {r.tally}</div>
                </div>
                <div className="report-card__side">
                  <div className="report-card__fmts">
                    {r.fmt.map(f => <span key={f} className="fmt-chip">{f}</span>)}
                  </div>
                  <div className="report-card__last">updated {r.last}</div>
                  <button className="btn is-primary report-card__btn"><Icon name="download" size={13} />Generate</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

Object.assign(window, { AlertsView, ReportsView });

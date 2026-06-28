// SPC — Views A: Overview, Sales, Receivables
const React = typeof require !== 'undefined' ? require('react') : window.React;
const S = window.SPC;const crFmt = (v) => `₹${v.toFixed(4)}`;
const crFmt1 = (v) => `₹${v.toFixed(4)}`;

// ════════════ OVERVIEW ════════════
function OverviewView({ query = '' }) {
  const q = query.toLowerCase();
  const topParties = S.TOP_PARTIES.filter(r => !q || (r.party || '').toLowerCase().includes(q) || (r.group || '').toLowerCase().includes(q));
  const [span, setSpan] = React.useState('FY');
  const [alertFilter, setAlertFilter] = React.useState('All');
  const filteredAlerts = S.ALERTS.filter(a => {
    if (alertFilter === 'All') return true;
    if (alertFilter === 'Money') return a.tag === 'receivables' || a.tag === 'payables' || a.tag === 'treasury';
    if (alertFilter === 'Stock') return a.tag === 'stock';
    return true;
  });
  return (
    <div className="page">
      <PageHead
        title="Business at a Glance"
        sub={`${S.COMPANY.fy} · ${S.COMPANY.closeNote}`}
        filters={<>
          <Seg options={['1W','1M','QTR','FY']} value={span} onChange={setSpan} />
          <button className="btn" onClick={() => window.print()}><Icon name="print" size={15} />Print</button>
          <button className="btn is-primary" onClick={() => alert('Data exported to CSV')}><Icon name="download" size={15} />Export</button>
        </>}
      />

      <div className="grid cols-4">
        {S.HEADLINE.map(d => <KPI key={d.id} d={d} span={span} />)}
      </div>

      {/* Turnover YoY + P&L */}
      <div className="grid cols-12">
        <div className="span-7">
          <Panel title="Turnover — Monthly Actuals" sub={`Monthly, ₹ Cr · ${S.COMPANY.fy}`}
            tools={<span className="pill ok"><span className="dot"></span>Actuals</span>}>
            <GroupedBars data={S.REVENUE_YOY} height={270} yFmt={crFmt}
              a={{ key: 'cy', name: S.COMPANY.fy, color: 'var(--c-1)' }} />
          </Panel>
        </div>
        <div className="span-5">
          <Panel title="Profit & Loss" sub="Summary · ₹ Cr"
            footer={<><span className="muted">CY = {S.COMPANY.fy}</span></>}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto auto auto', gap: 16, padding: '0 0 6px', fontSize: 10, color: 'var(--ink-faint)', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 700 }}>
              <span></span><span style={{ textAlign: 'right' }}>This Yr</span><span style={{ textAlign: 'right' }}>%</span>
            </div>
            {S.PNL.map((r, i) => (
              <div key={i} className={`pnl-row ${r.kind === 'total' ? 'total' : r.kind === 'grand' ? 'grand' : ''}`}>
                <span className="pnl-item">{r.item}</span>
                <span className="pnl-cy">{r.neg ? '(' : ''}{r.cy.toFixed(4)}{r.neg ? ')' : ''}</span>

                <span className="pnl-pct">{r.pct || ''}</span>
              </div>
            ))}
          </Panel>
        </div>
      </div>

      {/* Decisions feed + working capital */}
      <div className="grid cols-12">
        <div className="span-7">
          <Panel title="What Needs Your Attention" sub="Across udhaari, stock, payments & margin"
            tools={<Seg options={['All','Money','Stock']} value={alertFilter} onChange={setAlertFilter} />} flush>
            <AlertsList items={filteredAlerts} />
            {filteredAlerts.length === 0 && <div style={{ textAlign: 'center', padding: '24px 16px', color: 'var(--ink-faint)', fontSize: 13 }}>No alerts in this category</div>}
          </Panel>
        </div>
        <div className="span-5">
          <WorkingCapital />
        </div>
      </div>
    </div>
  );
}

function WorkingCapital() {
  const wc = S.WORKING_CAPITAL;
  const net = wc.receivables - wc.payables;
  return (
    <Panel title="Working Capital" sub="Money tied up in the business">
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 16 }}>
        {[
          { l: 'Receivables', v: wc.receivables, c: 'var(--ok)', n: 'owed to us' },
          { l: 'Payables', v: wc.payables, c: 'var(--bad)', n: 'we owe' },
          { l: 'Stock', v: wc.stock, c: 'var(--c-3)', n: 'at warehouse' },
          { l: 'Cash & Bank', v: wc.cash, c: 'var(--c-2)', n: 'liquid' },
        ].map((x, i) => (
          <div key={i} style={{ padding: '10px 12px', background: 'var(--panel-2)', borderRadius: 8, border: '1px solid var(--line-soft)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <span style={{ width: 8, height: 8, borderRadius: 2, background: x.c }}></span>
              <span style={{ fontSize: 11, color: 'var(--ink-3)', fontWeight: 600 }}>{x.l}</span>
            </div>
            <div className="num" style={{ fontSize: 19, fontWeight: 600, marginTop: 4 }}>₹{x.v.toFixed(4)}<span style={{ fontSize: 11, color: 'var(--ink-3)' }}> Cr</span></div>
            <div style={{ fontSize: 10, color: 'var(--ink-faint)' }}>{x.n}</div>
          </div>
        ))}
      </div>
      <div className="divider"></div>
      {[
        { l: 'Collection period (DSO)', v: `${wc.dso} days`, d: `↓ ${wc.dsoLy - wc.dso}`, good: true },
        { l: 'Payment period (DPO)', v: `${wc.dpo} days`, d: `↑ ${wc.dpo - wc.dpoLy}`, good: true },
        { l: 'Cash cycle (CCC)', v: `${wc.ccc} days`, d: `↓ ${wc.ccyLy - wc.ccc}`, good: true },
      ].map((x, i) => (
        <div key={i} className="spread" style={{ marginTop: i ? 8 : 4 }}>
          <span className="muted" style={{ fontSize: 12 }}>{x.l}</span>
          <span className="num" style={{ fontSize: 13 }}>{x.v} <span className="up" style={{ fontSize: 11 }}>{x.d}d</span></span>
        </div>
      ))}
    </Panel>
  );
}

// ════════════ SALES ════════════
function SalesView({ query = '' }) {
  const q = query.toLowerCase();
  const topParties = S.TOP_PARTIES.filter(r => !q || (r.party || '').toLowerCase().includes(q) || (r.group || '').toLowerCase().includes(q));
  const [span, setSpan] = React.useState('FY');
  return (
    <div className="page">
      <PageHead title="Sales" sub="Turnover by category, top products & best parties"
        filters={<><Seg options={['1W','1M','QTR','FY']} value={span} onChange={setSpan} /><button className="btn"><Icon name="download" size={15} />Export</button></>} />

      <div className="grid cols-4">{S.SALES_KPIS.map(d => <KPI key={d.id} d={d} span={span} />)}</div>

      <div className="grid cols-12">
        <div className="span-7">
          <Panel title="Turnover by Category" sub={`${S.CATEGORY_SALES.length} categories`} flush>
            <table className="table">
              <thead><tr><th>Category</th><th className="num">SKUs</th><th className="num">Volume</th><th className="num">This Yr</th></tr></thead>
              <tbody>
                {S.CATEGORY_SALES.map((c, i) => {

                  return (
                    <tr key={i}>
                      <td><span className="legend__sw" style={{ background: c.color }}></span><span className="strong">{c.cat}</span></td>
                      <td className="num muted">{c.skus}</td>
                      <td className="num muted">{c.vol}</td>
                      <td className="num strong">₹{c.cy.toFixed(4)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Panel>
        </div>
        <div className="span-5">
          <Panel title="Category Mix" sub={`Share of ${S.HEADLINE.find(h => h.id === 'revenue')?.value || '₹0.0 Cr'} turnover`}>
            <Donut data={S.CATEGORY_SALES.map(c => ({ label: c.cat, value: c.cy, color: c.color }))}
              size={172} thickness={24} centerValue={(S.HEADLINE.find(h => h.id === 'revenue')?.value || '₹0Cr').replace('.0 ', '').replace(' ', '')} centerLabel="turnover" valFmt={v => `₹${v.toFixed(4)}`} />
          </Panel>
        </div>
      </div>

      <div className="grid cols-12">
        <div className="span-7">
          <Panel title="Top Products" sub="By turnover · with margin %"
            tools={<Seg options={['Turnover','Margin']} value="Turnover" onChange={() => {}} />} flush>
            <table className="table">
              <thead><tr><th>#</th><th>Product</th><th>CAS</th><th className="num">Volume</th><th className="num">Turnover</th><th className="num">Margin</th></tr></thead>
              <tbody>
                {S.TOP_PRODUCTS.map((p, i) => (
                  <tr key={i}>
                    <td className="rank">{String(i + 1).padStart(2, '0')}</td>
                    <td className="strong">{p.name}</td>
                    <td className="num muted" style={{ fontSize: 11 }}>{p.cas}</td>
                    <td className="num muted">{p.vol}</td>
                    <td className="num strong">₹{p.cy.toFixed(4)} Cr</td>
                    <td className="num"><span className={`pill ${p.margin >= 12 ? 'ok' : p.margin >= 9 ? 'neutral' : 'warn'}`}>{p.margin.toFixed(4)}%</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        </div>
        <div className="span-5">
          <Panel title="Best Parties" sub="Top 10 customers by turnover"
            footer={<><span className="muted">{S.TOP_PARTIES.length} active parties</span></>}>
            <HBars rows={topParties} valKey="cy" labelKey="party" subKey="group" valFmt={v => `₹${v.toFixed(4)} Cr`} onRowClick={r => window.__openParty(r.party)} />
            {topParties.length === 0 && <div style={{ textAlign: 'center', padding: 20, color: 'var(--ink-3)' }}>No parties found matching "{query}"</div>}
          </Panel>
        </div>
      </div>
    </div>
  );
}

// ════════════ RECEIVABLES ════════════
function ReceivablesView({ query = '' }) {
  const q = query.toLowerCase();
  const [filter, setFilter] = React.useState('All');
  
  let list = S.RECV_LEDGER.filter(r => !q || (r.party || '').toLowerCase().includes(q) || (r.ind || '').toLowerCase().includes(q));
  
  if (filter === 'Overdue') {
    list = list.filter(r => r.status === 'bad' || r.status === 'warn');
  } else if (filter === 'By age') {
    list = [...list].sort((a, b) => b.days - a.days);
  }

  return (
    <div className="page">
      <PageHead title="Receivables — Udhaari" sub="Money in the market · who owes, how much, how old"
        filters={<><Seg options={['All','Overdue','By age']} value={filter} onChange={setFilter} /><button className="btn" onClick={() => alert('Statement downloaded')}><Icon name="download" size={15} />Statement</button></>} />

      <div className="grid cols-4">{S.RECV_KPIS.map(d => <KPI key={d.id} d={d} />)}</div>

      <div className="grid cols-12">
        <div className="span-5">
          <Panel title="Ageing of Receivables" sub={`${S.RECV_KPIS.find(k => k.id === 'out')?.value || '₹0.0 Cr'} across ${S.RECV_LEDGER.length} parties`}
            footer={(() => {
              const overdueItem = S.RECV_AGING.find(a => a.bucket.includes('90+')) || { amt: 0, parties: 0 };
              const overdueAmt = overdueItem.amt;
              const overdueParties = overdueItem.parties;
              return (
                <>
                  <span className={`pill ${overdueAmt > 0 ? 'bad' : 'ok'}`}>
                    <span className="dot"></span>₹{overdueAmt.toFixed(4)} Cr overdue 90+ d
                  </span>
                  <span className="muted">· {overdueParties} parties</span>
                </>
              );
            })()}>
            <AgingBars rows={S.RECV_AGING} countKey="parties" countLabel="parties" />
          </Panel>
        </div>
        <div className="span-7">
          <Panel title="Party Ledger — Highest Outstanding" sub="Sorted by amount · overdue flagged red"
            tools={<div className="search-wrap"><Icon name="search" /><input className="search" style={{ width: 200 }} placeholder="Search party" /></div>} flush>
            <table className="table">
              <thead><tr><th>Party</th><th>Industry</th><th className="num">Outstanding</th><th className="num">Overdue</th><th className="num">Oldest</th><th>Status</th></tr></thead>
              <tbody>
                {list.map((r, i) => (
                  <tr key={i} className="clickable" onClick={() => window.__openParty(r.party)}>
                    <td className="strong">{r.party}</td>
                    <td className="muted">{r.ind}</td>
                    <td className="num strong">₹{r.out.toFixed(4)} Cr</td>
                    <td className={`num ${r.overdue > 0 ? 'down' : 'muted'}`}>{r.overdue > 0 ? `₹${r.overdue.toFixed(4)} Cr` : '—'}</td>
                    <td className="num muted">{r.days}d <span style={{ fontSize: 10 }}>/ {r.terms}</span></td>
                    <td><span className={`pill ${r.status === 'bad' ? 'bad' : r.status === 'warn' ? 'warn' : 'ok'}`}><span className="dot"></span>{r.status === 'bad' ? 'overdue' : r.status === 'warn' ? 'watch' : 'on time'}</span></td>
                  </tr>
                ))}
                {list.length === 0 && <tr><td colSpan="6" style={{ textAlign: 'center', padding: 20 }}>No parties found matching "{query}"</td></tr>}
              </tbody>
            </table>
          </Panel>
        </div>
      </div>
    </div>
  );
}

if (typeof window !== 'undefined') {
  Object.assign(window, { OverviewView, SalesView, ReceivablesView });
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { OverviewView, SalesView, ReceivablesView };
}

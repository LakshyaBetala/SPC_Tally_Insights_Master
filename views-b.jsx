// SPC — Views B: Stock, Suppliers
const Sb = window.SPC;

// ════════════ STOCK ════════════
function StockView() {
  const [selectedCat, setSelectedCat] = React.useState('All');
  const customCats = Sb.STOCK_BY_CAT.map(c => c.cat);
  const categories = (Sb.COMPANY && Sb.COMPANY.name === 'Test Co')
    ? ['All', 'Acids', 'Solvents', 'Glycols']
    : ['All', ...new Set(customCats)];

  const filteredAlerts = Sb.STOCK_ALERTS.filter(t => {
    if (selectedCat === 'All') return true;
    const groupName = t.group || '';
    return groupName.toLowerCase().includes(selectedCat.toLowerCase());
  });

  return (
    <div className="page">
      <PageHead title="Stock — Maal" sub="What's at the warehouse, what's moving, what's stuck"
        filters={<><Seg options={categories} value={selectedCat} onChange={setSelectedCat} /><button className="btn" onClick={() => alert('Data exported to CSV')}><Icon name="download" size={15} />Export</button></>} />

      <div className="grid cols-4">{Sb.STOCK_KPIS.map(d => <KPI key={d.id} d={d} />)}</div>

      <div className="grid cols-12">
        <div className="span-5">
          <Panel title="Stock Value by Category" sub={`${Sb.STOCK_KPIS.find(k=>k.id==='val')?.value || '₹0.0 Cr'} at warehouse`}>
            <Donut data={Sb.STOCK_BY_CAT.map((s, i) => ({ label: s.cat, value: s.val, color: ['var(--c-1)', 'var(--c-3)', 'var(--c-4)', 'var(--c-5)'][i % 4] }))}
              size={172} thickness={24} centerValue={(Sb.STOCK_KPIS.find(k=>k.id==='val')?.value || '₹0Cr').replace('.0 ', '').replace(' ', '')} centerLabel="in stock" valFmt={v => `₹${v.toFixed(4)}`} />
          </Panel>
        </div>
        <div className="span-7">
          <Panel title="Reorder & Overstock Alerts" sub="SKUs breaching minimum or maximum levels" flush>
            <div style={{ padding: '8px 18px 14px' }}>
              {filteredAlerts.map((t, i) => {
                const name = t.sku || t.name || 'Unknown SKU';
                const subtext = t.cas ? `CAS ${t.cas}` : t.group || 'Stock Item';
                
                // Support both mock formats and live Tally quantities
                const qtyVal = t.cur !== undefined ? t.cur : (parseFloat(t.qty) || 0);
                const maxVal = t.max !== undefined ? t.max : 100;
                const reVal = t.re !== undefined ? t.re : 30;
                const unit = t.qty ? (t.qty.replace(/[0-9.\s-]/g, '') || 'NOS') : 'MT';
                
                const pct = Math.min(100, (qtyVal / maxVal) * 100);
                const rePct = (reVal / maxVal) * 100;
                
                const isCrit = t.tag === 'critical' || t.tag === 'crit';
                const isLow = t.tag === 'low';
                const isOver = t.tag === 'over';
                
                const color = isCrit ? 'var(--bad)' : isLow ? 'var(--warn)' : isOver ? 'var(--c-6)' : 'var(--ok)';
                const pill = isCrit ? 'bad' : isLow ? 'warn' : isOver ? 'info' : 'ok';
                const label = isCrit ? 'order now' : isLow ? 'low' : isOver ? 'overstock' : 'healthy';
                
                return (
                  <div key={i} className="gauge">
                    <div className="spread" style={{ marginBottom: 7 }}>
                      <span><span className="strong" style={{ fontSize: 13 }}>{name}</span><span className="muted" style={{ fontSize: 10.5, marginLeft: 8 }}>{subtext}</span></span>
                      <span className="row" style={{ gap: 10 }}>
                        <span className="num" style={{ fontSize: 12.5 }}>{qtyVal} <span className="muted">/ {maxVal} {unit}</span></span>
                        <span className={`pill ${pill}`}><span className="dot"></span>{label}</span>
                      </span>
                    </div>
                    <div className="gauge-track">
                      <div className="gauge-fill" style={{ width: `${pct}%`, background: color }} />
                      <div className="gauge-mark" style={{ left: `${rePct}%` }} title="reorder level" />
                    </div>
                    <div className="spread muted" style={{ fontSize: 10, marginTop: 4 }}><span>reorder at {reVal} {unit}</span><span>max {maxVal} {unit}</span></div>
                  </div>
                );
              })}
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}

// ════════════ SUPPLIERS / PURCHASES ════════════
function SuppliersView() {
  const [span, setSpan] = React.useState('FY');
  return (
    <div className="page">
      <PageHead title="Suppliers & Purchases" sub={`${Sb.TOP_SUPPLIERS.length} partners · spend, payables & MSME dues`}
        filters={<><Seg options={['1W','1M','QTR','FY']} value={span} onChange={setSpan} /><button className="btn" onClick={() => alert('Data exported to CSV')}><Icon name="download" size={15} />Export</button></>} />

      <div className="grid cols-4">{Sb.PUR_KPIS.map(d => <KPI key={d.id} d={d} span={span} />)}</div>

      <div className="grid cols-12">
        <div className="span-7">
          <Panel title="Top Suppliers" sub={`By purchase value · ${Sb.PUR_KPIS.find(k=>k.id==='spend')?.value || '₹0.0 Cr'} total`} flush>
            <table className="table">
              <thead><tr><th>#</th><th>Supplier</th><th className="num">SKUs</th><th className="num">Spend</th><th className="num">Share</th><th>Concentration</th></tr></thead>
              <tbody>
                {Sb.TOP_SUPPLIERS.map((s, i) => (
                  <tr key={i}>
                    <td className="rank">{i < 6 ? String(i + 1).padStart(2, '0') : '—'}</td>
                    <td className="strong">{s.name}</td>
                    <td className="num muted">{s.skus || '—'}</td>
                    <td className="num strong">₹{s.spend.toFixed(4)} Cr</td>
                    <td className="num muted">{s.share.toFixed(4)}%</td>
                    <td style={{ width: 120 }}><div className="bar" style={{ height: 5 }}><i style={{ width: `${s.share * 2.7}%`, background: s.color }} /></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        </div>
        <div className="span-5">
          <Panel title="Supplier Concentration" sub="Major partners by spend share"
            footer={<><span className="pill warn"><span className="dot"></span>{Sb.TOP_SUPPLIERS[0]?.name || 'Top'} {Sb.TOP_SUPPLIERS[0]?.share || 0}%</span><span className="muted">· monitor risk</span></>}>
            <Donut data={Sb.TOP_SUPPLIERS.map(s => ({ label: s.name, value: s.spend, color: s.color }))}
              size={172} thickness={24} centerValue={String(Sb.TOP_SUPPLIERS.length)} centerLabel="partners" valFmt={v => `₹${v.toFixed(4)}`} />
          </Panel>
        </div>
      </div>

      <div className="grid cols-12">
        <div className="span-6">
          <Panel title="Ageing of Payables" sub={`${Sb.PUR_KPIS.find(k=>k.id==='pay')?.value || '₹0.0 Cr'} owed across ${Object.values(Sb.PAY_AGING).reduce((acc, curr) => acc + curr.bills, 0)} bills`}>
            <AgingBars rows={Sb.PAY_AGING} countKey="bills" countLabel="bills" />
          </Panel>
        </div>
        <div className="span-6">
          <Panel title="MSME Payment Queue" sub="Statutory 45-day window · penalty risk if missed"
            tools={(() => {
              const msmeTotal = Sb.MSME_QUEUE.reduce((acc, curr) => acc + curr.amt, 0);
              return (
                <span className={`pill ${msmeTotal > 0 ? 'warn' : 'ok'}`}>
                  <span className="dot"></span>₹{msmeTotal.toFixed(4)} Cr due
                </span>
              );
            })()} flush>
            <table className="table">
              <thead><tr><th>Vendor (MSME)</th><th className="num">Amount</th><th className="num">Due in</th><th>Priority</th></tr></thead>
              <tbody>
                {Sb.MSME_QUEUE.map((m, i) => (
                  <tr key={i}>
                    <td className="strong">{m.vendor}</td>
                    <td className="num strong">₹{m.amt.toFixed(4)} Cr</td>
                    <td className="num muted">{m.due}</td>
                    <td><span className={`pill ${m.status === 'urgent' ? 'bad' : m.status === 'due-soon' ? 'warn' : 'ok'}`}><span className="dot"></span>{m.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { StockView, SuppliersView });

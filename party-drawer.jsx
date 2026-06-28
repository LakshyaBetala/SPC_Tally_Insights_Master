// SPC — Party statement drawer (Tally-style ledger drill-down)
const { useEffect: pdUE } = React;

// Contact + credit metadata (would come from Tally party master)
const PARTY_META = {
  "Kansai Nerolac":      { person:"Suresh Iyer",     phone:"+91 98400 21145", gst:"33AABCK1933Q1ZP", place:"Chennai, TN",     limit:4.0, terms:"45 d", avg:96  },
  "Asian Paints Ltd":    { person:"R. Venkatesh",     phone:"+91 99620 33421", gst:"33AAACA6666P1ZX", place:"Chennai, TN",     limit:6.0, terms:"30 d", avg:28  },
  "Sun Pharmaceutical":  { person:"Dr. A. Mehta",     phone:"+91 98210 55678", gst:"24AAACS1234R1ZA", place:"Vadodara, GJ",    limit:4.0, terms:"60 d", avg:64  },
  "MRF Limited":         { person:"K. Subramanian",   phone:"+91 94440 12399", gst:"33AAACM2026G1ZK", place:"Chennai, TN",     limit:5.0, terms:"30 d", avg:24  },
  "Godrej Consumer":     { person:"Nikhil Rao",       phone:"+91 99300 87654", gst:"27AAACG1234M1Z9", place:"Mumbai, MH",      limit:3.0, terms:"45 d", avg:112 },
  "Pidilite Industries": { person:"Mahesh Shah",      phone:"+91 98190 44556", gst:"27AAACP5678N1ZB", place:"Mumbai, MH",      limit:3.0, terms:"30 d", avg:30  },
  "Berger Paints":       { person:"S. Banerjee",      phone:"+91 98300 99001", gst:"19AAACB1112C1ZD", place:"Kolkata, WB",     limit:3.0, terms:"45 d", avg:34  },
  "Berger Paints India": { person:"S. Banerjee",      phone:"+91 98300 99001", gst:"19AAACB1112C1ZD", place:"Kolkata, WB",     limit:3.0, terms:"45 d", avg:34  },
  "Dr. Reddy's Labs":    { person:"P. Reddy",         phone:"+91 99490 22113", gst:"36AAACD1234E1ZF", place:"Hyderabad, TS",   limit:3.0, terms:"60 d", avg:70  },
  "Apollo Tyres":        { person:"Joseph Mathew",    phone:"+91 98460 33778", gst:"32AAACA9988L1ZG", place:"Kochi, KL",       limit:2.5, terms:"30 d", avg:26  },
  "Apollo Tyres Ltd":    { person:"Joseph Mathew",    phone:"+91 98460 33778", gst:"32AAACA9988L1ZG", place:"Kochi, KL",       limit:2.5, terms:"30 d", avg:26  },
  "Sakata Inx India":    { person:"H. Tanaka",        phone:"+91 98250 67890", gst:"24AAACS4567H1ZJ", place:"Ahmedabad, GJ",   limit:1.5, terms:"45 d", avg:92  },
  "DIC India Ltd":       { person:"Amit Sen",         phone:"+91 98310 45612", gst:"19AAACD7788K1ZM", place:"Kolkata, WB",     limit:2.0, terms:"45 d", avg:42  },
};

// Merge the receivables + sales records into one profile by name
function getPartyProfile(name) {
  const r = window.SPC.RECV_LEDGER.find(x => x.party === name);
  const s = window.SPC.TOP_PARTIES.find(x => x.name === name);
  const meta = PARTY_META[name] || { person:"—", phone:"—", gst:"—", place:"—", limit: 3.0, terms:"45 d", avg: 48 };
  const out = r ? r.out : (s ? s.due : 1.0);
  const overdue = r ? r.overdue : 0;
  const ind = (r && r.ind) || (s && s.ind) || "—";
  const turnover = s ? s.cy : (out * 4.2);
  const oldest = r ? r.days : 30;
  const flag = r ? r.flag : "ok";
  return { name, ind, out, overdue, turnover, oldest, flag, ...meta };
}

// Deterministic voucher ledger that lands on the outstanding balance (in ₹ Cr)
function buildLedger(p) {
  const L = (cr) => cr * 100; // crore -> lakh
  const outL = L(p.out);
  const inv = outL * 0.5, rec = outL * 0.38;
  const raw = [
    { d:"04 Feb", t:"Sales Invoice", ref:"SI/25-26/2218", dr: inv * 0.9 },
    { d:"11 Feb", t:"Receipt — NEFT", ref:"RCT/0771",      cr: rec },
    { d:"19 Feb", t:"Sales Invoice", ref:"SI/25-26/2294", dr: inv * 1.1 },
    { d:"02 Mar", t:"Receipt — NEFT", ref:"RCT/0809",      cr: rec * 0.9 },
    { d:"10 Mar", t:"Sales Invoice", ref:"SI/25-26/2377", dr: inv },
    { d:"18 Mar", t:"Credit Note",   ref:"CN/25-26/061",  cr: inv * 0.08 },
    { d:"24 Mar", t:"Sales Invoice", ref:"SI/25-26/2451", dr: inv * 0.85 },
    { d:"30 Mar", t:"Receipt — Chq",  ref:"RCT/0863",      cr: rec * 0.7 },
  ];
  const net = raw.reduce((a, t) => a + (t.dr || 0) - (t.cr || 0), 0);
  let bal = outL - net; // opening so final == outstanding
  const opening = bal;
  const rows = raw.map(t => { bal += (t.dr || 0) - (t.cr || 0); return { ...t, bal }; });
  return { opening, rows };
}

function PartyDrawer({ name, onClose }) {
  pdUE(() => {
    const h = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);

  if (!name) return null;
  const p = getPartyProfile(name);
  const { opening, rows } = buildLedger(p);
  const util = Math.min(100, (p.out / p.limit) * 100);
  const initials = name.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase();
  const fmtL = (l) => `₹${l.toFixed(4)} L`;
  const fmtCr = (l) => `₹${Number((l / 100).toFixed(4))} Cr`;

  const ageing = [
    { b: "0–30 d", v: Math.max(0, p.out - p.overdue - (p.flag === 'warn' ? p.out * 0.2 : 0)) },
    { b: "31–60 d", v: p.flag === 'warn' ? p.out * 0.2 : (p.overdue ? 0 : p.out * 0.1) },
    { b: "61–90 d", v: p.flag === 'warn' ? p.overdue : 0 },
    { b: "90+ d", v: p.flag === 'bad' ? p.overdue : 0 },
  ];
  const ageTotal = ageing.reduce((a, x) => a + x.v, 0) || 1;
  const ageColors = ['var(--ok)', 'var(--c-3)', 'var(--warn)', 'var(--bad)'];

  return (
    <div className="drawer-scrim" onClick={onClose}>
      <aside className="drawer" onClick={e => e.stopPropagation()}>
        {/* header */}
        <div className="drawer__head">
          <div className="row" style={{ gap: 13 }}>
            <div className="drawer__avatar">{initials}</div>
            <div>
              <div className="drawer__name serif">{p.name}</div>
              <div className="muted" style={{ fontSize: 12 }}>{p.ind} · {p.place}</div>
            </div>
          </div>
          <button className="btn icon-only is-ghost" onClick={onClose} aria-label="Close">✕</button>
        </div>

        <div className="drawer__body">
          {/* top stat strip */}
          <div className="drawer__stats">
            <div>
              <div className="ds-label">Outstanding</div>
              <div className="ds-val">₹{p.out.toFixed(4)}<span> Cr</span></div>
            </div>
            <div>
              <div className="ds-label">Overdue</div>
              <div className={`ds-val ${p.overdue > 0 ? 'down' : ''}`}>{p.overdue > 0 ? `₹${p.overdue.toFixed(4)}` : '—'}{p.overdue > 0 && <span> Cr</span>}</div>
            </div>
            <div>
              <div className="ds-label">FY Turnover</div>
              <div className="ds-val">₹{p.turnover.toFixed(4)}<span> Cr</span></div>
            </div>
            <div>
              <div className="ds-label">Avg pay days</div>
              <div className={`ds-val ${p.avg > 75 ? 'down' : ''}`}>{p.avg}<span> d</span></div>
            </div>
          </div>

          {/* credit limit */}
          <div className="drawer__card">
            <div className="spread" style={{ marginBottom: 9 }}>
              <span className="dc-title">Credit Limit</span>
              <span className="num" style={{ fontSize: 12.5 }}>₹{p.out.toFixed(4)} <span className="muted">/ ₹{p.limit.toFixed(4)} Cr</span></span>
            </div>
            <div className="bar" style={{ height: 8 }}>
              <i style={{ width: `${util}%`, background: util > 90 ? 'var(--bad)' : util > 70 ? 'var(--warn)' : 'var(--ok)' }} />
            </div>
            <div className="spread muted" style={{ fontSize: 11, marginTop: 7 }}>
              <span>{util.toFixed(0)}% utilised · terms {p.terms}</span>
              <span>oldest item {p.oldest} days</span>
            </div>
          </div>

          {/* ageing mini */}
          <div className="drawer__card">
            <div className="dc-title" style={{ marginBottom: 11 }}>Ageing of Outstanding</div>
            <div className="age-stack">
              {ageing.map((a, i) => a.v > 0 && (
                <div key={i} className="age-seg" style={{ width: `${(a.v / ageTotal) * 100}%`, background: ageColors[i] }} title={`${a.b}: ₹${a.v.toFixed(4)} Cr`} />
              ))}
            </div>
            <div className="age-legend">
              {ageing.map((a, i) => (
                <span key={i} className={a.v > 0 ? '' : 'faded'}>
                  <span className="legend__sw" style={{ background: ageColors[i] }}></span>{a.b} · ₹{a.v.toFixed(4)} Cr
                </span>
              ))}
            </div>
          </div>

          {/* contact */}
          <div className="drawer__card contact">
            <div>
              <div className="ds-label">Contact</div>
              <div style={{ fontSize: 13, fontWeight: 600, marginTop: 2 }}>{p.person}</div>
              <div className="muted num" style={{ fontSize: 12 }}>{p.phone}</div>
            </div>
            <div>
              <div className="ds-label">GSTIN</div>
              <div className="num" style={{ fontSize: 12, marginTop: 2 }}>{p.gst}</div>
            </div>
            <a className="btn is-primary" href={`tel:${p.phone.replace(/\s/g,'')}`} style={{ textDecoration: 'none' }}><Icon name="phone" size={13} />Call party</a>
          </div>

          {/* ledger */}
          <div className="drawer__ledger">
            <div className="dc-title" style={{ padding: '0 0 4px' }}>Ledger — last 8 vouchers <span className="muted" style={{ fontWeight: 400 }}>· synced from Tally</span></div>
            <table className="table ledger-table">
              <thead><tr><th>Date</th><th>Voucher</th><th className="num">Debit</th><th className="num">Credit</th><th className="num">Balance</th></tr></thead>
              <tbody>
                <tr className="opening">
                  <td className="muted">—</td><td className="muted">Opening Balance</td>
                  <td className="num"></td><td className="num"></td>
                  <td className="num strong">{fmtCr(opening)}</td>
                </tr>
                {rows.map((t, i) => (
                  <tr key={i}>
                    <td className="num muted">{t.d}</td>
                    <td><span className="strong" style={{ fontSize: 12 }}>{t.t}</span><br/><span className="muted num" style={{ fontSize: 10.5 }}>{t.ref}</span></td>
                    <td className="num">{t.dr ? fmtL(t.dr) : ''}</td>
                    <td className="num up">{t.cr ? fmtL(t.cr) : ''}</td>
                    <td className="num strong">{fmtCr(t.bal)}</td>
                  </tr>
                ))}
                <tr className="closing">
                  <td className="muted">31 Mar</td><td className="strong">Closing Balance</td>
                  <td className="num"></td><td className="num"></td>
                  <td className="num strong" style={{ color: 'var(--brand)' }}>₹{p.out.toFixed(4)} Cr</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="drawer__foot">
          <button className="btn"><Icon name="download" size={14} />Download statement</button>
          <button className="btn"><Icon name="print" size={14} />Print</button>
          <button className="btn is-primary" style={{ marginLeft: 'auto' }}>Send reminder</button>
        </div>
      </aside>
    </div>
  );
}

window.PartyDrawer = PartyDrawer;

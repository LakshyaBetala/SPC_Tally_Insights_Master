// SPC — App shell (with customizable menu)
const { useState: uS, useEffect: uE, useCallback: uC } = React;

const ALL_VIEWS = [
  { id: 'overview',    label: 'Overview',    icon: 'pulse',   badge: null },
  { id: 'sales',       label: 'Sales',       icon: 'sales',   badge: null },
  { id: 'receivables', label: 'Udhaari',     icon: 'udhaari', badge: null, alert: true },
  { id: 'stock',       label: 'Stock',       icon: 'stock',   badge: null },
  { id: 'suppliers',   label: 'Suppliers',   icon: 'supply',  badge: null },
  { id: 'alerts',      label: 'Alerts',      icon: 'bell',    badge: null, alert: true },
  { id: 'reports',     label: 'Reports',     icon: 'calendar', badge: null },
];

const DEFAULT_ACTIVE = ['overview', 'sales', 'receivables', 'stock', 'suppliers'];
const MAX_MENU = 5;

const VIEW_MAP = {
  overview:    () => typeof OverviewView !== 'undefined' ? OverviewView : null,
  sales:       () => typeof SalesView !== 'undefined' ? SalesView : null,
  receivables: () => typeof ReceivablesView !== 'undefined' ? ReceivablesView : null,
  stock:       () => typeof StockView !== 'undefined' ? StockView : null,
  suppliers:   () => typeof SuppliersView !== 'undefined' ? SuppliersView : null,
  alerts:      () => typeof AlertsView !== 'undefined' ? AlertsView : null,
  reports:     () => typeof ReportsView !== 'undefined' ? ReportsView : null,
};

const DEFAULTS = /*EDITMODE-BEGIN*/{
  "theme": "light",
  "density": "comfortable",
  "figures": "crore"
}/*EDITMODE-END*/;

const S = window.SPC;

function App() {
  // Active menu items (max 5)
  const [activeMenu, setActiveMenu] = uS(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('spc-menu'));
      if (Array.isArray(saved) && saved.length >= 1 && saved.length <= MAX_MENU) return saved;
    } catch {}
    return DEFAULT_ACTIVE;
  });

  const [route, setRoute] = uS(() => {
    const h = (location.hash || '').replace('#', '');
    return activeMenu.includes(h) ? h : activeMenu[0];
  });
  const [t, setTweak] = useTweaks(DEFAULTS);
  const [query, setQuery] = uS('');
  const [party, setParty] = uS(null);
  const [showCustomize, setShowCustomize] = uS(false);
  const [showSettings, setShowSettings] = uS(false);
  const [tallyIp, setTallyIp] = uS(() => S.META?.tallyUrl?.replace('http://', '').replace(':9000', '') || '127.0.0.1');
  const [railCollapsed, setRailCollapsed] = uS(false);

  // Persist menu choices
  uE(() => {
    try { localStorage.setItem('spc-menu', JSON.stringify(activeMenu)); } catch {}
  }, [activeMenu]);

  const toggleMenuItem = uC((id) => {
    setActiveMenu(prev => {
      if (prev.includes(id)) {
        if (prev.length <= 1) return prev; // must keep at least 1
        const next = prev.filter(x => x !== id);
        // if current route is removed, switch to first available
        if (id === route) setRoute(next[0]);
        return next;
      } else {
        if (prev.length >= MAX_MENU) return prev; // max 5
        return [...prev, id];
      }
    });
  }, [route]);

  uE(() => { window.__openParty = setParty; }, []);

  const saveTallyConfig = async (ip) => {
    if (!ip) return;
    try {
      const res = await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tallyUrl: ip.startsWith('http') ? ip : `http://${ip}:9000` })
      });
      if (res.ok) {
        setShowSettings(false);
        alert('IP Saved! Syncing data from Tally...');
        setTimeout(() => location.reload(), 1200);
      } else {
        alert('Failed to save IP');
      }
    } catch (e) {
      alert('Could not connect to dashboard server to save IP');
    }
  };

  uE(() => {
    window.__goRoute = (r, p) => { setRoute(r); if (p) setTimeout(() => setParty(p), 260); };
  }, []);
  const [syncState, setSyncState] = uS({ status: 'idle', progress: 100, message: 'Ready', lastSync: '' });
  uE(() => {
    const fetchStatus = async () => {
      try {
        const res = await fetch('/api/sync-status');
        if (res.ok) {
          const data = await res.json();
          setSyncState(data);
        }
      } catch (e) {}
    };
    fetchStatus();
    const interval = setInterval(fetchStatus, 2000);
    return () => clearInterval(interval);
  }, []);
  uE(() => { location.hash = route; }, [route]);
  uE(() => {
    document.documentElement.setAttribute('data-theme', t.theme === 'dark' ? 'dark' : 'light');
  }, [t.theme]);
  uE(() => {
    document.body.classList.toggle('density-compact', t.density === 'compact');
    document.body.classList.toggle('density-spacious', t.density === 'spacious');
  }, [t.density]);

  const navItems = ALL_VIEWS.filter(v => activeMenu.includes(v.id));
  const cur = navItems.find(n => n.id === route) || navItems[0];
  const ViewFn = VIEW_MAP[route] ? VIEW_MAP[route]() : null;
  const View = ViewFn || OverviewView;

  return (
    <div className={`app ${railCollapsed ? 'rail-collapsed' : ''}`}>
      <aside className="rail">
        <div className="rail__brand">
          <div className="brand__mark"><img src="spc-logo.svg" alt="SPC" /></div>
          <div className="rail__brandtext">
            <div className="brand__name">Supreme Petro<br/>Chemicals</div>
            <div className="brand__sub">Est. 1997 · Chennai</div>
          </div>
          <button className="rail__collapse" onClick={() => setRailCollapsed(c => !c)} title={railCollapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-label="Toggle sidebar">
            <Icon name={railCollapsed ? 'expand' : 'collapse'} size={17} />
          </button>
        </div>

        <div className="rail__group">
          <div className="rail__heading">Khaata · Books</div>
          {navItems.map(n => (
            <div key={n.id} className={`rail__item ${route === n.id ? 'is-active' : ''}`} onClick={() => setRoute(n.id)} data-screen-label={`${n.label} screen`}>
              <span className="rail__icon"><Icon name={n.icon} /></span>
              <span className="rail__label">{n.label}</span>
              {n.badge && <span className={`rail__badge ${n.alert && route !== n.id ? 'is-alert' : ''}`}>{n.badge}</span>}
            </div>
          ))}
        </div>

        <div className="rail__group" style={{ padding: '8px 0' }}>
          <button className="customize-btn" onClick={() => setShowCustomize(v => !v)}>
            <Icon name="settings" size={14} />
            <span className="rail__label">Customize Menu</span>
          </button>
        </div>

        <div className="rail__foot">
          <div className="owner" style={{ marginTop: 8 }}>
            <div className="owner__avatar">M</div>
            <div className="owner__text">
              <div className="owner__name">{S.COMPANY.owner}</div>
              <div className="owner__role">Managing Director</div>
            </div>
          </div>
        </div>
      </aside>

      <main className="main">
        <div className="topbar">
          <div className="crumbs" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span className="crumbs__city">{S.COMPANY.unit}</span>
            <span className="crumbs__sep">›</span>
            <span className="crumbs__page">{cur.label}</span>
            {syncState.status === 'syncing' && (
              <span className="pill warn" style={{ fontSize: 11, marginLeft: 12, padding: '2px 8px', display: 'inline-flex', alignItems: 'center', gap: 6, animation: 'pulse 1.5s infinite' }}>
                <span className="dot" style={{ background: 'var(--warn)' }}></span>
                {syncState.message} ({syncState.progress}%)
              </span>
            )}
            {syncState.status === 'error' && (
              <span className="pill bad" style={{ fontSize: 11, marginLeft: 12, padding: '2px 8px', display: 'inline-flex', alignItems: 'center', gap: 6 }} title={syncState.message}>
                <span className="dot" style={{ background: 'var(--bad)' }}></span>
                Sync Failed
              </span>
            )}
            {syncState.status === 'idle' && syncState.lastSync && (
              <span className="pill ok" style={{ fontSize: 11, marginLeft: 12, padding: '2px 8px', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <span className="dot" style={{ background: 'var(--ok)' }}></span>
                Synced {syncState.lastSync}
              </span>
            )}
          </div>
          <div className="topbar__tools">
            <div className="search-wrap">
              <Icon name="search" />
              <input className="search" placeholder="Search party, product, CAS no, bill…" value={query} onChange={e => setQuery(e.target.value)} />
            </div>
            <span className="fy-pill"><span className="fy-pill__dot"></span>{S.COMPANY.fy}</span>
            <div className="theme-toggle">
              <button className={t.theme !== 'dark' ? 'on' : ''} onClick={() => setTweak('theme', 'light')} title="Light"><Icon name="sun" /></button>
              <button className={t.theme === 'dark' ? 'on' : ''} onClick={() => setTweak('theme', 'dark')} title="Dark"><Icon name="moon" /></button>
            </div>
            <button className="btn" onClick={() => setShowSettings(true)} title="Configure Tally IP" style={{ padding: '0 10px' }}>
              <Icon name="settings" size={14} />
            </button>
          </div>
        </div>
        <View query={query} />
      </main>

      {/* Menu Customizer Panel */}
      {showCustomize && (
        <div className="menu-customizer">
          <button className="mc-close" onClick={() => setShowCustomize(false)}>✕</button>
          <h3>Customize Menu</h3>
          <div className="mc-sub">Pick up to {MAX_MENU} sections for your sidebar</div>
          {ALL_VIEWS.map(v => {
            const isOn = activeMenu.includes(v.id);
            const isFull = activeMenu.length >= MAX_MENU && !isOn;
            return (
              <div key={v.id} className={`mc-item ${isFull ? 'is-disabled' : ''}`}>
                <label>
                  <input type="checkbox" checked={isOn} onChange={() => toggleMenuItem(v.id)} disabled={isFull} />
                  <Icon name={v.icon} size={15} />
                  {v.label}
                </label>
              </div>
            );
          })}
          <div className="mc-count"><b>{activeMenu.length}</b> / {MAX_MENU} selected</div>
        </div>
      )}

      {/* Tally Settings Panel */}
      {showSettings && (
        <div className="menu-customizer" style={{ right: showCustomize ? 350 : 20, zIndex: 1000 }}>
          <button className="mc-close" onClick={() => setShowSettings(false)}>✕</button>
          <h3>Tally Settings</h3>
          <div className="mc-sub">Configure active Tally server connection IP</div>
          
          <div style={{ margin: '20px 0' }}>
            <label style={{ fontSize: 11, color: 'var(--ink-faint)', textTransform: 'uppercase', fontWeight: 600, display: 'block', marginBottom: 6 }}>Tally PC IP Address</label>
            <input 
              type="text" 
              className="search" 
              style={{ width: '100%', padding: '8px 12px', background: 'var(--panel-2)', border: '1px solid var(--line-soft)', borderRadius: 6, fontSize: 13, color: 'var(--ink-1)' }} 
              value={tallyIp} 
              onChange={e => setTallyIp(e.target.value)} 
              placeholder="e.g. 192.168.0.2"
            />
            <div style={{ fontSize: 10, color: 'var(--ink-faint)', marginTop: 6 }}>Voucher and ledger sync will use port 9000</div>
          </div>
          
          <div style={{ display: 'flex', gap: 10, marginTop: 24 }}>
            <button className="btn is-primary" style={{ flex: 1 }} onClick={() => saveTallyConfig(tallyIp)}>Save & Sync</button>
            <button className="btn" style={{ flex: 1 }} onClick={() => setShowSettings(false)}>Cancel</button>
          </div>
        </div>
      )}

      <TweaksPanel title="Tweaks">
        <TweakSection label="Appearance">
          <TweakRadio label="Theme" value={t.theme} options={['light', 'dark']} onChange={v => setTweak('theme', v)} />
          <TweakRadio label="Density" value={t.density} options={['compact', 'comfortable', 'spacious']} onChange={v => setTweak('density', v)} />
        </TweakSection>
      </TweaksPanel>

      <PartyDrawer name={party} onClose={() => setParty(null)} />
    </div>
  );
}

if (typeof window !== 'undefined' && typeof window.document !== 'undefined') {
  const rootElement = document.getElementById('root');
  if (rootElement && window.ReactDOM) {
    ReactDOM.createRoot(rootElement).render(<App />);
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { App };
}

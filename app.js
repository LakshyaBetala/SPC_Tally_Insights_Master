// SPC Dashboard — Application Logic v3 (Stitch Light Theme)
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const $$ = s => document.querySelectorAll(s);

  // ─── NAVIGATION ───
  const navItems = $$('.sidebar-nav .nav-item');
  const sections = $$('.dashboard-section');
  const headerTitle = $('.header-title');

  const titles = {
    overview: 'Supreme Petro Chemicals · FY 2025-26',
    sales: 'Supreme Petro Chemicals · FY 2025-26',
    orders: 'Supreme Petro Chemicals · FY 2025-26',
    inventory: 'Supreme Petro Chemicals · FY 2025-26',
    procurement: 'Supreme Petro Chemicals · FY 2025-26'
  };

  function switchView(view) {
    navItems.forEach(n => n.classList.toggle('active', n.dataset.view === view));
    sections.forEach(s => s.classList.toggle('active', s.id === 'view-' + view));
    // Re-trigger animations
    const active = $('#view-' + view);
    active.querySelectorAll('.animate-in').forEach(el => {
      el.style.animation = 'none';
      el.offsetHeight;
      el.style.animation = '';
    });
  }

  navItems.forEach(item => {
    item.addEventListener('click', () => switchView(item.dataset.view));
    item.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); switchView(item.dataset.view); }
    });
  });

  // ─── TALLY SYNC ───
  let syncMin = 2;
  const syncEl = $('#sync-status');
  setInterval(() => { syncMin++; syncEl.textContent = 'Synced ' + syncMin + 'm ago'; }, 60000);

  const refreshBtn = $('#btn-refresh');
  refreshBtn.addEventListener('click', () => {
    syncEl.textContent = 'Syncing...';
    const icon = refreshBtn.querySelector('.material-symbols-outlined');
    icon.style.animation = 'spin 0.8s linear infinite';
    setTimeout(() => {
      syncMin = 0;
      syncEl.textContent = 'Synced just now';
      icon.style.animation = '';
      showToast('Data refreshed from Tally Connect');
    }, 1200);
  });

  // Spin animation
  const spinStyle = document.createElement('style');
  spinStyle.textContent = '@keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}';
  document.head.appendChild(spinStyle);

  // ─── EXPORT ───
  $('#btn-export').addEventListener('click', () => showToast('Export to Excel/PDF — available in production'));

  function showToast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 3000);
  }

  // ─── KPI RENDERER ───
  function renderKPIs(id, kpis) {
    const el = document.getElementById(id);
    el.innerHTML = kpis.map((k, i) => {
      const isUp = k.trend > 0;
      const isDown = k.trend < 0;
      const badgeCls = isUp ? 'badge-accent' : isDown ? 'badge-danger' : 'badge-muted';
      const sign = isUp ? '+' : '';
      return `<div class="kpi-card animate-in stagger-${i + 1}">
        <div class="kpi-top">
          <span class="kpi-label">${k.label}</span>
          <span class="badge ${badgeCls}">${sign}${k.trend}%</span>
        </div>
        <div class="kpi-row">
          <div class="kpi-value">${k.value}</div>
          <canvas class="kpi-sparkline" id="sp-${id}-${i}" width="80" height="32"></canvas>
        </div>
        <div class="kpi-insight">"${k.insight}"</div>
      </div>`;
    }).join('');
    kpis.forEach((k, i) => spark(`sp-${id}-${i}`, k.sparkline, k.trend >= 0 ? '#00288e' : '#ba1a1a'));
  }

  function spark(id, data, color) {
    const c = document.getElementById(id);
    if (!c) return;
    const ctx = c.getContext('2d');
    const w = c.width = 80, h = c.height = 32, p = 4;
    const min = Math.min(...data), max = Math.max(...data), range = max - min || 1;
    ctx.clearRect(0, 0, w, h);
    ctx.beginPath();
    data.forEach((v, i) => {
      const x = p + (i / (data.length - 1)) * (w - p * 2);
      const y = h - p - ((v - min) / range) * (h - p * 2);
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    });
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.lineJoin = 'round';
    ctx.stroke();
    // Fill
    const lx = p + (w - p * 2);
    ctx.lineTo(lx, h); ctx.lineTo(p, h); ctx.closePath();
    const r = parseInt(color.slice(1, 3), 16), g = parseInt(color.slice(3, 5), 16), b = parseInt(color.slice(5, 7), 16);
    ctx.fillStyle = `rgba(${r},${g},${b},0.06)`;
    ctx.fill();
  }

  // ─── ALERTS ───
  function renderAlerts() {
    const el = document.getElementById('overview-alerts');
    const countEl = document.getElementById('alert-count');
    const alerts = DATA.overview.alerts;
    countEl.textContent = alerts.length + ' Urgent Notifications';

    el.innerHTML = alerts.map(a => {
      const barColor = a.severity === 'critical' ? 'var(--error)' : a.severity === 'warning' ? 'var(--tertiary)' : 'var(--primary)';
      const btnCls = a.severity === 'critical' ? 'btn-alert-dark' : a.severity === 'warning' ? 'btn-alert-outline' : 'btn-alert-primary';
      const btnText = a.severity === 'critical' ? (a.module === 'Inventory' ? 'Reorder Now' : 'Approve Fund') :
                      a.severity === 'warning' ? (a.module === 'Procurement' ? 'View Report' : 'Notify Client') :
                      (a.module === 'Sales' ? 'Review Profile' : 'Claim Rebate');
      return `<div class="alert-item">
        <div class="alert-bar" style="background:${barColor}"></div>
        <div class="alert-body">
          <h4 class="alert-title">${getAlertTitle(a)}</h4>
          <p class="alert-text">${a.text}</p>
        </div>
        <div class="alert-actions">
          <button class="${btnCls}">${btnText}</button>
          <span class="material-symbols-outlined alert-more">more_vert</span>
        </div>
      </div>`;
    }).join('');
  }

  function getAlertTitle(a) {
    if (a.text.includes('Caustic Soda')) return 'Inventory Shortage: Caustic Soda Lye';
    if (a.text.includes('payables')) return 'Overdue Accounts Payable';
    if (a.text.includes('MEG')) return 'Price Warning: MEG (Monoethylene Glycol)';
    if (a.text.includes('delayed')) return 'Delayed Logistics Order #SPC-9833';
    if (a.text.includes('TVS')) return 'Onboarding: TVS Industrial';
    if (a.text.includes('Dow')) return 'Commercial Rebate: Dow Chemical';
    return a.text.slice(0, 40);
  }

  // ─── STORAGE OVERVIEW ───
  function renderStorage() {
    const el = document.getElementById('storage-overview');
    const items = [
      { name: 'Bulk Storage Alpha', pct: 82, color: 'var(--primary)' },
      { name: 'Flammables Vault 02', pct: 45, color: 'var(--tertiary)' }
    ];
    el.innerHTML = items.map(s => `
      <div class="storage-item">
        <div class="flex justify-between items-center"><span class="label-caps">${s.name}</span><span class="mono-text">${s.pct}% Full</span></div>
        <div class="progress-bar"><div class="progress-fill" style="width:${s.pct}%;background:${s.color}"></div></div>
      </div>
    `).join('');
  }

  // ─── REGIONS ───
  function renderRegions() {
    document.getElementById('sales-regions').innerHTML = DATA.sales.regions.map(r => {
      return `<div class="region-card">
        <div class="region-left">
          <div class="region-dot" style="background:var(--primary)"></div>
          <span class="region-name">${r.name === 'Others' ? 'Other Regions' : r.name + (r.name === 'Chennai' ? ' Cluster' : r.name === 'Coimbatore' ? ' Industrial Belt' : r.name === 'Bangalore' ? ' / Logistics Hub' : ' Distribution')}</span>
        </div>
        <span class="region-value">₹${r.revenue.replace('₹', '')}</span>
      </div>`;
    }).join('');
  }

  // ─── RECEIVABLES ───
  function renderReceivables() {
    document.getElementById('recv-7d').textContent = DATA.sales.receivables.next7Days;
    const total = DATA.sales.receivables.amounts.reduce((a, b) => a + b, 0);
    document.querySelector('#sales-receivables tbody').innerHTML = DATA.sales.receivables.buckets.map((b, i) => {
      const pct = ((DATA.sales.receivables.amounts[i] / total) * 100).toFixed(0);
      const isCritical = i >= 2;
      const barColor = isCritical ? 'var(--error)' : 'var(--primary)';
      return `<tr><td class="label-text">${b.replace('days', 'DAYS').replace('90+', '61-90+ DAYS (CRITICAL)')}</td><td class="text-right mono-text">₹${DATA.sales.receivables.amounts[i].toFixed(1)} Cr</td><td class="text-right mono-text">${DATA.sales.receivables.counts[i]}</td><td><div class="progress-bar" style="width:120px"><div class="progress-fill" style="width:${pct}%;background:${barColor}"></div></div></td></tr>`;
    }).join('');
  }

  // ─── SALES INVOICES ───
  function renderInvoices() {
    const invoices = [
      { id: 'INV-2024-8921', customer: 'Titan Industrial Polymers', product: 'Toluene', value: '₹12,45,000', status: 'paid' },
      { id: 'INV-2024-8924', customer: 'Global Petro Trans', product: 'Caustic Soda Lye', value: '₹66,20,000', status: 'pending' },
      { id: 'INV-2024-8930', customer: 'Reliance Infra South', product: 'MEG', value: '₹1,08,00,000', status: 'paid' }
    ];
    const tbody = document.querySelector('#sales-invoices tbody');
    if (tbody) {
      tbody.innerHTML = invoices.map(inv => {
        const badgeCls = inv.status === 'paid' ? 'badge-accent' : 'badge-warning';
        return `<tr><td class="mono-text">${inv.id}</td><td>${inv.customer}</td><td>${inv.product}</td><td class="text-right mono-text">${inv.value}</td><td><span class="badge ${badgeCls}">${inv.status.charAt(0).toUpperCase() + inv.status.slice(1)}</span></td><td><span class="material-symbols-outlined action-icon">visibility</span></td></tr>`;
      }).join('');
    }
  }

  // ─── ORDERS TABLE ───
  function renderOrders() {
    const statusMap = {
      open: { cls: 'badge-danger', label: 'OPEN' },
      confirmed: { cls: 'badge-warning', label: 'CONFIRMED' },
      dispatched: { cls: 'badge-accent', label: 'DISPATCHED' },
      'in-transit': { cls: 'badge-info', label: 'IN TRANSIT' },
      delivered: { cls: 'badge-muted-fill', label: 'DELIVERED' }
    };
    document.querySelector('#orders-recent tbody').innerHTML = DATA.orders.recentOrders.map(o => {
      const s = statusMap[o.status];
      const qty = parseFloat(o.qty);
      const val = o.value.replace('₹', '₹');
      return `<tr><td class="mono-text">${o.id.replace('SO-', 'SPC-990')}</td><td>${o.customer}</td><td><span class="badge ${s.cls}">${s.label}</span></td><td class="text-right mono-text">${qty.toFixed(2)}</td><td class="text-right mono-text">${val}</td><td><span class="link-text">DETAILS</span></td></tr>`;
    }).join('');
  }

  // ─── INVENTORY MOVEMENT ───
  function renderMovement() {
    document.querySelector('#inv-movement tbody').innerHTML = DATA.inventory.movement.map(m => {
      const statusCls = m.closing <= 10 ? 'badge-danger' : m.closing > m.opening * 1.5 ? 'badge-warning' : 'badge-accent';
      const statusLabel = m.closing <= 10 ? 'CRITICAL' : m.closing > m.opening * 1.5 ? (m.closing > 45 ? 'OVERSTOCK' : 'LOW STOCK') : 'OPTIMAL';
      return `<tr>
        <td><span class="material-symbols-outlined" style="font-size:14px;vertical-align:middle;margin-right:4px;color:var(--text-3)">science</span>${m.item}</td>
        <td class="text-right mono-text">${(m.opening * 100).toLocaleString('en-IN')}</td>
        <td class="text-right mono-text text-accent">+${(m.purchased * 100).toLocaleString('en-IN')}</td>
        <td class="text-right mono-text text-danger">-${(m.sold * 100).toLocaleString('en-IN')}</td>
        <td class="text-right mono-text">${(m.transferred * 100).toLocaleString('en-IN')}</td>
        <td class="text-right mono-text" style="font-weight:700">${(m.closing * 100).toLocaleString('en-IN')}</td>
        <td><span class="badge ${statusCls}">${statusLabel}</span></td>
      </tr>`;
    }).join('');
  }

  // ─── THRESHOLDS ───
  function renderThresholds() {
    document.getElementById('inv-thresholds').innerHTML = DATA.inventory.thresholds.map(t => {
      const pct = Math.min((t.current / t.max) * 100, 100);
      const rpct = (t.reorder / t.max) * 100;
      const color = t.status === 'critical' ? 'var(--error)' : t.status === 'warning' ? 'var(--tertiary-dark)' : 'var(--primary)';
      const label = t.status === 'critical' ? 'CRITICAL (' + Math.round(pct) + '%)' : t.status === 'warning' ? 'WARNING (' + Math.round(pct) + '%)' : 'OVERSTOCK';
      const dotColor = t.status === 'critical' ? 'var(--error)' : t.status === 'warning' ? 'var(--tertiary-dark)' : 'var(--primary)';
      return `<div class="threshold-item">
        <div class="flex items-center gap-8">
          <span class="threshold-dot" style="background:${dotColor}"></span>
          <span class="threshold-name">${t.item}</span>
          <span class="label-caps text-right" style="margin-left:auto;color:${dotColor}">${label}</span>
        </div>
        <div class="threshold-bar"><div class="threshold-fill" style="width:${pct}%;background:${color}"></div><div class="threshold-marker" style="left:${rpct}%"></div></div>
      </div>`;
    }).join('');
  }

  // ─── MSME ───
  function renderMSME() {
    document.querySelector('#proc-msme tbody').innerHTML = DATA.procurement.msmeTracking.map(m => {
      const badge = m.status === 'urgent' ? 'badge-danger' : m.status === 'due-soon' ? 'badge-warning' : 'badge-accent';
      const label = m.status === 'urgent' ? 'URGENT' : m.status === 'due-soon' ? 'SOON' : 'HEALTHY';
      return `<tr><td>${m.vendor}</td><td class="text-right mono-text">${45 - m.dueIn}</td><td class="text-right mono-text">${m.amount}</td><td><span class="badge ${badge}">${label}</span></td></tr>`;
    }).join('');
  }

  // ─── ITC ───
  function renderITC() {
    document.querySelector('#proc-itc tbody').innerHTML = DATA.procurement.itcReversal.map(r => {
      const badge = r.risk === 'high' ? 'badge-danger' : r.risk === 'medium' ? 'badge-warning' : 'badge-muted';
      const gstin = '27A4BF' + Math.random().toString(36).substring(2, 8).toUpperCase();
      return `<tr><td class="mono-text">${gstin}</td><td class="text-right mono-text">${r.amount}</td><td class="risk-bars"><span class="risk-bar ${r.risk === 'high' ? 'active' : ''}"></span><span class="risk-bar ${r.risk !== 'low' ? 'active' : ''}"></span><span class="risk-bar ${r.risk === 'high' ? 'active' : ''}"></span></td><td><span class="material-symbols-outlined action-icon">gavel</span></td></tr>`;
    }).join('');
  }

  // ─── INIT ───
  function init() {
    renderKPIs('overview-kpis', DATA.overview.kpis);
    renderKPIs('sales-kpis', DATA.sales.kpis);
    renderKPIs('orders-kpis', DATA.orders.kpis);
    renderKPIs('inventory-kpis', DATA.inventory.kpis);
    renderKPIs('procurement-kpis', DATA.procurement.kpis);
    renderAlerts();
    renderStorage();
    renderRegions();
    renderReceivables();
    renderInvoices();
    renderOrders();
    renderMovement();
    renderThresholds();
    renderMSME();
    renderITC();
    CHARTS.init();
  }

  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
})();

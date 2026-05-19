// SPC Dashboard — Application Logic v2
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const $$ = s => document.querySelectorAll(s);

  // ─── NAVIGATION ───
  const navItems = $$('.nav-item');
  const sections = $$('.dashboard-section');
  const pageTitle = $('#page-title');
  const titles = { overview:'Overview', sales:'Sales', orders:'Orders', inventory:'Inventory', procurement:'Procurement' };

  function switchView(view) {
    navItems.forEach(n => n.classList.toggle('active', n.dataset.view === view));
    sections.forEach(s => s.classList.toggle('active', s.id === 'view-' + view));
    pageTitle.textContent = titles[view];
    const active = $('#view-' + view);
    active.querySelectorAll('.animate-in').forEach(el => { el.style.animation = 'none'; el.offsetHeight; el.style.animation = ''; });
  }

  navItems.forEach(item => {
    item.addEventListener('click', () => switchView(item.dataset.view));
    item.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); switchView(item.dataset.view); } });
  });

  // ─── PERIOD SELECTOR ───
  $$('.period-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('.period-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      shimmerKPIs();
    });
  });

  function shimmerKPIs() {
    $$('.kpi-card').forEach(c => { c.classList.add('shimmer'); setTimeout(() => c.classList.remove('shimmer'), 600); });
  }

  // ─── TALLY SYNC ───
  let syncMin = 2;
  const syncEl = $('#sync-status');
  setInterval(() => { syncMin++; syncEl.textContent = 'Synced ' + syncMin + 'm ago'; }, 60000);

  const refreshBtn = $('#btn-refresh');
  const spinStyle = document.createElement('style');
  spinStyle.textContent = '@keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}';
  document.head.appendChild(spinStyle);

  refreshBtn.addEventListener('click', () => {
    syncEl.textContent = 'Syncing...';
    refreshBtn.querySelector('svg').style.animation = 'spin 0.8s linear infinite';
    setTimeout(() => {
      syncMin = 0;
      syncEl.textContent = 'Synced just now';
      refreshBtn.querySelector('svg').style.animation = '';
      shimmerKPIs();
      showToast('Data refreshed from Tally Connect');
    }, 1200);
  });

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
      const cls = k.trend > 0 ? 'up' : k.trend < 0 ? 'down' : 'neutral';
      const arrow = k.trend > 0 ? '↑' : k.trend < 0 ? '↓' : '—';
      const sign = k.trend > 0 ? '+' : '';
      return `<div class="kpi-card animate-in stagger-${i+1}">
        <div class="kpi-label">${k.label}</div>
        <div class="kpi-row">
          <div class="kpi-value">${k.value}</div>
          <canvas class="kpi-sparkline" id="sp-${id}-${i}" width="72" height="28"></canvas>
        </div>
        <div class="kpi-footer">
          <span class="kpi-trend ${cls}">${arrow} ${sign}${k.trend}%</span>
        </div>
        <div class="kpi-insight">${k.insight}</div>
      </div>`;
    }).join('');
    kpis.forEach((k, i) => spark(`sp-${id}-${i}`, k.sparkline, k.trend >= 0 ? '#34d399' : '#f87171'));
  }

  function spark(id, data, color) {
    const c = document.getElementById(id);
    if (!c) return;
    const ctx = c.getContext('2d');
    const w = c.width = 72, h = c.height = 28, p = 3;
    const min = Math.min(...data), max = Math.max(...data), range = max - min || 1;
    ctx.clearRect(0, 0, w, h);
    // Line
    ctx.beginPath();
    data.forEach((v, i) => {
      const x = p + (i / (data.length - 1)) * (w - p * 2);
      const y = h - p - ((v - min) / range) * (h - p * 2);
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    });
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.2;
    ctx.lineJoin = 'round';
    ctx.stroke();
    // Fill
    const lx = p + (w - p * 2);
    ctx.lineTo(lx, h); ctx.lineTo(p, h); ctx.closePath();
    const r = parseInt(color.slice(1,3),16), g = parseInt(color.slice(3,5),16), b = parseInt(color.slice(5,7),16);
    ctx.fillStyle = `rgba(${r},${g},${b},0.06)`;
    ctx.fill();
  }

  // ─── ALERTS ───
  function renderAlerts() {
    const el = document.getElementById('overview-alerts');
    el.innerHTML = DATA.overview.alerts.map(a => {
      const icon = a.severity === 'critical' ? '!' : a.severity === 'warning' ? '⚠' : 'i';
      const badgeCls = a.severity === 'critical' ? 'danger' : a.severity === 'warning' ? 'warning' : 'info';
      return `<div class="alert-item alert-${a.severity}">
        <div class="alert-icon">${icon}</div>
        <div class="alert-text">${a.text}</div>
        <span class="badge badge-${badgeCls}">${a.module}</span>
      </div>`;
    }).join('');
  }

  // ─── REGIONS ───
  function renderRegions() {
    document.getElementById('sales-regions').innerHTML = DATA.sales.regions.map(r => {
      const tc = r.trend >= 0 ? 'text-accent' : 'text-danger';
      const s = r.trend >= 0 ? '+' : '';
      return `<div class="region-card">
        <div><div class="region-name">${r.name}</div><div class="region-share">${r.share}% share</div></div>
        <div style="text-align:right"><div class="region-value">${r.revenue}</div><span class="${tc}" style="font-size:11px;font-family:var(--font-mono)">${s}${r.trend}%</span></div>
      </div>`;
    }).join('');
  }

  // ─── RECEIVABLES ───
  function renderReceivables() {
    document.getElementById('recv-7d').textContent = DATA.sales.receivables.next7Days;
    const total = DATA.sales.receivables.amounts.reduce((a,b) => a+b, 0);
    document.querySelector('#sales-receivables tbody').innerHTML = DATA.sales.receivables.buckets.map((b, i) => {
      const pct = ((DATA.sales.receivables.amounts[i] / total) * 100).toFixed(0);
      const color = i < 2 ? 'accent' : i === 2 ? 'warning' : 'danger';
      return `<tr><td>${b}</td><td class="text-right mono">₹${DATA.sales.receivables.amounts[i].toFixed(1)} Cr</td><td class="text-right mono">${DATA.sales.receivables.counts[i]}</td><td><div class="progress-bar" style="width:100px"><div class="progress-fill ${color}" style="width:${pct}%"></div></div></td></tr>`;
    }).join('');
  }

  // ─── ORDERS TABLE ───
  function renderOrders() {
    const map = { open:['info','Open'], confirmed:['warning','Confirmed'], dispatched:['purple','Dispatched'], 'in-transit':['orange','In Transit'], delivered:['accent','Delivered'] };
    document.querySelector('#orders-recent tbody').innerHTML = DATA.orders.recentOrders.map(o => {
      const [badge, label] = map[o.status];
      return `<tr><td class="mono">${o.id}</td><td>${o.customer}</td><td>${o.product}</td><td class="text-right mono">${o.qty}</td><td class="text-right mono">${o.value}</td><td><span class="badge badge-${badge}"><span class="status-dot" style="background:var(--${badge==='accent'?'accent':badge==='purple'?'purple':badge==='orange'?'orange':badge})"></span> ${label}</span></td><td class="text-muted">${o.date}</td></tr>`;
    }).join('');
  }

  // ─── INVENTORY MOVEMENT ───
  function renderMovement() {
    document.querySelector('#inv-movement tbody').innerHTML = DATA.inventory.movement.map(m => `<tr><td>${m.item}</td><td class="text-right mono">${m.opening}</td><td class="text-right mono text-accent">${m.purchased}</td><td class="text-right mono text-danger">${m.sold}</td><td class="text-right mono text-muted">${m.transferred}</td><td class="text-right mono" style="font-weight:600">${m.closing}</td><td class="text-muted">${m.unit}</td></tr>`).join('');
  }

  // ─── THRESHOLDS ───
  function renderThresholds() {
    document.getElementById('inv-thresholds').innerHTML = DATA.inventory.thresholds.map(t => {
      const pct = Math.min((t.current / t.max) * 100, 100);
      const rpct = (t.reorder / t.max) * 100;
      const color = t.status === 'critical' ? 'red' : t.status === 'warning' ? 'amber' : 'blue';
      const badge = t.status === 'critical' ? 'danger' : t.status === 'warning' ? 'warning' : 'info';
      return `<div style="padding:6px 0"><div class="flex items-center justify-between" style="margin-bottom:4px"><span style="font-size:12px;font-weight:500">${t.item}</span><span class="badge badge-${badge}">${t.status==='overstock'?'Overstock':t.current+' / '+t.max+' MT'}</span></div><div class="threshold-bar"><div class="threshold-fill" style="width:${pct}%;background:var(--${color});border-radius:3px"></div><div class="threshold-marker" style="left:${rpct}%"></div></div></div>`;
    }).join('');
  }

  // ─── MSME ───
  function renderMSME() {
    document.getElementById('proc-msme').innerHTML = DATA.procurement.msmeTracking.map(m => {
      const badge = m.status === 'urgent' ? 'danger' : m.status === 'due-soon' ? 'warning' : 'accent';
      const label = m.status === 'urgent' ? 'Urgent' : m.status === 'due-soon' ? 'Due Soon' : 'On Track';
      return `<div class="region-card"><div><div class="region-name">${m.vendor}</div><div style="font-size:10px;color:var(--text-3)">Due in ${m.dueIn} days</div></div><div style="text-align:right"><div class="region-value">${m.amount}</div><span class="badge badge-${badge}">${label}</span></div></div>`;
    }).join('');
  }

  // ─── ITC ───
  function renderITC() {
    document.querySelector('#proc-itc tbody').innerHTML = DATA.procurement.itcReversal.map(r => {
      const badge = r.risk === 'high' ? 'danger' : r.risk === 'medium' ? 'warning' : 'muted';
      return `<tr><td class="mono">${r.invoice}</td><td>${r.vendor}</td><td class="text-right mono">${r.amount}</td><td><span class="badge badge-${badge}">${r.risk}</span></td></tr>`;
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
    renderRegions();
    renderReceivables();
    renderOrders();
    renderMovement();
    renderThresholds();
    renderMSME();
    renderITC();
    CHARTS.init();
  }

  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
})();

// SPC Dashboard — Chart Configurations v3 (Stitch Light Theme)
const CHARTS = (() => {
  const instances = {};
  const C = {
    primary: '#00288e',
    primaryLight: '#1e40af',
    primaryFaded: 'rgba(0,40,142,0.12)',
    secondary: '#575e70',
    tertiary: '#ffa583',
    tertiaryDark: '#872d00',
    error: '#ba1a1a',
    errorFaded: 'rgba(186,26,26,0.12)',
    outline: '#c4c5d5',
    outlineFaint: 'rgba(196,197,213,0.3)',
    surface: '#eeedf7',
    text: '#1a1b22',
    textMuted: '#444653',
    white: '#ffffff'
  };

  const baseFont = { family: "'Public Sans', sans-serif" };
  const monoFont = { family: "'JetBrains Mono', monospace" };

  const base = {
    responsive: true, maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: C.text, titleColor: C.white, bodyColor: 'rgba(255,255,255,0.8)',
        borderColor: 'rgba(255,255,255,0.1)', borderWidth: 1, padding: 10, cornerRadius: 4,
        titleFont: { ...baseFont, size: 12, weight: '600' },
        bodyFont: { ...monoFont, size: 12 },
        displayColors: false
      }
    },
    scales: {
      x: { grid: { color: C.outlineFaint, drawBorder: false }, ticks: { color: C.textMuted, font: { ...baseFont, size: 11, weight: '700' }, textTransform: 'uppercase' }, border: { display: false } },
      y: { grid: { color: C.outlineFaint, drawBorder: false }, ticks: { color: C.textMuted, font: { ...monoFont, size: 11 } }, border: { display: false } }
    }
  };

  const donutBase = {
    responsive: true, maintainAspectRatio: false, cutout: '72%',
    plugins: {
      legend: {
        display: true, position: 'bottom',
        labels: { color: C.textMuted, font: { ...baseFont, size: 12 }, padding: 14, usePointStyle: true, pointStyle: 'rectRounded', boxWidth: 10 }
      },
      tooltip: {
        backgroundColor: C.text, titleColor: C.white, bodyColor: 'rgba(255,255,255,0.8)',
        borderColor: 'rgba(255,255,255,0.1)', borderWidth: 1, padding: 10, cornerRadius: 4,
        bodyFont: { ...monoFont, size: 12 }, displayColors: false
      }
    }
  };

  function init() {
    const d = DATA;

    // Overview — Revenue bar chart (matching Stitch)
    instances.overviewRevenue = new Chart(document.getElementById('chart-overview-revenue'), {
      type: 'bar',
      data: {
        labels: d.months,
        datasets: [{
          data: d.overview.revenueTrend.data,
          backgroundColor: C.primary,
          borderRadius: 2,
          barPercentage: 0.55,
          categoryPercentage: 0.8
        }]
      },
      options: {
        ...base,
        plugins: { ...base.plugins, tooltip: { ...base.plugins.tooltip, callbacks: { label: ctx => '₹' + ctx.parsed.y.toFixed(1) + ' Cr' } } },
        scales: {
          ...base.scales,
          y: { ...base.scales.y, ticks: { ...base.scales.y.ticks, callback: v => '₹' + v + 'Cr' } }
        }
      }
    });

    // Overview — Pipeline donut
    instances.overviewPipeline = new Chart(document.getElementById('chart-overview-pipeline'), {
      type: 'doughnut',
      data: {
        labels: d.overview.orderPipeline.labels,
        datasets: [{
          data: d.overview.orderPipeline.data,
          backgroundColor: [C.primary, C.tertiary, C.outline, C.surface],
          borderWidth: 0, borderRadius: 2, spacing: 2
        }]
      },
      options: donutBase
    });

    // Sales — Actual vs Target line chart
    instances.salesRevenue = new Chart(document.getElementById('chart-sales-revenue'), {
      type: 'line',
      data: {
        labels: d.months,
        datasets: [
          { label: 'Actual', data: d.sales.revenueTrend.actual, borderColor: C.primary, backgroundColor: C.primaryFaded, borderWidth: 2, pointRadius: 0, pointHoverRadius: 4, tension: 0.4, fill: true },
          { label: 'Target', data: d.sales.revenueTrend.target, borderColor: C.outline, borderWidth: 1.5, borderDash: [5, 4], pointRadius: 0, tension: 0.4, fill: false }
        ]
      },
      options: { ...base, plugins: { ...base.plugins, tooltip: { ...base.plugins.tooltip, callbacks: { label: ctx => ctx.dataset.label + ': ₹' + ctx.parsed.y.toFixed(1) + ' Cr' } } } }
    });

    // Sales — Top Products horizontal bar
    instances.salesProducts = new Chart(document.getElementById('chart-sales-products'), {
      type: 'bar',
      data: {
        labels: d.sales.topProducts.labels,
        datasets: [{
          data: d.sales.topProducts.data,
          backgroundColor: C.primaryFaded, borderColor: C.primary, borderWidth: 1,
          borderRadius: 2, barPercentage: 0.6
        }]
      },
      options: {
        ...base, indexAxis: 'y',
        plugins: { ...base.plugins, tooltip: { ...base.plugins.tooltip, callbacks: { label: ctx => '₹' + ctx.parsed.x.toFixed(1) + ' Cr' } } },
        scales: { ...base.scales, x: { ...base.scales.x, ticks: { ...base.scales.x.ticks, callback: v => '₹' + v + 'Cr' } } }
      }
    });

    // Orders — Status donut
    instances.ordersStatus = new Chart(document.getElementById('chart-orders-status'), {
      type: 'doughnut',
      data: {
        labels: d.orders.statusOverview.labels,
        datasets: [{
          data: d.orders.statusOverview.data,
          backgroundColor: [C.primary, C.tertiary, C.primaryLight, C.outline, C.surface],
          borderWidth: 0, borderRadius: 2, spacing: 2
        }]
      },
      options: donutBase
    });

    // Orders — On-time stacked bar
    instances.ordersDelivery = new Chart(document.getElementById('chart-orders-delivery'), {
      type: 'bar',
      data: {
        labels: d.months.slice(6),
        datasets: [
          { label: 'On-Time', data: d.orders.onTimeVsDelayed.onTime.slice(6), backgroundColor: C.primary, borderRadius: 2, barPercentage: 0.5 },
          { label: 'Delayed', data: d.orders.onTimeVsDelayed.delayed.slice(6), backgroundColor: C.error, borderRadius: 2, barPercentage: 0.5 }
        ]
      },
      options: {
        ...base,
        plugins: { ...base.plugins, legend: { display: true, position: 'top', align: 'end', labels: { color: C.textMuted, font: { ...baseFont, size: 11, weight: '700' }, padding: 14, usePointStyle: true, pointStyle: 'rectRounded', boxWidth: 8 } } },
        scales: { ...base.scales, x: { ...base.scales.x, stacked: true }, y: { ...base.scales.y, stacked: true, max: 100, ticks: { ...base.scales.y.ticks, callback: v => v + '%' } } }
      }
    });

    // Inventory — Category horizontal bar
    instances.invCategory = new Chart(document.getElementById('chart-inv-category'), {
      type: 'bar',
      data: {
        labels: d.inventory.categoryWise.labels,
        datasets: [{
          data: d.inventory.categoryWise.data.map(v => v * 100), // Convert Cr to Lakhs
          backgroundColor: C.primary,
          borderRadius: 2, barPercentage: 0.55
        }]
      },
      options: {
        ...base, indexAxis: 'y',
        plugins: { ...base.plugins, tooltip: { ...base.plugins.tooltip, callbacks: { label: ctx => '₹' + ctx.parsed.x.toLocaleString('en-IN') } } },
        scales: { ...base.scales, x: { ...base.scales.x, ticks: { ...base.scales.x.ticks, callback: v => '₹' + v } } }
      }
    });

    // Procurement — Spend area
    instances.procTrend = new Chart(document.getElementById('chart-proc-trend'), {
      type: 'bar',
      data: {
        labels: d.months.slice(0, 8),
        datasets: [{
          data: d.procurement.purchaseTrend.data.slice(0, 8),
          backgroundColor: function(ctx) {
            const gradient = ctx.chart.ctx.createLinearGradient(0, 0, 0, ctx.chart.height);
            gradient.addColorStop(0, 'rgba(0,40,142,0.6)');
            gradient.addColorStop(1, 'rgba(0,40,142,0.15)');
            return gradient;
          },
          borderRadius: 2, barPercentage: 0.5
        }]
      },
      options: { ...base, plugins: { ...base.plugins, tooltip: { ...base.plugins.tooltip, callbacks: { label: ctx => '₹' + ctx.parsed.y.toFixed(1) + ' Cr' } } } }
    });

    // Procurement — Supplier donut
    instances.procSupplier = new Chart(document.getElementById('chart-proc-supplier'), {
      type: 'doughnut',
      data: {
        labels: d.procurement.supplierSpend.labels,
        datasets: [{
          data: d.procurement.supplierSpend.data,
          backgroundColor: [C.primary, C.primaryLight, C.tertiary, C.outline, C.surface],
          borderWidth: 0, borderRadius: 2, spacing: 2
        }]
      },
      options: { ...donutBase, plugins: { ...donutBase.plugins, tooltip: { ...donutBase.plugins.tooltip, callbacks: { label: ctx => ctx.label + ': ₹' + ctx.parsed.toFixed(1) + ' Cr' } } } }
    });
  }

  return { init, instances };
})();

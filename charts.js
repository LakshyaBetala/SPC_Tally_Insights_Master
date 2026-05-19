// SPC Dashboard — Chart Configurations v2
const CHARTS = (() => {
  const instances = {};
  const C = { accent:'#34d399', blue:'#60a5fa', amber:'#fbbf24', purple:'#c084fc', orange:'#fb923c', red:'#f87171', grid:'rgba(255,255,255,0.03)', tick:'#63636e' };

  const base = {
    responsive: true, maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: { backgroundColor:'#222225', titleColor:'#f4f4f5', bodyColor:'#a1a1aa', borderColor:'rgba(255,255,255,0.08)', borderWidth:1, padding:8, cornerRadius:4, titleFont:{family:"'IBM Plex Sans'",size:11,weight:'600'}, bodyFont:{family:"'IBM Plex Mono'",size:11}, displayColors:false }
    },
    scales: {
      x: { grid:{color:C.grid,drawBorder:false}, ticks:{color:C.tick,font:{family:"'IBM Plex Sans'",size:10}}, border:{display:false} },
      y: { grid:{color:C.grid,drawBorder:false}, ticks:{color:C.tick,font:{family:"'IBM Plex Mono'",size:10}}, border:{display:false} }
    }
  };

  const donutBase = { responsive:true, maintainAspectRatio:false, cutout:'74%', plugins:{ legend:{display:true,position:'bottom',labels:{color:'#a1a1aa',font:{family:"'IBM Plex Sans'",size:10},padding:10,usePointStyle:true,pointStyle:'circle',boxWidth:6}}, tooltip:{backgroundColor:'#222225',titleColor:'#f4f4f5',bodyColor:'#a1a1aa',borderColor:'rgba(255,255,255,0.08)',borderWidth:1,padding:8,cornerRadius:4,bodyFont:{family:"'IBM Plex Mono'",size:11},displayColors:false} } };

  function init() {
    const d = DATA;

    // Overview — Revenue area
    instances.overviewRevenue = new Chart(document.getElementById('chart-overview-revenue'), {
      type:'line', data:{ labels:d.months, datasets:[{ data:d.overview.revenueTrend.data, borderColor:C.accent, backgroundColor:'rgba(52,211,153,0.06)', borderWidth:1.5, pointRadius:0, pointHoverRadius:3, pointHoverBackgroundColor:C.accent, tension:0.4, fill:true }] },
      options:{ ...base, plugins:{...base.plugins, tooltip:{...base.plugins.tooltip, callbacks:{label:ctx=>'₹'+ctx.parsed.y.toFixed(1)+' Cr'}}} }
    });

    // Overview — Pipeline donut
    instances.overviewPipeline = new Chart(document.getElementById('chart-overview-pipeline'), {
      type:'doughnut', data:{ labels:d.overview.orderPipeline.labels, datasets:[{data:d.overview.orderPipeline.data,backgroundColor:d.overview.orderPipeline.colors,borderWidth:0,borderRadius:2,spacing:1}] },
      options: donutBase
    });

    // Sales — Actual vs Target
    instances.salesRevenue = new Chart(document.getElementById('chart-sales-revenue'), {
      type:'line', data:{ labels:d.months, datasets:[
        { label:'Actual', data:d.sales.revenueTrend.actual, borderColor:C.accent, backgroundColor:'rgba(52,211,153,0.05)', borderWidth:1.5, pointRadius:0, pointHoverRadius:3, tension:0.4, fill:true },
        { label:'Target', data:d.sales.revenueTrend.target, borderColor:C.tick, borderWidth:1, borderDash:[4,3], pointRadius:0, tension:0.4, fill:false }
      ]},
      options:{ ...base, plugins:{...base.plugins, legend:{display:true,position:'top',align:'end',labels:{color:'#a1a1aa',font:{family:"'IBM Plex Sans'",size:10},padding:14,usePointStyle:true,pointStyle:'line',boxWidth:16}}, tooltip:{...base.plugins.tooltip,callbacks:{label:ctx=>ctx.dataset.label+': ₹'+ctx.parsed.y.toFixed(1)+' Cr'}}} }
    });

    // Sales — Top Products horizontal bar
    instances.salesProducts = new Chart(document.getElementById('chart-sales-products'), {
      type:'bar', data:{ labels:d.sales.topProducts.labels, datasets:[{data:d.sales.topProducts.data, backgroundColor:C.accent+'2a', borderColor:C.accent+'80', borderWidth:1, borderRadius:2, barPercentage:0.65}] },
      options:{ ...base, indexAxis:'y', plugins:{...base.plugins, tooltip:{...base.plugins.tooltip,callbacks:{label:ctx=>'₹'+ctx.parsed.x.toFixed(1)+' Cr'}}}, scales:{...base.scales, x:{...base.scales.x, ticks:{...base.scales.x.ticks,callback:v=>'₹'+v+'Cr'}}} }
    });

    // Orders — Status donut
    instances.ordersStatus = new Chart(document.getElementById('chart-orders-status'), {
      type:'doughnut', data:{ labels:d.orders.statusOverview.labels, datasets:[{data:d.orders.statusOverview.data,backgroundColor:d.orders.statusOverview.colors,borderWidth:0,borderRadius:2,spacing:1}] },
      options: donutBase
    });

    // Orders — On-time stacked bar
    instances.ordersDelivery = new Chart(document.getElementById('chart-orders-delivery'), {
      type:'bar', data:{ labels:d.months, datasets:[
        { label:'On-Time', data:d.orders.onTimeVsDelayed.onTime, backgroundColor:C.accent+'55', borderRadius:2, barPercentage:0.55 },
        { label:'Delayed', data:d.orders.onTimeVsDelayed.delayed, backgroundColor:C.red+'55', borderRadius:2, barPercentage:0.55 }
      ]},
      options:{ ...base, plugins:{...base.plugins, legend:{display:true,position:'top',align:'end',labels:{color:'#a1a1aa',font:{family:"'IBM Plex Sans'",size:10},padding:14,usePointStyle:true,pointStyle:'rectRounded',boxWidth:8}}}, scales:{...base.scales, x:{...base.scales.x,stacked:true}, y:{...base.scales.y,stacked:true,max:100,ticks:{...base.scales.y.ticks,callback:v=>v+'%'}}} }
    });

    // Inventory — Category bar
    instances.invCategory = new Chart(document.getElementById('chart-inv-category'), {
      type:'bar', data:{ labels:d.inventory.categoryWise.labels, datasets:[{data:d.inventory.categoryWise.data, backgroundColor:[C.accent+'44',C.blue+'44',C.amber+'44',C.purple+'44',C.orange+'44',C.red+'44'], borderColor:[C.accent,C.blue,C.amber,C.purple,C.orange,C.red], borderWidth:1, borderRadius:2, barPercentage:0.6}] },
      options:{ ...base, indexAxis:'y', plugins:{...base.plugins, tooltip:{...base.plugins.tooltip,callbacks:{label:ctx=>'₹'+ctx.parsed.x.toFixed(1)+' Cr'}}}, scales:{...base.scales, x:{...base.scales.x,ticks:{...base.scales.x.ticks,callback:v=>'₹'+v+'Cr'}}} }
    });

    // Procurement — Spend area
    instances.procTrend = new Chart(document.getElementById('chart-proc-trend'), {
      type:'line', data:{ labels:d.months, datasets:[{ data:d.procurement.purchaseTrend.data, borderColor:C.blue, backgroundColor:'rgba(96,165,250,0.05)', borderWidth:1.5, pointRadius:0, pointHoverRadius:3, pointHoverBackgroundColor:C.blue, tension:0.4, fill:true }] },
      options:{ ...base, plugins:{...base.plugins, tooltip:{...base.plugins.tooltip,callbacks:{label:ctx=>'₹'+ctx.parsed.y.toFixed(1)+' Cr'}}} }
    });

    // Procurement — Supplier donut
    instances.procSupplier = new Chart(document.getElementById('chart-proc-supplier'), {
      type:'doughnut', data:{ labels:d.procurement.supplierSpend.labels, datasets:[{data:d.procurement.supplierSpend.data,backgroundColor:d.procurement.supplierSpend.colors,borderWidth:0,borderRadius:2,spacing:1}] },
      options:{ ...donutBase, plugins:{...donutBase.plugins, tooltip:{...donutBase.plugins.tooltip,callbacks:{label:ctx=>ctx.label+': ₹'+ctx.parsed.toFixed(1)+' Cr'}}} }
    });
  }

  return { init, instances };
})();

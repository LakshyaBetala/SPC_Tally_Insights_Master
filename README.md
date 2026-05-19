# SPC Tally Insights Master

## Supreme Petro Chemicals — Business Intelligence Dashboard

Real-time financial intelligence dashboard integrated with **Tally Connect** for actionable business insights across Sales, Orders, Inventory, and Procurement.

### Features

- **5 Integrated Dashboards**: Overview, Sales, Orders, Inventory, Procurement
- **Tally Connect Integration**: Simulated real-time data sync from Tally Prime
- **Real Company Data**: 250+ products, 33 suppliers, 18 industries
- **INR Formatting**: Indian numbering system (Cr, L, K)
- **Institutional Design**: Dark-theme, Satoshi + IBM Plex Sans typography
- **Responsive**: 4-col → 2-col → 1-col grid system
- **Zero Dependencies**: Pure HTML/CSS/JS (Chart.js CDN only)

### Quick Start

```bash
# Serve locally
python -m http.server 8888
# Open http://localhost:8888
```

### Architecture

```
Tally Prime → Tally Connect (HTTP/XML, Port 9000) → Dashboard
```

In production, a Node.js middleware layer translates Tally's XML responses into the JSON format consumed by `data.js`. The current prototype uses static mock data modeled on real SPC operations.

### File Structure

| File | Purpose |
|------|---------|
| `index.html` | SPA shell with sidebar nav, header, 5 sections |
| `styles.css` | Design system — 30+ CSS variables, components |
| `data.js` | Mock data — real SPC products, suppliers, industries |
| `charts.js` | Chart.js configurations — line, bar, donut |
| `app.js` | Navigation, KPI rendering, sparklines, sync simulation |

### Company

**Supreme Petro Chemicals** — Since 1997, Chennai  
250+ industrial chemicals · 33 verified suppliers · 18 industries  
ISO 9001:2015 · FSSAI Licensed · Drug License Holder

---

© 2026 Supreme Petro Chemicals. All rights reserved.

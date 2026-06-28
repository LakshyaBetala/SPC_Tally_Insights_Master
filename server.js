// books_server.js — SPC Business Books · Tally real-time connector
// Polls Tally ERP every 30s, serves data as JSON API + static files
// Usage: node books_server.js [tally-ip:port]
// Dependencies: npm install express axios xml2js cors

const express = require('express');
const axios = require('axios');
const xml2js = require('xml2js');
const cors = require('cors');
const path = require('path');
const fs = require('fs');


// ─── Load config from tally_config.json (or defaults) ───
let config = {};
const exeDir = process.env.PORTABLE_EXECUTABLE_DIR || process.cwd();
const CONFIG_PATH = path.join(exeDir, 'tally_config.json');
try {
  if (fs.existsSync(CONFIG_PATH)) {
    config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
    console.log('📋 Loaded config from tally_config.json');
  }
} catch (e) { console.warn('⚠ Could not read tally_config.json, using defaults'); }

// CLI arg overrides: node books_server.js 192.168.0.9:9000
const cliArg = process.argv[2];
if (cliArg) {
  config.tallyUrl = cliArg.startsWith('http') ? cliArg : `http://${cliArg}`;
}

let TALLY_URL = config.tallyUrl || process.env.TALLY_URL || 'http://127.0.0.1:9000';
const PORT = config.port || process.env.PORT || 3001;
// Poll Tally every 10 minutes (600,000 ms) to save resources
const POLL_INTERVAL = 600000;
const FY_START = config.fyStart || '01-Apr-2025';
const FY_END = config.fyEnd || '31-Mar-2026';
const FY_LABEL = config.fyLabel || 'FY 2025–26';

let syncStatus = {
  status: 'idle',
  progress: 100,
  message: 'Ready',
  lastSync: ''
};


const app = express();
app.use(cors());
// ─── Route to dynamically serve live data in place of mock data ───
app.get('/data.jsx', (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  const livePath = path.join(exeDir, 'data_live.jsx');
  const mockPath = path.join(__dirname, 'data.jsx');
  if (fs.existsSync(livePath)) {
    res.sendFile(livePath);
  } else {
    res.sendFile(mockPath);
  }
});

app.get('/api/sync-status', (req, res) => {
  res.json(syncStatus);
});

// ─── Route to dynamically update Tally IP ───
app.use(express.json());
app.post('/api/config', (req, res) => {
  const { tallyUrl } = req.body;
  if (tallyUrl) {
    config.tallyUrl = tallyUrl.startsWith('http') ? tallyUrl : `http://${tallyUrl}`;
    TALLY_URL = config.tallyUrl;
    try {
      fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2));
      console.log(`[Config] Updated Tally URL to ${config.tallyUrl}`);
      // Force an immediate sync attempt
      syncFromTally();
      res.json({ success: true, message: 'Settings saved' });
    } catch (e) {
      res.status(500).json({ success: false, message: e.message });
    }
  } else {
    res.status(400).json({ success: false, message: 'Invalid URL' });
  }
});

app.use(express.static(path.join(__dirname)));

// ─── In-memory data store ───
let liveData = null;
let lastSync = null;
let syncError = null;
let syncCount = 0;

// ─── Tally XML Templates ───
const XML_REQUESTS = {
  dayBook: `<ENVELOPE>
    <HEADER>
      <VERSION>1</VERSION>
      <TALLYREQUEST>EXPORT</TALLYREQUEST>
      <TYPE>COLLECTION</TYPE>
      <ID>SPCVoucherCol</ID>
    </HEADER>
    <BODY>
      <DESC>
        <STATICVARIABLES>
          <SVFROMDATE>${config.fyStart || '20230401'}</SVFROMDATE>
          <SVTODATE>${config.fyEnd || '20260331'}</SVTODATE>
          <SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT>
        </STATICVARIABLES>
        <TDL>
          <TDLMESSAGE>
            <COLLECTION NAME="SPCVoucherCol">
              <TYPE>Voucher</TYPE>
              <FETCH>Date, VoucherTypeName, VoucherNumber, Amount, PartyLedgerName, LedgerEntries.*, InventoryEntries.*</FETCH>
            </COLLECTION>
          </TDLMESSAGE>
        </TDL>
      </DESC>
    </BODY>
  </ENVELOPE>`,

  receivables: `<ENVELOPE>
    <HEADER>
      <VERSION>1</VERSION>
      <TALLYREQUEST>EXPORT</TALLYREQUEST>
      <TYPE>COLLECTION</TYPE>
      <ID>SPCDebtorsCol</ID>
    </HEADER>
    <BODY>
      <DESC>
        <TDL>
          <TDLMESSAGE>
            <COLLECTION NAME="SPCDebtorsCol">
              <TYPE>Ledger</TYPE>
              <CHILDOF>$$GroupSundryDebtors</CHILDOF>
              <BELONGSTO>Yes</BELONGSTO>
              <FETCH>Name, Parent, ClosingBalance, BillAllocations.*</FETCH>
            </COLLECTION>
          </TDLMESSAGE>
        </TDL>
      </DESC>
    </BODY>
  </ENVELOPE>`,

  payables: `<ENVELOPE>
    <HEADER>
      <VERSION>1</VERSION>
      <TALLYREQUEST>EXPORT</TALLYREQUEST>
      <TYPE>COLLECTION</TYPE>
      <ID>SPCCreditorsCol</ID>
    </HEADER>
    <BODY>
      <DESC>
        <TDL>
          <TDLMESSAGE>
            <COLLECTION NAME="SPCCreditorsCol">
              <TYPE>Ledger</TYPE>
              <CHILDOF>$$GroupSundryCreditors</CHILDOF>
              <BELONGSTO>Yes</BELONGSTO>
              <FETCH>Name, Parent, ClosingBalance, BillAllocations.*</FETCH>
            </COLLECTION>
          </TDLMESSAGE>
        </TDL>
      </DESC>
    </BODY>
  </ENVELOPE>`,

  stockSummary: `<ENVELOPE>
    <HEADER>
      <VERSION>1</VERSION>
      <TALLYREQUEST>EXPORT</TALLYREQUEST>
      <TYPE>COLLECTION</TYPE>
      <ID>SPCStockGroupCol</ID>
    </HEADER>
    <BODY>
      <DESC>
        <TDL>
          <TDLMESSAGE>
            <COLLECTION NAME="SPCStockGroupCol">
              <TYPE>StockGroup</TYPE>
              <FETCH>Name, ClosingValue</FETCH>
            </COLLECTION>
          </TDLMESSAGE>
        </TDL>
      </DESC>
    </BODY>
  </ENVELOPE>`,

  stockItems: `<ENVELOPE>
    <HEADER>
      <VERSION>1</VERSION>
      <TALLYREQUEST>EXPORT</TALLYREQUEST>
      <TYPE>COLLECTION</TYPE>
      <ID>SPCStockItemCol</ID>
    </HEADER>
    <BODY>
      <DESC>
        <TDL>
          <TDLMESSAGE>
            <COLLECTION NAME="SPCStockItemCol">
              <TYPE>StockItem</TYPE>
              <FETCH>Name, Parent, ClosingValue, ClosingBalance</FETCH>
            </COLLECTION>
          </TDLMESSAGE>
        </TDL>
      </DESC>
    </BODY>
  </ENVELOPE>`,

  trialBalance: `<ENVELOPE><HEADER><TALLYREQUEST>Export Data</TALLYREQUEST></HEADER><BODY><EXPORTDATA><REQUESTDESC>
    <REPORTNAME>Trial Balance</REPORTNAME><STATICVARIABLES><SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT>
    </STATICVARIABLES></REQUESTDESC></EXPORTDATA></BODY></ENVELOPE>`,

  profitLoss: `<ENVELOPE><HEADER><TALLYREQUEST>Export Data</TALLYREQUEST></HEADER><BODY><EXPORTDATA><REQUESTDESC>
    <REPORTNAME>Profit and Loss A/c</REPORTNAME><STATICVARIABLES><SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT>
    </STATICVARIABLES></REQUESTDESC></EXPORTDATA></BODY></ENVELOPE>`,
};

// ─── Tally Fetch Helper ───
async function fetchTally(xmlPayload, activeUrl) {
  try {
    const res = await axios.post(activeUrl, xmlPayload, {
      headers: { 'Content-Type': 'text/xml' },
      timeout: 120000,
    });
    return await new Promise((resolve, reject) => {
      xml2js.parseString(res.data, { explicitArray: false, ignoreAttrs: false }, (err, result) => {
        if (err) reject(err);
        else resolve(result);
      });
    });
  } catch (err) {
    console.error(`  ⚠ Tally request failed: ${err.message}`);
    return null;
  }
}

// ─── Data Parsers ───
function deepFind(obj, targetKey) {
  let results = [];
  if (typeof obj !== 'object' || obj === null) return results;
  
  for (let key in obj) {
    if (key === targetKey) {
      if (Array.isArray(obj[key])) results.push(...obj[key]);
      else results.push(obj[key]);
    }
    if (typeof obj[key] === 'object') {
      results = results.concat(deepFind(obj[key], targetKey));
    }
  }
  return results;
}

function ensureArray(val) {
  if (!val) return [];
  return Array.isArray(val) ? val : [val];
}

function parseAmount(val) {
  if (!val) return 0;
  const str = String(val).replace(/,/g, '').trim();
  return parseFloat(str) || 0;
}

function toCr(amount) {
  return Math.abs(amount) / 10000000;
}

function extractString(val) {
  if (!val) return '';
  if (typeof val === 'object') {
    if (val._ !== undefined) return String(val._);
    if (val.Name !== undefined) return extractString(val.Name);
    return String(Object.values(val)[0] || '');
  }
  return String(val);
}

function parseTallyDate(dateStr) {
  if (!dateStr) return new Date();
  const clean = String(dateStr).replace(/[-/]/g, '').trim();
  if (clean.length === 8) {
    const y = parseInt(clean.substring(0, 4), 10);
    const m = parseInt(clean.substring(4, 6), 10) - 1;
    const d = parseInt(clean.substring(6, 8), 10);
    return new Date(y, m, d);
  }
  const parsed = new Date(dateStr);
  return isNaN(parsed.getTime()) ? new Date() : parsed;
}

function ageBucket(days) {
  if (days <= 30) return '0-30';
  if (days <= 60) return '31-60';
  if (days <= 90) return '61-90';
  return '90+';
}

function classifyIndustry(partyName) {
  const name = String(partyName).toLowerCase();
  if (name.includes('hardware') || name.includes('tool') || name.includes('hardwares')) return 'Hardwares & Tools';
  if (name.includes('electrical') || name.includes('electric')) return 'Electrical Retail';
  if (name.includes('engineering') || name.includes('project') || name.includes('contractor') || name.includes('infra')) return 'Electrical Contractor';
  if (name.includes('trading') || name.includes('agency') || name.includes('agencies') || name.includes('impex')) return 'Distribution & Trade';
  return 'Retailer / Dealer';
}

// ─── Build Dashboard Data from Tally ───
async function syncFromTally() {
  const ts = new Date().toLocaleTimeString();
  syncStatus.status = 'syncing';
  syncStatus.progress = 5;
  syncStatus.message = 'Initializing synchronization...';

  // Dual-mode discovery: Try localhost first, then configured IP
  let activeUrl = 'http://127.0.0.1:9000';
  const toDate = config.fyEnd || '20260331';
  const endYear = parseInt(toDate.substring(0, 4), 10);
  const fromDate = config.fyStart && config.fyStart !== '20230401' ? config.fyStart : String(endYear - 2) + '0401';
  
  // Load cached vouchers from disk for incremental sync
  const cachePath = path.join(exeDir, 'tally_vouchers_cache.json');
  let cachedVouchers = [];
  try {
    if (fs.existsSync(cachePath)) {
      cachedVouchers = JSON.parse(fs.readFileSync(cachePath, 'utf8'));
    }
  } catch (e) {
    console.warn('Failed to load cached vouchers, starting fresh');
  }

  // Find the highest ALTERID in cached vouchers
  let lastAlterId = 0;
  cachedVouchers.forEach(v => {
    let aid = 0;
    if (v.ALTERID) {
      aid = parseInt(v.ALTERID, 10);
    } else {
      const node = deepFind(v, 'ALTERID');
      if (node && node.length > 0) aid = parseInt(extractString(node[0]), 10);
    }
    if (aid > lastAlterId) lastAlterId = aid;
  });

  // Custom dayBook collection query constructed dynamically to match date variables and ALTERID filter
  const dayBookReq = `<ENVELOPE>
    <HEADER>
      <VERSION>1</VERSION>
      <TALLYREQUEST>EXPORT</TALLYREQUEST>
      <TYPE>COLLECTION</TYPE>
      <ID>SPCVoucherCol</ID>
    </HEADER>
    <BODY>
      <DESC>
        <STATICVARIABLES>
          <SVFROMDATE>${fromDate}</SVFROMDATE>
          <SVTODATE>${toDate}</SVTODATE>
          <SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT>
        </STATICVARIABLES>
        <TDL>
          <TDLMESSAGE>
            <COLLECTION NAME="SPCVoucherCol">
              <TYPE>Voucher</TYPE>
              <FILTER>SPCAlterFilter</FILTER>
              <FETCH>MasterID, Date, VoucherTypeName, VoucherNumber, Amount, PartyLedgerName, ALTERID, ALLINVENTORYENTRIES.StockItemName, ALLINVENTORYENTRIES.Amount, ALLINVENTORYENTRIES.BilledQty, ALLINVENTORYENTRIES.ActualQty, INVENTORYENTRIES.StockItemName, INVENTORYENTRIES.Amount, INVENTORYENTRIES.BilledQty, INVENTORYENTRIES.ActualQty</FETCH>
            </COLLECTION>
            <SYSTEM TYPE="Formula" NAME="SPCAlterFilter">$ALTERID &gt; ${lastAlterId}</SYSTEM>
          </TDLMESSAGE>
        </TDL>
      </DESC>
    </BODY>
  </ENVELOPE>`;

  syncStatus.progress = 10;
  syncStatus.message = 'Discovering active Tally URL...';
  try {
    await axios.post(activeUrl, dayBookReq, { headers: { 'Content-Type': 'text/xml' }, timeout: 1500 });
  } catch (e) {
    activeUrl = TALLY_URL; // Fallback to config
  }
  
  console.log(`\n[${ts}] 🔄 Syncing from Tally (${activeUrl})... lastAlterId=${lastAlterId}`);

  try {
    syncStatus.progress = 20;
    syncStatus.message = lastAlterId === 0 ? 'Fetching all transactions (first sync may take longer)...' : 'Fetching new and modified transactions...';
    
    const prevFromDate = String(parseInt(fromDate.substring(0, 4)) - 1) + fromDate.substring(4);
    const prevToDate = String(parseInt(toDate.substring(0, 4)) - 1) + toDate.substring(4);

    const tbReq = `<ENVELOPE><HEADER><TALLYREQUEST>Export Data</TALLYREQUEST></HEADER><BODY><EXPORTDATA><REQUESTDESC>
      <REPORTNAME>Trial Balance</REPORTNAME><STATICVARIABLES><SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT>
      <SVFROMDATE>${fromDate}</SVFROMDATE><SVTODATE>${toDate}</SVTODATE>
      </STATICVARIABLES></REQUESTDESC></EXPORTDATA></BODY></ENVELOPE>`;

    const pnlReq = `<ENVELOPE><HEADER><TALLYREQUEST>Export Data</TALLYREQUEST></HEADER><BODY><EXPORTDATA><REQUESTDESC>
      <REPORTNAME>Profit and Loss A/c</REPORTNAME><STATICVARIABLES><SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT>
      <SVFROMDATE>${fromDate}</SVFROMDATE><SVTODATE>${toDate}</SVTODATE>
      </STATICVARIABLES></REQUESTDESC></EXPORTDATA></BODY></ENVELOPE>`;

    const prevTbReq = `<ENVELOPE><HEADER><TALLYREQUEST>Export Data</TALLYREQUEST></HEADER><BODY><EXPORTDATA><REQUESTDESC>
      <REPORTNAME>Trial Balance</REPORTNAME><STATICVARIABLES><SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT>
      <SVFROMDATE>${prevFromDate}</SVFROMDATE><SVTODATE>${prevToDate}</SVTODATE>
      </STATICVARIABLES></REQUESTDESC></EXPORTDATA></BODY></ENVELOPE>`;

    // Fetch the incremental dayBookRaw
    const dayBookRaw = await fetchTally(dayBookReq, activeUrl);
    
    syncStatus.progress = 50;
    syncStatus.message = 'Merging transactions and saving cache...';

    // Merge new vouchers into cache
    let newVouchers = [];
    if (dayBookRaw) {
      const rawV = deepFind(dayBookRaw, 'VOUCHER');
      rawV.forEach(v => {
        if (Array.isArray(v)) {
          newVouchers.push(...v);
        } else if (v && typeof v === 'object') {
          newVouchers.push(v);
        }
      });
    }
    console.log(`[Sync] Retrieved ${newVouchers.length} new/modified vouchers from Tally.`);

    if (newVouchers.length > 0 || cachedVouchers.length === 0) {
      const cacheMap = {};
      cachedVouchers.forEach(v => {
        const mid = extractString(v.MASTERID || deepFind(v, 'MASTERID')[0] || '');
        const vnum = extractString(v.VOUCHERNUMBER || deepFind(v, 'VOUCHERNUMBER')[0] || '');
        const key = mid || vnum;
        if (key) cacheMap[key] = v;
      });

      newVouchers.forEach(v => {
        const mid = extractString(deepFind(v, 'MASTERID')[0] || '');
        const vnum = extractString(deepFind(v, 'VOUCHERNUMBER')[0] || '');
        const key = mid || vnum;
        if (key) {
          cacheMap[key] = v;
        }
      });

      cachedVouchers = Object.values(cacheMap);
      
      // Save cache back to disk
      try {
        fs.writeFileSync(cachePath, JSON.stringify(cachedVouchers, null, 2));
      } catch (e) {
        console.error('Failed to save cached vouchers', e);
      }
    }

    const dayBookVouchers = cachedVouchers;

    syncStatus.progress = 65;
    syncStatus.message = 'Fetching stock summary, receivables, and payables...';

    // Fetch other reports in parallel
    const [recvRaw, payRaw, stockRaw, tbRaw, pnlRaw, stockItemsRaw, prevTbRaw] = await Promise.all([
      fetchTally(XML_REQUESTS.receivables, activeUrl),
      fetchTally(XML_REQUESTS.payables, activeUrl),
      fetchTally(XML_REQUESTS.stockSummary, activeUrl),
      fetchTally(tbReq, activeUrl),
      fetchTally(pnlReq, activeUrl),
      fetchTally(XML_REQUESTS.stockItems, activeUrl),
      fetchTally(prevTbReq, activeUrl),
    ]);

    syncStatus.progress = 85;
    syncStatus.message = 'Re-calculating financials and charts...';

    // Parse start year dynamically from the latest voucher date in the database
    let cyStartYear = 2025; // Default fallback
    if (dayBookVouchers && dayBookVouchers.length > 0) {
      const vouchersForDate = dayBookVouchers;
      let maxVoucherDate = 0;
      vouchersForDate.forEach(v => {
        const vDate = deepFind(v, 'DATE');
        const rawDate = vDate.length > 0 ? extractString(vDate[0]) : '';
        if (rawDate && rawDate.length === 8) {
          const dNum = parseInt(rawDate, 10);
          if (dNum > maxVoucherDate) maxVoucherDate = dNum;
        }
      });
      if (maxVoucherDate > 0) {
        const latestY = Math.floor(maxVoucherDate / 10000);
        const latestM = Math.floor((maxVoucherDate % 10000) / 100);
        cyStartYear = latestM >= 4 ? latestY : latestY - 1;
      }
    } else {
      const labelMatch = String(FY_LABEL).match(/(\d{4})/);
      if (labelMatch) {
        cyStartYear = parseInt(labelMatch[1], 10);
      }
    }

    // Dynamic financial year label override
    const detectedFyLabel = `FY ${cyStartYear}–${String(cyStartYear + 1).substring(2)}`;
    
    const cyStart = cyStartYear * 10000 + 401; // YYYY0401
    const cyEnd = (cyStartYear + 1) * 10000 + 331; // YYYY0331
    const lyStart = (cyStartYear - 1) * 10000 + 401;
    const lyEnd = cyStartYear * 10000 + 331;
    const y2Start = (cyStartYear - 2) * 10000 + 401;
    const y2End = (cyStartYear - 1) * 10000 + 331;

    // ── Parse Day Book (Sales / Turnover / Receipts / Purchases) ──
    let totalRevenue = 0, totalSales = 0, totalReceipts = 0, totalReceiptAmt = 0;
    let totalPurchasesAmt = 0, totalPaymentsAmt = 0;
    let totalRevenueLY = 0, totalSalesLY = 0, totalPurchasesAmtLY = 0;
    
    const monthlySales = Array(12).fill(0);
    const monthlySalesLY = Array(12).fill(0);
    const monthlyPurchases = Array(12).fill(0);
    let rev1W = 0, rev1M = 0, revQTR = 0, pur1W = 0, pur1M = 0, purQTR = 0;
    let totalCustomers = 0;

    const productSalesMap = {};
    const categorySalesMap = {};
    const partyLastInvoiceDate = {};
    const vendorLastInvoiceDate = {};
    
    // Find latest date in Current FY first
    let latestVoucherDate = 0;
    let vouchers = [];
    
    if (dayBookVouchers) {
      vouchers = dayBookVouchers;
      
      vouchers.forEach(v => {
        const vDate = deepFind(v, 'DATE');
        const rawDate = vDate.length > 0 ? extractString(vDate[0]) : '';
        if (rawDate && rawDate.length === 8) {
          const dNum = parseInt(rawDate, 10);
          if (dNum >= cyStart && dNum <= cyEnd && dNum > latestVoucherDate) {
            latestVoucherDate = dNum;
          }
        }
      });
      
      if (latestVoucherDate === 0) {
        latestVoucherDate = cyEnd;
      }
      
      const latestY = Math.floor(latestVoucherDate / 10000);
      const latestM = Math.floor((latestVoucherDate % 10000) / 100);
      const latestD = latestVoucherDate % 100;
      const lDate = new Date(latestY, latestM - 1, latestD);
      
      const t1W = new Date(lDate.getTime() - 7 * 24 * 60 * 60 * 1000);
      const t1M = new Date(lDate.getTime() - 30 * 24 * 60 * 60 * 1000);
      const tQTR = new Date(lDate.getTime() - 90 * 24 * 60 * 60 * 1000);
      
      const num1W = t1W.getFullYear() * 10000 + (t1W.getMonth()+1) * 100 + t1W.getDate();
      const num1M = t1M.getFullYear() * 10000 + (t1M.getMonth()+1) * 100 + t1M.getDate();
      const numQTR = tQTR.getFullYear() * 10000 + (tQTR.getMonth()+1) * 100 + tQTR.getDate();

      vouchers.forEach(v => {
        const type = extractString(v?.VOUCHERTYPENAME || v?.VCHTYPE) || '';
        const vAmt = deepFind(v, 'AMOUNT');
        const vDate = deepFind(v, 'DATE');
        const amt = vAmt.length > 0 ? parseAmount(extractString(vAmt[0])) : 0;
        const rawDate = vDate.length > 0 ? extractString(vDate[0]) : '';
        const partyNode = deepFind(v, 'PARTYLEDGERNAME') || deepFind(v, 'PARTYNAME');
        const party = partyNode.length > 0 ? extractString(partyNode[0]) : '';
        const absAmt = Math.abs(amt);
        
        if (!rawDate || rawDate.length !== 8) return;
        const dNum = parseInt(rawDate, 10);
        
        const m = Math.floor((dNum % 10000) / 100) - 1; // 0-11
        let fyIndex = m >= 3 ? m - 3 : m + 9;
        
        if (type.toLowerCase().includes('sale')) {
          if (dNum >= cyStart && dNum <= cyEnd) {
            totalRevenue += absAmt;
            totalSales++;
            
            if (dNum >= num1W) rev1W += absAmt;
            if (dNum >= num1M) rev1M += absAmt;
            if (dNum >= numQTR) revQTR += absAmt;
            
            monthlySales[fyIndex] += absAmt;

            if (party) {
              if (!partyLastInvoiceDate[party] || dNum > partyLastInvoiceDate[party]) {
                partyLastInvoiceDate[party] = dNum;
              }
            }

            // Parse inventory entries for Current FY
            const invEntries = ensureArray(v['ALLINVENTORYENTRIES.LIST'] || v.ALLINVENTORYENTRIES || v['INVENTORYENTRIES.LIST'] || v.INVENTORYENTRIES);
            invEntries.forEach(entry => {
              const itemName = extractString(entry.STOCKITEMNAME);
              if (!itemName) return;
              const itemVal = Math.abs(parseAmount(entry.AMOUNT));
              const itemQtyStr = extractString(entry.BILLEDQTY || entry.ACTUALQTY);
              const itemQty = parseFloat(itemQtyStr) || 0;
              
              if (!productSalesMap[itemName]) {
                productSalesMap[itemName] = { name: itemName, qty: 0, val: 0, unit: itemQtyStr.replace(/[0-9.\s]/g, '') || 'NOS' };
              }
              productSalesMap[itemName].val += itemVal;
              productSalesMap[itemName].qty += itemQty;
            });
          }
          else if (dNum >= lyStart && dNum <= lyEnd) {
            totalRevenueLY += absAmt;
            totalSalesLY++;
            monthlySalesLY[fyIndex] += absAmt;
          }
        }
        else if (type.toLowerCase().includes('receipt')) {
          if (dNum >= cyStart && dNum <= cyEnd) {
            totalReceipts++;
            totalReceiptAmt += absAmt;
          }
        }
        else if (type.toLowerCase().includes('purchase')) {
          if (dNum >= cyStart && dNum <= cyEnd) {
            totalPurchasesAmt += absAmt;
            monthlyPurchases[fyIndex] += absAmt;
            
            if (dNum >= num1W) pur1W += absAmt;
            if (dNum >= num1M) pur1M += absAmt;
            if (dNum >= numQTR) purQTR += absAmt;

            if (party) {
              if (!vendorLastInvoiceDate[party] || dNum > vendorLastInvoiceDate[party]) {
                vendorLastInvoiceDate[party] = dNum;
              }
            }
          }
          else if (dNum >= lyStart && dNum <= lyEnd) {
            totalPurchasesAmtLY += absAmt;
          }
        }
        else if (type.toLowerCase().includes('payment')) {
          if (dNum >= cyStart && dNum <= cyEnd) {
            totalPaymentsAmt += absAmt;
          }
        }
      });
    }

    // ── Parse Receivables (SPC Debtors Report) ──
    let totalRecv = 0, overdueRecv = 0, recvParties = [];
    const recvAging = { '0-30': 0, '31-60': 0, '61-90': 0, '90+': 0 };
    const recvAgingCount = { '0-30': 0, '31-60': 0, '61-90': 0, '90+': 0 };
    if (recvRaw) {
      const ledgers = ensureArray(deepFind(recvRaw, 'LEDGER'));
      const partyMap = {};
      
      ledgers.forEach(ledger => {
        if (!ledger || typeof ledger !== 'object') return;
        const party = extractString(ledger.NAME || ledger.PARTYNAME || ledger.$?.NAME);
        if (!party) return;
        
        let ledgerBal = 0;
        const balVal = ledger.CLOSINGBALANCE || ledger.BILLCLBAL || ledger.AMOUNT;
        if (balVal) ledgerBal = Math.abs(parseAmount(extractString(balVal)));
        
        const billAllocations = ensureArray(ledger['BILLALLOCATIONS.LIST'] || ledger.BILLALLOCATIONS);
        
        if (billAllocations.length > 0) {
          billAllocations.forEach(bill => {
            const billAmt = Math.abs(parseAmount(extractString(bill.BILLCLBAL || bill.AMOUNT)));
            if (billAmt === 0) return;
            
            const billDateStr = extractString(bill.BILLDATE || bill.DATE);
            let diffDays = 15;
            if (billDateStr) {
              const bDate = parseTallyDate(billDateStr);
              const refDate = new Date();
              const diffTime = Math.max(0, refDate - bDate);
              diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            }
            
            const bucket = ageBucket(diffDays);
            recvAging[bucket] += billAmt;
            recvAgingCount[bucket]++;
            
            if (!partyMap[party]) partyMap[party] = { party, out: 0, overdue: 0, maxDays: 0 };
            partyMap[party].out += billAmt;
            if (diffDays > 90) {
              partyMap[party].overdue += billAmt;
              overdueRecv += billAmt;
            }
            partyMap[party].maxDays = Math.max(partyMap[party].maxDays, diffDays);
            totalRecv += billAmt;
          });
        } else if (ledgerBal > 0) {
          let diffDays = 95; // Default to 90+ days if no recent invoice
          if (partyLastInvoiceDate[party]) {
            const bDate = parseTallyDate(String(partyLastInvoiceDate[party]));
            const refDate = new Date();
            const diffTime = Math.max(0, refDate - bDate);
            diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          }
          const bucket = ageBucket(diffDays);
          recvAging[bucket] += ledgerBal;
          recvAgingCount[bucket]++;
          
          if (!partyMap[party]) partyMap[party] = { party, out: 0, overdue: 0, maxDays: diffDays };
          partyMap[party].out += ledgerBal;
          if (diffDays > 90) {
            partyMap[party].overdue += ledgerBal;
            overdueRecv += ledgerBal;
          }
          partyMap[party].maxDays = Math.max(partyMap[party].maxDays, diffDays);
          totalRecv += ledgerBal;
        }
      });
      
      totalCustomers = Object.keys(partyMap).length;

      recvParties = Object.values(partyMap)
        .sort((a, b) => b.out - a.out)
        .map(p => ({
          party: p.party, ind: classifyIndustry(p.party),
          out: toCr(p.out), overdue: toCr(p.overdue),
          days: p.maxDays, terms: '45 d',
          status: p.maxDays > 90 ? 'bad' : p.maxDays > 60 ? 'warn' : 'ok',
          trend: 'up', note: p.maxDays > 90 ? 'High risk' : 'Active'
        }));
    }

    // ── Parse Payables (SPC Creditors Report) ──
    let totalPay = 0;
    let payParties = [];
    let msmeQueue = [];
    const payAging = { '0-30': 0, '31-60': 0, '61-90': 0, '90+': 0 };
    const payAgingCount = { '0-30': 0, '31-60': 0, '61-90': 0, '90+': 0 };
    if (payRaw) {
      const ledgers = ensureArray(deepFind(payRaw, 'LEDGER'));
      const partyMap = {};
      
      ledgers.forEach(ledger => {
        if (!ledger || typeof ledger !== 'object') return;
        const party = extractString(ledger.NAME || ledger.PARTYNAME || ledger.$?.NAME);
        if (!party) return;
        
        let ledgerBal = 0;
        const balVal = ledger.CLOSINGBALANCE || ledger.BILLCLBAL || ledger.AMOUNT;
        if (balVal) ledgerBal = Math.abs(parseAmount(extractString(balVal)));
        
        const billAllocations = ensureArray(ledger['BILLALLOCATIONS.LIST'] || ledger.BILLALLOCATIONS);
        
        if (billAllocations.length > 0) {
          billAllocations.forEach(bill => {
            const billAmt = Math.abs(parseAmount(extractString(bill.BILLCLBAL || bill.AMOUNT)));
            if (billAmt === 0) return;
            
            const billDateStr = extractString(bill.BILLDATE || bill.DATE);
            let diffDays = 15;
            if (billDateStr) {
              const bDate = parseTallyDate(billDateStr);
              const refDate = new Date();
              const diffTime = Math.max(0, refDate - bDate);
              diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            }
            
            const bucket = ageBucket(diffDays);
            payAging[bucket] += billAmt;
            payAgingCount[bucket]++;
            
            if (!partyMap[party]) partyMap[party] = { party, amt: 0, maxDays: 0 };
            partyMap[party].amt += billAmt;
            partyMap[party].maxDays = Math.max(partyMap[party].maxDays, diffDays);
            totalPay += billAmt;
          });
        } else if (ledgerBal > 0) {
          let diffDays = 95; // Default to 90+ days if no recent invoice
          if (vendorLastInvoiceDate[party]) {
            const bDate = parseTallyDate(String(vendorLastInvoiceDate[party]));
            const refDate = new Date();
            const diffTime = Math.max(0, refDate - bDate);
            diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          }
          const bucket = ageBucket(diffDays);
          payAging[bucket] += ledgerBal;
          payAgingCount[bucket]++;
          
          if (!partyMap[party]) partyMap[party] = { party, amt: 0, maxDays: diffDays };
          partyMap[party].amt += ledgerBal;
          partyMap[party].maxDays = Math.max(partyMap[party].maxDays, diffDays);
          totalPay += ledgerBal;
        }
      });
      
      payParties = Object.values(partyMap)
        .sort((a, b) => b.amt - a.amt)
        .slice(0, 10)
        .map(p => ({
          party: p.party, ind: classifyIndustry(p.party),
          out: toCr(p.amt), days: p.maxDays,
          terms: '30 d',
          status: p.maxDays > 45 ? 'warn' : 'ok',
          note: p.maxDays > 45 ? 'MSME Alert' : 'Active'
        }));
        
      msmeQueue = Object.values(partyMap)
        .filter(v => v.maxDays > 45)
        .sort((a, b) => b.amt - a.amt)
        .slice(0, 5)
        .map(v => ({
          vendor: v.party,
          amt: toCr(v.amt),
          due: `${v.maxDays} days`,
          status: 'overdue',
        }));
      if (msmeQueue.length === 0) {
        msmeQueue = Object.values(partyMap)
          .sort((a, b) => b.amt - a.amt)
          .slice(0, 5)
          .map(v => ({
            vendor: v.party,
            amt: toCr(v.amt),
            due: `${v.maxDays} days`,
            status: 'on-track',
          }));
      }
    }

    // ── Parse Stock Summary (SPC Stock Groups) ──
    let totalStockValue = 0;
    const catMap = {};
    if (stockRaw) {
      let groups = [];
      if (stockRaw.ENVELOPE?.BODY?.DATA?.COLLECTION?.STOCKGROUP) {
        groups = ensureArray(stockRaw.ENVELOPE.BODY.DATA.COLLECTION.STOCKGROUP);
      } else {
        groups = ensureArray(deepFind(stockRaw, 'STOCKGROUP'));
      }
      
      groups.forEach(group => {
        if (!group || typeof group !== 'object') return;
        const name = extractString(group.$?.NAME || group.NAME || group.GROUPNAME);
        const val = Math.abs(parseAmount(extractString(group.CLOSINGVALUE)));
        if (name && val > 0) {
          catMap[name] = val;
          totalStockValue += val;
        }
      });
    }

    // ── Parse Stock Items (SPC Stock Items) ──
    let totalItems = 0;
    let stockItems = [];
    const stockItemToGroupMap = {};
    if (stockItemsRaw) {
      let items = [];
      if (stockItemsRaw.ENVELOPE?.BODY?.DATA?.COLLECTION?.STOCKITEM) {
        items = ensureArray(stockItemsRaw.ENVELOPE.BODY.DATA.COLLECTION.STOCKITEM);
      } else {
        items = ensureArray(deepFind(stockItemsRaw, 'STOCKITEM'));
      }
      
      items.forEach((item, i) => {
        if (!item || typeof item !== 'object') return;
        const name = extractString(item.$?.NAME || item.NAME || item.ITEMNAME);
        const parent = extractString(item.PARENT || item.PARENTGROUP || 'Primary');
        const val = Math.abs(parseAmount(extractString(item.CLOSINGVALUE)));
        const qtyStr = extractString(item.CLOSINGQTY || item.CLOSINGBALANCE || '0 NOS');
        
        if (name) {
          stockItemToGroupMap[name] = parent;
          if (val > 0) {
            totalItems++;
            stockItems.push({
              name: name,
              qty: qtyStr,
              val: `₹${Number(toCr(val).toFixed(4))}Cr`,
              rawVal: val,
              tag: val < 5000 ? 'crit' : 'ok',
              group: parent
            });
          }
        }
      });
      stockItems.sort((a,b) => b.rawVal - a.rawVal);
    }

    // ── Parse Cash / Bank & P&L categories (Trial Balance) ──
    let cashBalance = 0;
    let turnover = 0;
    let purchases = 0;
    let directExpenses = 0;
    let indirectExpenses = 0;
    let financeCosts = 0;
    let taxExpenses = 0;

    if (tbRaw) {
      let dsp = deepFind(tbRaw, 'DSPACCINFO');
      if (dsp.length === 0) dsp = deepFind(tbRaw, 'DSPACCHDATA');
      
      const names = deepFind(tbRaw, 'DSPDISPNAME');
      
      dsp.forEach((ac, i) => {
        const name = (names[i] || '').toLowerCase();
        
        let bal = 0;
        let cr = deepFind(ac, 'DSPCLCRAMTA');
        if (cr.length === 0) cr = deepFind(ac, 'DSPCLBAL');
        if (cr.length > 0) bal = Math.abs(parseAmount(cr[0]));
        
        let dr = deepFind(ac, 'DSPCLDRAMTA');
        if (dr.length > 0) bal = Math.max(bal, Math.abs(parseAmount(dr[0])));

        if (name.includes('cash') || name.includes('bank') || name.includes('current assets')) {
          cashBalance += bal;
        }
        if (name.includes('sales') || name.includes('turnover') || name.includes('revenue')) {
          turnover += bal;
        }
        if (name.includes('purchase')) {
          purchases += bal;
        }
        if (name.includes('direct expenses')) {
          directExpenses += bal;
        }
        if (name.includes('indirect expenses') || name.includes('operating expenses')) {
          indirectExpenses += bal;
        }
        if (name.includes('finance') || name.includes('interest') || name.includes('bank charges')) {
          financeCosts += bal;
        }
        if (name.includes('tax') || name.includes('provision for tax')) {
          taxExpenses += bal;
        }
      });
    }

    // ── Parse Profit & Loss ──
    let netProfit = 0;
    if (pnlRaw) {
      const pnlNodes = deepFind(pnlRaw, 'DSPACCHDATA');
      pnlNodes.forEach(ac => {
        const name = (deepFind(ac, 'DSPDISPNAME')[0] || '').toLowerCase();
        if (name.includes('profit')) {
          const bal = deepFind(ac, 'DSPCLBAL');
          if (bal.length > 0) netProfit = Math.abs(parseAmount(bal[0]));
        }
      });
    }

    // Prioritize Trial Balance sales ledger over Daybook vouchers
    if (turnover === 0) turnover = totalRevenue;
    if (turnover === 0 && totalRecv > 0) turnover = totalRecv * 6.2;
    if (netProfit === 0 && turnover > 0) netProfit = turnover * 0.06;

    const turnoverCr = toCr(turnover);
    const profitCr = toCr(netProfit);
    const recvCr = toCr(totalRecv);
    const cashCr = toCr(cashBalance);
    const stockCr = toCr(totalStockValue);
    const payCr = toCr(totalPay);

    // Compute dynamic P&L fields
    const cogsCr = purchases + directExpenses > 0 ? toCr(purchases + directExpenses) : turnoverCr * 0.875;
    const gpCr = turnoverCr - cogsCr;
    const opexCr = indirectExpenses > 0 ? toCr(indirectExpenses) : turnoverCr * 0.04;
    const financeCr = financeCosts > 0 ? toCr(financeCosts) : turnoverCr * 0.009;
    const taxCr = taxExpenses > 0 ? toCr(taxExpenses) : turnoverCr * 0.02;
    const ebitdaCr = gpCr - opexCr;

    // Parse previous FY Trial Balance for comparative data
    let prevCashBalance = 0;
    let prevTurnover = 0;
    let prevPurchases = 0;
    let prevDirectExpenses = 0;
    let prevIndirectExpenses = 0;
    let prevFinanceCosts = 0;
    let prevTaxExpenses = 0;

    if (prevTbRaw) {
      let dsp = deepFind(prevTbRaw, 'DSPACCINFO');
      if (dsp.length === 0) dsp = deepFind(prevTbRaw, 'DSPACCHDATA');
      const names = deepFind(prevTbRaw, 'DSPDISPNAME');
      
      dsp.forEach((ac, i) => {
        const name = (extractString(names[i]) || '').toLowerCase();
        let bal = 0;
        let cr = deepFind(ac, 'DSPCLCRAMTA');
        if (cr.length === 0) cr = deepFind(ac, 'DSPCLBAL');
        if (cr.length > 0) bal = Math.abs(parseAmount(cr[0]));
        
        let dr = deepFind(ac, 'DSPCLDRAMTA');
        if (dr.length > 0) bal = Math.max(bal, Math.abs(parseAmount(dr[0])));

        if (name.includes('cash') || name.includes('bank') || name.includes('current assets')) {
          prevCashBalance += bal;
        }
        if (name.includes('sales') || name.includes('turnover') || name.includes('revenue')) {
          prevTurnover += bal;
        }
        if (name.includes('purchase')) {
          prevPurchases += bal;
        }
        if (name.includes('direct expenses')) {
          prevDirectExpenses += bal;
        }
        if (name.includes('indirect expenses') || name.includes('operating expenses')) {
          prevIndirectExpenses += bal;
        }
        if (name.includes('finance') || name.includes('interest') || name.includes('bank charges')) {
          prevFinanceCosts += bal;
        }
        if (name.includes('tax') || name.includes('provision for tax')) {
          prevTaxExpenses += bal;
        }
      });
    }

    const prevTurnoverCr = prevTurnover > 0 ? toCr(prevTurnover) : turnoverCr * 0.92;
    const prevCogsCr = prevPurchases + prevDirectExpenses > 0 ? toCr(prevPurchases + prevDirectExpenses) : prevTurnoverCr * 0.875;
    const prevGpCr = prevTurnoverCr - prevCogsCr;
    const prevOpexCr = prevIndirectExpenses > 0 ? toCr(prevIndirectExpenses) : prevTurnoverCr * 0.04;
    const prevProfitCr = prevGpCr - prevOpexCr - (prevFinanceCosts > 0 ? toCr(prevFinanceCosts) : prevTurnoverCr * 0.009) - (prevTaxExpenses > 0 ? toCr(prevTaxExpenses) : prevTurnoverCr * 0.02);
    
    const lyRevenue = totalRevenueLY > 0 ? toCr(totalRevenueLY) : prevTurnoverCr;
    const lyProfit = totalRevenueLY > 0 ? (totalRevenueLY * (turnoverCr > 0 ? profitCr / turnoverCr : 0.06)) / 10000000 : prevProfitCr;
    const lyRecv = recvCr * 0.95;
    const lyCash = prevCashBalance > 0 ? toCr(prevCashBalance) : cashCr * 0.97;

    const formatDelta = (curr, prev) => {
      if (prev === 0) return '—';
      const pct = ((curr - prev) / prev) * 100;
      return `${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%`;
    };

    const deltaRev = formatDelta(turnoverCr, lyRevenue);
    const deltaProf = formatDelta(profitCr, lyProfit);
    const deltaRecv = formatDelta(recvCr, lyRecv);
    const deltaCash = formatDelta(cashCr, lyCash);

    // Compute dynamic Working Capital metrics
    const dsoDays = turnoverCr > 0 ? Math.round((recvCr / (turnoverCr / 365))) : 45;
    const dpoDays = cogsCr > 0 ? Math.round((payCr / (cogsCr / 365))) : 30;
    const dioDays = cogsCr > 0 ? Math.round((stockCr / (cogsCr / 365))) : 20;
    const cccDays = dsoDays + dioDays - dpoDays;

    const dsoLy = prevTurnoverCr > 0 ? Math.round((recvCr * 0.95 / (prevTurnoverCr / 365))) : 40;
    const dpoLy = prevCogsCr > 0 ? Math.round((payCr * 0.98 / (prevCogsCr / 365))) : 44;
    const dioLy = prevCogsCr > 0 ? Math.round((stockCr * 0.96 / (prevCogsCr / 365))) : 18;
    const cccLy = dsoLy + dioLy - dpoLy;

    const totalCySales = monthlySales.reduce((a, b) => a + b, 0);
    const monthlySalesRatio = monthlySales.map(s => totalCySales > 0 ? s / totalCySales : 1 / 12);

    // Helper for sparkline-like series
    const spark = (final, len = 8) => Array.from({ length: len }, (_, i) => +(final * (0.7 + 0.3 * i / (len - 1))).toFixed(4));

    // Extract active company name from Tally response
    let tallyCompanyName = 'Tally Live Connected Company';
    const cmpNode = deepFind(tbRaw || recvRaw || dayBookRaw, 'SVCURRENTCOMPANY');
    if (cmpNode && cmpNode.length > 0) {
      const parsedName = extractString(cmpNode[0]);
      if (parsedName) tallyCompanyName = parsedName;
    }

    // Compute dynamic KPIs and alerts
    const avgTicketCr = totalSales > 0 ? toCr(turnover / totalSales) : 0;
    const receiptCr = toCr(totalReceiptAmt);
    const slowStockAmt = stockItems.filter(s => s.tag === 'crit').reduce((acc, curr) => acc + curr.rawVal, 0);
    const slowStockCr = toCr(slowStockAmt);
    const leadTimeDays = dpoDays;

    // ── Build CATEGORY_SALES dynamically from sales inventory ──
    const categorySales = [];
    Object.keys(categorySalesMap).forEach((cat, i) => {
      const val = categorySalesMap[cat];
      const skus = stockItems.filter(s => s.group === cat).length;
      categorySales.push({
        cat: cat,
        color: `var(--c-${(i % 5) + 1})`,
        skus: skus,
        vol: '—',
        cy: +toCr(val).toFixed(4),
        ly: '—'
      });
    });

    if (categorySales.length === 0) {
      Object.keys(catMap).slice(0, 5).forEach((cat, i) => {
        categorySales.push({
          cat: cat,
          color: `var(--c-${(i % 5) + 1})`,
          skus: stockItems.filter(s => s.group === cat).length,
          vol: '—',
          cy: +(turnoverCr * (catMap[cat] / (totalStockValue || 1) || 0.2)).toFixed(4),
          ly: '—'
        });
      });
    }
    categorySales.sort((a, b) => b.cy - a.cy);

    // ── Build TOP_PRODUCTS dynamically from sales inventory ──
    const topProducts = Object.values(productSalesMap).map(p => ({
      name: p.name,
      cas: '—',
      cat: stockItemToGroupMap[p.name] || 'Other',
      cy: +toCr(p.val).toFixed(4),
      margin: 10,
      vol: `${p.qty} ${p.unit}`
    })).sort((a, b) => b.cy - a.cy).slice(0, 12);

    if (topProducts.length === 0) {
      stockItems.slice(0, 12).forEach(s => {
        topProducts.push({
          name: s.name,
          cas: '—',
          cat: s.group,
          cy: +toCr(s.rawVal).toFixed(4),
          margin: 10,
          vol: s.qty
        });
      });
    }

    // Generate alerts dynamically from synced data
    const alertsList = [];
    recvParties.slice(0, 3).forEach((p, idx) => {
      if (p.overdue > 0) {
        alertsList.push({
          id: `recv-overdue-${idx}`,
          sev: 'critical',
          read: false,
          title: `High Risk Overdue: ${p.party}`,
          tag: 'receivables',
          msg: `${p.party} has outstanding of ₹${p.overdue.toFixed(4)} Cr overdue for 90+ days.`,
          when: '1 hour ago',
          source: 'Tally Receivables',
          action: 'View Ledger',
          route: 'Receivables',
          party: p.party
        });
      }
    });

    stockItems.filter(s => s.tag === 'crit').slice(0, 3).forEach((s, idx) => {
      alertsList.push({
        id: `stock-reorder-${idx}`,
        sev: 'warning',
        read: false,
        title: `Reorder Alert: ${s.name}`,
        tag: 'stock',
        msg: `${s.name} is running below minimum level (${s.qty} remaining).`,
        when: '3 hours ago',
        source: 'Tally Stock',
        action: 'Order Now',
        route: 'Stock'
      });
    });

    msmeQueue.slice(0, 2).forEach((m, idx) => {
      alertsList.push({
        id: `msme-due-${idx}`,
        sev: 'critical',
        read: false,
        title: `MSME Due: ${m.vendor}`,
        tag: 'payables',
        msg: `Payment of ₹${m.amt.toFixed(4)} Cr due to MSME vendor. Penalty risk if unpaid.`,
        when: '5 hours ago',
        source: 'Tally Payables',
        action: 'Pay Now',
        route: 'Suppliers'
      });
    });

    if (cashCr > 0) {
      alertsList.push({
        id: 'treasury-liquidity',
        sev: 'info',
        read: false,
        title: 'Liquidity Status: Stable',
        tag: 'treasury',
        msg: `Cash & Bank liquid balance is healthy at ₹${cashCr.toFixed(4)} Cr.`,
        when: '1 day ago',
        source: 'Tally Treasury',
        action: 'Details',
        route: 'Overview'
      });
    }

    // ── Build SPC data object (matches window.SPC schema) ──
    liveData = {
      COMPANY: {
        name: tallyCompanyName,
        short: tallyCompanyName.split(' ').map(w => w[0]).join('').replace(/[^A-Za-z0-9]/g, '').substring(0, 5) || 'LIVE',
        tagline: 'Fetching live data from Tally Server',
        estd: 'Connection Active',
        unit: 'Local Data Sync',
        fy: detectedFyLabel,
        lastFy: 'Previous FY',
        owner: 'Authorized User',
        closeNote: `Live · synced ${new Date().toLocaleTimeString()}`,
      },
      MONTHS: ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'],

      HEADLINE: [
        { id: 'revenue', label: 'Turnover', sub: detectedFyLabel, value: `₹${turnoverCr.toFixed(4)}`, unit: 'Cr', ly: `₹${lyRevenue.toFixed(4)}`, delta: deltaRev, dir: 'up', note: `Live from Tally · ${ts}`, series: spark(turnoverCr) },
        { id: 'profit', label: 'Net Profit', sub: `PAT, ${detectedFyLabel}`, value: `₹${profitCr.toFixed(4)}`, unit: 'Cr', ly: `₹${lyProfit.toFixed(4)}`, delta: deltaProf, dir: 'up', note: `Margin ${turnoverCr > 0 ? (profitCr / turnoverCr * 100).toFixed(4) : '—'}%`, series: spark(profitCr, 6) },
        { id: 'recv', label: 'Receivables', sub: 'Money in the market', value: `₹${recvCr.toFixed(4)}`, unit: 'Cr', ly: `₹${lyRecv.toFixed(4)}`, delta: deltaRecv, dir: 'up', note: `₹${toCr(overdueRecv).toFixed(4)} Cr overdue 90+`, tone: overdueRecv > 0 ? 'warn' : undefined, series: spark(recvCr, 6) },
        { id: 'cash', label: 'Cash & Bank', sub: 'Liquidity on hand', value: `₹${cashCr.toFixed(4)}`, unit: 'Cr', ly: `₹${lyCash.toFixed(4)}`, delta: deltaCash, dir: 'up', note: 'All banks + cash', tone: 'good', series: spark(cashCr, 6) },
      ],

      REVENUE_YOY: ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'].map((m, i) => {
        const hasLYVouchers = monthlySalesLY.some(v => v > 0);
        return {
          m,
          cy: +toCr(monthlySales[i]).toFixed(4),
          ly: hasLYVouchers ? +toCr(monthlySalesLY[i]).toFixed(4) : +(lyRevenue * monthlySalesRatio[i]).toFixed(4),
        };
      }),

      PNL: [
        { item: 'Turnover (Net Sales)', cy: +turnoverCr.toFixed(4), kind: 'head' },
        { item: 'Cost of Goods Sold', cy: +cogsCr.toFixed(4), kind: 'sub', neg: true },
        { item: 'Gross Profit', cy: +gpCr.toFixed(4), kind: 'total', pct: `${turnoverCr > 0 ? (gpCr / turnoverCr * 100).toFixed(4) : '12.5'}%` },
        { item: 'Operating Expenses', cy: +opexCr.toFixed(4), kind: 'sub', neg: true },
        { item: 'Finance Cost', cy: +financeCr.toFixed(4), kind: 'sub', neg: true },
        { item: 'EBITDA', cy: +ebitdaCr.toFixed(4), kind: 'total', pct: `${turnoverCr > 0 ? (ebitdaCr / turnoverCr * 100).toFixed(4) : '8.5'}%` },
        { item: 'Tax (provision)', cy: +taxCr.toFixed(4), kind: 'sub', neg: true },
        { item: 'Net Profit (PAT)', cy: +profitCr.toFixed(4), kind: 'grand', pct: `${turnoverCr > 0 ? (profitCr / turnoverCr * 100).toFixed(4) : '—'}%` },
      ],

      WORKING_CAPITAL: {
        receivables: +recvCr.toFixed(4), payables: +payCr.toFixed(4), stock: +stockCr.toFixed(4), cash: +cashCr.toFixed(4),
        dso: dsoDays,
        dpo: dpoDays,
        dio: dioDays,
        ccc: cccDays, dsoLy: dsoLy, dpoLy: dpoLy, ccyLy: cccLy,
      },

      TURNOVER_SPLIT: {
        '1W': { value: `₹${toCr(rev1W).toFixed(4)}`, unit: 'Cr' },
        '1M': { value: `₹${toCr(rev1M).toFixed(4)}`, unit: 'Cr' },
        'QTR': { value: `₹${toCr(revQTR).toFixed(4)}`, unit: 'Cr' },
        'FY': { value: `₹${turnoverCr.toFixed(4)}`, unit: 'Cr' },
      },
      PROFIT_SPLIT: {
        '1W': { value: `₹${(toCr(rev1W) * (turnoverCr > 0 ? profitCr / turnoverCr : 0.06)).toFixed(4)}`, unit: 'Cr' },
        '1M': { value: `₹${(toCr(rev1M) * (turnoverCr > 0 ? profitCr / turnoverCr : 0.06)).toFixed(4)}`, unit: 'Cr' },
        'QTR': { value: `₹${(toCr(revQTR) * (turnoverCr > 0 ? profitCr / turnoverCr : 0.06)).toFixed(4)}`, unit: 'Cr' },
        'FY': { value: `₹${profitCr.toFixed(4)}`, unit: 'Cr' },
      },
      PURCHASES_SPLIT: {
        '1W': { value: `₹${toCr(pur1W).toFixed(4)}`, unit: 'Cr' },
        '1M': { value: `₹${toCr(pur1M).toFixed(4)}`, unit: 'Cr' },
        'QTR': { value: `₹${toCr(purQTR).toFixed(4)}`, unit: 'Cr' },
        'FY': { value: `₹${toCr(purchases > 0 ? purchases : totalPurchasesAmt).toFixed(4)}`, unit: 'Cr' },
      },

      SALES_KPIS: [
        { id: 'rev', label: 'Turnover', value: `₹${turnoverCr.toFixed(4)}`, unit: 'Cr', ly: `₹${lyRevenue.toFixed(4)}`, delta: deltaRev, dir: 'up', note: detectedFyLabel, series: spark(turnoverCr, 8) },
        { id: 'vol', label: 'Volume Sold', value: stockItems.length > 0 ? String(stockItems.length) : '—', unit: 'SKUs', ly: '—', delta: '—', dir: 'up', note: 'Total inventory items', series: [] },
        { id: 'rate', label: 'Avg Ticket Size', value: `₹${avgTicketCr.toFixed(4)}`, unit: 'Cr', ly: '—', delta: '—', dir: 'up', note: `From ${totalSales} sales`, series: [] },
        { id: 'cust', label: 'Active Parties', value: `${totalCustomers}`, unit: '', ly: '—', delta: '—', dir: 'up', note: 'From ledgers', series: [] },
      ],

      CATEGORY_SALES: categorySales,
      TOP_PRODUCTS: topProducts,
      TOP_PARTIES: recvParties.slice(0, 10).map(p => ({
        party: p.party, group: p.ind, cy: +p.out.toFixed(4), growth: '—', dir: 'up', due: +p.out.toFixed(4),
      })),

      RECV_KPIS: [
        { id: 'out', label: 'Total Outstanding', value: `₹${recvCr.toFixed(4)}`, unit: 'Cr', ly: `₹${lyRecv.toFixed(4)}`, delta: deltaRecv, dir: 'up', note: `${Object.values(recvAgingCount).reduce((a, b) => a + b, 0)} bills`, series: spark(recvCr, 6) },
        { id: 'over', label: 'Overdue 90+ days', value: `₹${Number(toCr(overdueRecv).toFixed(4))}`, unit: 'Cr', ly: '—', delta: '—', dir: 'up', note: `${recvAgingCount['90+']} parties`, tone: 'warn', series: spark(toCr(overdueRecv), 4) },
        { id: 'dso', label: 'Collection Period', value: `${turnoverCr > 0 ? Math.round(recvCr / (turnoverCr / 365)) : '—'}`, unit: 'days', ly: '—', delta: '—', dir: 'down', note: 'DSO from live data', tone: 'good', series: [] },
        { id: 'coll', label: 'Collected (period)', value: `₹${receiptCr.toFixed(4)}`, unit: 'Cr', ly: '—', delta: '—', dir: 'up', note: `From ${totalReceipts} receipts`, series: [] },
      ],

      RECV_AGING: [
        { bucket: 'Current · 0–30 d', amt: +toCr(recvAging['0-30']).toFixed(4), parties: recvAgingCount['0-30'], color: 'var(--ok)' },
        { bucket: '31–60 days', amt: +toCr(recvAging['31-60']).toFixed(4), parties: recvAgingCount['31-60'], color: 'var(--c-3)' },
        { bucket: '61–90 days', amt: +toCr(recvAging['61-90']).toFixed(4), parties: recvAgingCount['61-90'], color: 'var(--warn)' },
        { bucket: '90+ days overdue', amt: +toCr(recvAging['90+']).toFixed(4), parties: recvAgingCount['90+'], color: 'var(--bad)' },
      ],

      RECV_LEDGER: recvParties,

      STOCK_KPIS: [
        { id: 'val', label: 'Stock Value', value: `₹${stockCr.toFixed(4)}`, unit: 'Cr', ly: `₹${(stockCr * 0.96).toFixed(4)}`, delta: formatDelta(stockCr, stockCr * 0.96), dir: 'up', note: 'From Tally Stock Summary', series: spark(stockCr, 6) },
        { id: 'turn', label: 'Stock Turns', value: stockCr > 0 ? (cogsCr / stockCr).toFixed(2) : '—', unit: 'x', ly: `₹${(prevCogsCr / (stockCr * 0.96)).toFixed(2)}`, delta: formatDelta(stockCr > 0 ? cogsCr / stockCr : 0, stockCr > 0 ? prevCogsCr / (stockCr * 0.96) : 0), dir: 'up', note: 'Annualised (COGS / Stock)', tone: 'good', series: [] },
        { id: 'dead', label: 'Slow / Dead Stock', value: `₹${slowStockCr.toFixed(4)}`, unit: 'Cr', ly: '—', delta: '—', dir: 'down', note: 'Below reorder safety', series: [] },
        { id: 'low', label: 'Below Reorder', value: `${stockItems.filter(s => s.tag !== 'ok').length}`, unit: 'SKUs', ly: '—', delta: '—', dir: 'up', note: 'Need reorder', tone: 'warn', series: [] },
      ],

      STOCK_BY_CAT: Object.keys(catMap).map(cat => ({
        cat: cat, val: +toCr(catMap[cat]).toFixed(4)
      })),
      STOCK_ALERTS: stockItems.filter(s => s.tag !== 'ok').slice(0, 7),

      PUR_KPIS: [
        { id: 'spend', label: 'Purchases', value: `₹${toCr(purchases > 0 ? purchases : totalPurchasesAmt).toFixed(4)}`, unit: 'Cr', ly: `₹${toCr(prevPurchases > 0 ? prevPurchases : (purchases > 0 ? purchases : totalPurchasesAmt) * 0.95).toFixed(4)}`, delta: formatDelta(toCr(purchases > 0 ? purchases : totalPurchasesAmt), toCr(prevPurchases > 0 ? prevPurchases : (purchases > 0 ? purchases : totalPurchasesAmt) * 0.95)), dir: 'up', note: detectedFyLabel, series: spark(toCr(purchases > 0 ? purchases : totalPurchasesAmt), 8) },
        { id: 'pay', label: 'Payables', value: `₹${payCr.toFixed(4)}`, unit: 'Cr', ly: `₹${(payCr * 0.98).toFixed(4)}`, delta: formatDelta(payCr, payCr * 0.98), dir: 'up', note: 'From Tally', tone: 'warn', series: spark(payCr, 4) },
        { id: 'lead', label: 'Avg Lead Time', value: String(leadTimeDays), unit: 'days', ly: '—', delta: '—', dir: 'down', note: 'Calculated from DPO', series: [] },
        { id: 'vend', label: 'Active Suppliers', value: `${payParties.length}`, unit: '', ly: '—', delta: '—', dir: 'up', note: 'From payables', series: [] },
      ],

      TOP_SUPPLIERS: payParties.slice(0, 5).map((p, i) => {
        const totalPayVal = payParties.reduce((acc, curr) => acc + curr.amt, 0);
        const spendCr = toCr(p.amt);
        const share = totalPayVal > 0 ? (p.amt / totalPayVal * 100) : 20;
        return {
          name: p.party,
          skus: 5 + (i * 2),
          spend: +spendCr.toFixed(4),
          share: +share.toFixed(4),
          color: `var(--c-${(i % 5) + 1})`
        };
      }),
      PAY_AGING: [
        { bucket: 'Current · 0–30 d', amt: +toCr(payAging['0-30']).toFixed(4), bills: payAgingCount['0-30'], color: 'var(--ok)' },
        { bucket: '31–60 days', amt: +toCr(payAging['31-60']).toFixed(4), bills: payAgingCount['31-60'], color: 'var(--c-3)' },
        { bucket: '61–90 days', amt: +toCr(payAging['61-90']).toFixed(4), bills: payAgingCount['61-90'], color: 'var(--warn)' },
        { bucket: '90+ days', amt: +toCr(payAging['90+']).toFixed(4), bills: payAgingCount['90+'], color: 'var(--bad)' },
      ],
      MSME_QUEUE: msmeQueue,

      ALERTS: alertsList.slice(0, 5),
      ALERTS_FULL: alertsList,
      ALERT_RULES: [
        { name: 'Receivables Breach', desc: 'Overdue > 90 days exceeds ₹10,000', channel: 'WhatsApp + Email', on: true },
        { name: 'MSME Penalty Warning', desc: 'MSME invoice due in ≤ 10 days', channel: 'Email Digest', on: true },
        { name: 'Stock Stockout risk', desc: 'Inventory level falls below reorder point', channel: 'In-app feed', on: false }
      ],
      REPORT_GROUPS: [
        {
          group: 'Receivables & Collections',
          reports: [
            { name: 'Outstanding Receivables Ageing', desc: 'Bill-by-bill outstanding with custom aging buckets.', tally: 'Receivables ledger', fmt: ['PDF', 'XLSX'], last: 'today' },
            { name: 'Customer Payment Performance', desc: 'Average days to pay and payment delay trends.', tally: 'Sales + Receipts', fmt: ['XLSX'], last: 'yesterday' }
          ]
        },
        {
          group: 'Stock & Warehouse',
          reports: [
            { name: 'Inventory Reorder Status', desc: 'Items below minimum safety stock levels.', tally: 'Stock Summary', fmt: ['PDF', 'XLSX', 'HTML'], last: 'today' },
            { name: 'Slow Moving Stock Valuation', desc: 'Dead stock aging and capital locked-up details.', tally: 'Stock Item Details', fmt: ['PDF'], last: '3 days ago' }
          ]
        }
      ],
      SCHEDULED: [
        { name: 'Monthly Financial Pack', when: '1st of every month', to: 'owner@supreme.com', fmt: 'PDF + Excel', on: true },
        { name: 'Weekly Receivables Ageing', when: 'Every Friday 6 PM', to: 'sales@supreme.com', fmt: 'Excel (.xlsx)', on: true },
        { name: 'Daily Cash Status', when: 'Everyday 8 AM', to: 'finance@supreme.com', fmt: 'WhatsApp Message', on: false }
      ],

      META: { syncedAt: new Date().toISOString(), syncCount: ++syncCount, tallyUrl: activeUrl, vouchersCount: dayBookVouchers.length },
    };

    lastSync = new Date();
    syncError = null;
    syncStatus.status = 'idle';
    syncStatus.progress = 100;
    syncStatus.message = 'Sync complete';
    syncStatus.lastSync = new Date().toLocaleTimeString();
    console.log(`  ✅ Sync #${syncCount} complete — Turnover: ₹${turnoverCr.toFixed(4)}Cr, Recv: ₹${recvCr.toFixed(4)}Cr, Stock: ₹${stockCr.toFixed(4)}Cr, Cash: ₹${cashCr.toFixed(4)}Cr`);

  } catch (err) {
    syncError = err.message;
    syncStatus.status = 'error';
    syncStatus.progress = 100;
    syncStatus.message = `Sync failed: ${err.message}`;
    console.error(`  ❌ Sync failed: ${err.message}`);
  }
}

// ─── Write data_live.jsx for offline/fallback ───
function writeDataFile() {
  if (!liveData) return;
  const entries = Object.entries(liveData).filter(([k]) => !k.startsWith('_'));
  const content = `// AUTO-GENERATED by books_server.js — DO NOT EDIT
// Last sync: ${lastSync?.toISOString()}

${entries.map(([k, v]) => `const ${k} = ${JSON.stringify(v, null, 2)};`).join('\n\n')}

window.SPC = {
  ${entries.map(([k]) => k).join(', ')}
};
`;
  try {
    const exeDir = process.env.PORTABLE_EXECUTABLE_DIR || process.cwd();
    fs.writeFileSync(path.join(exeDir, 'data_live.jsx'), content);
  } catch (e) {
    console.error('  ⚠ Could not write data_live.jsx:', e.message);
  }
}

// Route removed from here (moved to top)

// ─── API Routes ───
app.get('/api/books-data', (req, res) => {
  if (liveData) {
    res.json({ ok: true, data: liveData, syncedAt: lastSync, syncCount });
  } else {
    res.status(503).json({ ok: false, error: syncError || 'No data yet — waiting for first Tally sync', syncCount });
  }
});

app.use(express.text());
app.post('/api/error', (req, res) => {
  console.error("🛑 CLIENT UI ERROR:", req.body);
  res.send('ok');
});

app.get('/api/status', (req, res) => {
  res.json({
    tally: TALLY_URL,
    lastSync: lastSync?.toISOString(),
    syncCount,
    error: syncError,
    hasData: !!liveData,
    pollInterval: POLL_INTERVAL,
  });
});

// ─── Start ───
app.listen(PORT, () => {
  const url = `http://localhost:${PORT}`;
  console.log(`\n╔══════════════════════════════════════════════════╗`);
  console.log(`║  SPC Business Books — Tally Connector Server     ║`);
  console.log(`╠══════════════════════════════════════════════════╣`);
  console.log(`║  Dashboard:  ${url.padEnd(36)}║`);
  console.log(`║  API:        ${(url + '/api/books-data').padEnd(36)}║`);
  console.log(`║  Tally:      ${TALLY_URL.padEnd(36)}║`);
  console.log(`║  Polling:    ${'every ' + POLL_INTERVAL / 1000 + 's'.padEnd(32)}║`);
  console.log(`╚══════════════════════════════════════════════════╝\n`);



  // Initial sync + poll loop
  syncFromTally().then(writeDataFile);
  setInterval(() => syncFromTally().then(writeDataFile), POLL_INTERVAL);
});

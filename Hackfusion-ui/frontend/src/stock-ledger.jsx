import { useState, useEffect, useRef } from "react";
import { initializeApp, getApps } from "firebase/app";
import { getDatabase, ref, onValue } from "firebase/database";

// Firebase config (same project as firebase.js)
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyAdsS0VX8BAGBjeJUn3FrBSjuFoNDDM5h0",
  authDomain: "agentic-ai-499ab.firebaseapp.com",
  databaseURL: "https://agentic-ai-499ab-default-rtdb.firebaseio.com",
  projectId: "agentic-ai-499ab",
  storageBucket: "agentic-ai-499ab.firebasestorage.app",
  messagingSenderId: "699883142565",
  appId: "1:699883142565:web:8b3908eb9b1f9b01df7c4c"
};
const _app = getApps().length ? getApps()[0] : initializeApp(FIREBASE_CONFIG);
const _rtdb = getDatabase(_app);


// ── Firebase ──────────────────────────────────────────────────────────────────
const FIREBASE_URL = "https://agentic-ai-499ab-default-rtdb.firebaseio.com";


const db = {
  async getAll() {
    const r = await fetch(`${FIREBASE_URL}/stock.json`);
    const data = await r.json();
    if (!data) return [];
    return Object.entries(data).map(([key, val]) => ({ ...val, _key: key }));
  },
  async add(item) {
    const r = await fetch(`${FIREBASE_URL}/stock.json`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(item),
    });
    const data = await r.json();
    return data.name;
  },
  async update(key, item) {
    await fetch(`${FIREBASE_URL}/stock/${key}.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(item),
    });
  },
  async remove(key) {
    await fetch(`${FIREBASE_URL}/stock/${key}.json`, { method: "DELETE" });
  },
};


// ── Product Master Link ───────────────────────────────────────────────────────
// Link stock ledger entry to product master
const linkToProductMaster = async (stockItem, stockKey = null) => {
  // Map stock ledger fields to product master fields
  const scheduleType = stockItem.prescriptionRequired ? "H" : "OTC";

  const productData = {
    productName: stockItem.medicineName,
    genericName: stockItem.medicineName, // Use medicine name as generic name default
    category: stockItem.category,
    therapeuticClass: "Other",
    scheduleType: scheduleType,
    manufacturer: "",
    marketingCompany: "",
    supplierName: "",
    supplierContact: "",
    mrp: stockItem.maxStock * 10 || 0, // Placeholder MRP
    purchasePrice: stockItem.maxStock * 5 || 0, // Placeholder purchase price
    sellingPrice: stockItem.maxStock * 7 || 0, // Placeholder selling price
    // Store stock reference for linking
    stockRef: stockKey,
    stockQty: stockItem.stockQty,
    maxStock: stockItem.maxStock,
    expiryDate: stockItem.expiryDate,
    batchNumber: stockItem.batchNumber,
  };


  // Check if product already exists in product master by checking if stockRef matches
  const checkResp = await fetch(`${FIREBASE_URL}/medicines.json`);
  const existingProducts = await checkResp.json();

  if (existingProducts) {
    const existingEntry = Object.entries(existingProducts).find(
      ([, val]) => val.stockRef === stockKey
    );

    if (existingEntry) {
      // Update existing product
      await fetch(`${FIREBASE_URL}/medicines/${existingEntry[0]}.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(productData),
      });
      return existingEntry[0];
    }
  }


  // Add new product
  const r = await fetch(`${FIREBASE_URL}/medicines.json`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(productData),
  });
  const data = await r.json();
  return data.name;
};


// ── Constants ─────────────────────────────────────────────────────────────────
const CATEGORIES = ["Tablet", "Capsule", "Syrup", "Injection", "Ointment", "Spray", "Drops", "Sachet"];


const EMPTY_FORM = {
  medicineName: "", category: "Tablet", stockQty: "",
  maxStock: "", expiryDate: "", batchNumber: "", prescriptionRequired: false,
};


// ── Helpers ───────────────────────────────────────────────────────────────────
const isLowStock = (item) => +item.stockQty <= +item.maxStock * 0.25;
const isExpiringSoon = (item) => {
  if (!item.expiryDate) return false;
  const diff = (new Date(item.expiryDate) - new Date()) / (1000 * 60 * 60 * 24);
  return diff >= 0 && diff <= 90;
};
const isExpired = (item) => {
  if (!item.expiryDate) return false;
  return new Date(item.expiryDate) < new Date();
};
const stockPercent = (qty, max) => {
  if (!max || +max === 0) return 0;
  return Math.min(100, Math.round((+qty / +max) * 100));
};
const formatDate = (d) => {
  if (!d) return "—";
  const dt = new Date(d);
  return dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};
const daysUntilExpiry = (d) => {
  if (!d) return null;
  return Math.ceil((new Date(d) - new Date()) / (1000 * 60 * 60 * 24));
};


// ── Icons ────────────────────────────────────────────────────────────────────
const Ic = {
  plus: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>,
  search: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>,
  edit: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>,
  trash: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14H6L5 6" /><path d="M10 11v6M14 11v6" /><path d="M9 6V4h6v2" /></svg>,
  close: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>,
  check: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12" /></svg>,
  spin: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M21 12a9 9 0 11-6.219-8.56" /></svg>,
  warn: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" /></svg>,
  clock: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>,
  box: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 002 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z" /></svg>,
  rx: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M9 3H5a2 2 0 00-2 2v4m6-6h10a2 2 0 012 2v4M9 3v18m0 0h10a2 2 0 002-2V9M9 21H5a2 2 0 01-2-2V9m0 0h18" /></svg>,
  list: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line x1="8" y1="18" x2="21" y2="18" /><line x1="3" y1="6" x2="3.01" y2="6" /><line x1="3" y1="12" x2="3.01" y2="12" /><line x1="3" y1="18" x2="3.01" y2="18" /></svg>,
  download: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></svg>,
  // ── ADDED ──
  cart: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" /><path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6" /></svg>,
};


// ── CSS ───────────────────────────────────────────────────────────────────────
const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap');


  :root {
    --bg:           #f5f7f5;
    --card:         #ffffff;
    --border:       #e4ece7;
    --text:         #1a2e25;
    --muted:        #7a9688;
    --accent:       #2a6049;
    --accent-dark:  #1c4232;
    --accent-light: #eaf2ed;
    --red:          #e05c5c;
    --amber:        #c97c2a;
    --amber-light:  #fdf3e8;
    --red-light:    #fde8e8;
    --section-bg:   #f0f5f2;
    --blue:         #3a6fd8;
    --blue-light:   #eef2fc;
  }


  * { box-sizing: border-box; margin: 0; padding: 0; }


  .sl-root {
    font-family: 'Inter', sans-serif;
    background: var(--bg);
    min-height: 100vh;
    color: var(--text);
  }


  .sl-body {
    padding: 32px 36px;
    max-width: 1440px;
    margin: 0 auto;
  }


  /* Brand + Title */
  .sl-brand-badge {
    display: inline-block;
    font-size: 0.67rem;
    font-weight: 600;
    letter-spacing: 0.8px;
    color: var(--accent);
    background: var(--accent-light);
    border: 1px solid var(--border);
    border-radius: 20px;
    padding: 3px 10px;
    margin-bottom: 10px;
  }
  .sl-page-title {
    font-size: 1.75rem;
    font-weight: 800;
    color: var(--text);
    line-height: 1.2;
  }
  .sl-page-sub {
    font-size: 0.82rem;
    color: var(--muted);
    margin-top: 5px;
  }
  .sl-page-top {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    margin-bottom: 28px;
  }


  /* Add button */
  .sl-btn-add {
    display: flex;
    align-items: center;
    gap: 7px;
    background: var(--accent);
    color: #fff;
    border: none;
    border-radius: 10px;
    padding: 11px 22px;
    font-weight: 700;
    font-size: 0.85rem;
    cursor: pointer;
    font-family: inherit;
    transition: background 0.15s, transform 0.1s;
    box-shadow: 0 3px 10px rgba(42,96,73,0.22);
    white-space: nowrap;
    margin-top: 8px;
  }
  .sl-btn-add:hover { background: var(--accent-dark); transform: translateY(-1px); }
  .sl-btn-add:active { transform: translateY(0); }


  /* Stat cards */
  .sl-stats {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 16px;
    margin-bottom: 24px;
  }
  .sl-stat-card {
    background: var(--card);
    border: 1.5px solid var(--border);
    border-radius: 16px;
    padding: 22px 24px;
    position: relative;
    overflow: hidden;
    transition: box-shadow 0.15s;
  }
  .sl-stat-card:hover { box-shadow: 0 4px 16px rgba(0,0,0,0.07); }
  .sl-stat-card.accent { border-color: var(--accent); }
  .sl-stat-card.amber  { border-color: var(--amber); }
  .sl-stat-card.red    { border-color: var(--red); }
  .sl-stat-val {
    font-size: 2.2rem;
    font-weight: 800;
    line-height: 1;
    margin-bottom: 6px;
  }
  .sl-stat-card.accent .sl-stat-val { color: var(--accent); }
  .sl-stat-card.amber  .sl-stat-val { color: var(--amber); }
  .sl-stat-card.red    .sl-stat-val { color: var(--red); }
  .sl-stat-label {
    font-size: 0.7rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.6px;
    color: var(--muted);
  }
  .sl-stat-icon {
    position: absolute;
    right: 20px;
    top: 50%;
    transform: translateY(-50%);
    opacity: 0.07;
  }
  .sl-stat-icon svg { width: 52px; height: 52px; }
  .sl-stat-action {
    margin-top: 14px;
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 0.75rem;
    font-weight: 600;
    cursor: pointer;
    border: none;
    background: none;
    padding: 6px 12px;
    border-radius: 7px;
    font-family: inherit;
    transition: background 0.13s;
  }
  .sl-stat-card.accent .sl-stat-action { color: var(--accent); background: var(--accent-light); }
  .sl-stat-card.amber  .sl-stat-action { color: var(--amber);  background: var(--amber-light); }
  .sl-stat-card.red    .sl-stat-action { color: var(--red);    background: var(--red-light); }
  .sl-stat-action:hover { opacity: 0.8; }


  /* Filters */
  .sl-filters {
    background: var(--card);
    border: 1px solid var(--border);
    border-radius: 14px;
    padding: 12px 18px;
    margin-bottom: 16px;
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
  }
  .sl-search-wrap { position: relative; flex:1; min-width:200px; max-width:320px; }
  .sl-search-icon { position:absolute; left:10px; top:50%; transform:translateY(-50%); color:var(--muted); display:flex; }
  .sl-search-input {
    width: 100%; padding: 8px 12px 8px 32px;
    border: 1px solid var(--border); border-radius: 9px;
    font-size: 0.83rem; outline: none; font-family: inherit;
    background: var(--bg); color: var(--text);
    transition: border-color 0.15s;
  }
  .sl-search-input:focus { border-color: var(--accent); background: #fff; }
  .sl-search-input::placeholder { color: var(--muted); }
  .sl-filter-label { font-size: 0.69rem; color: var(--muted); font-weight: 600; text-transform: uppercase; letter-spacing: 0.4px; white-space: nowrap; }
  .sl-chip {
    padding: 5px 12px; border-radius: 8px;
    font-size: 0.73rem; font-weight: 600; cursor: pointer;
    border: 1px solid var(--border); background: var(--bg); color: var(--muted);
    font-family: inherit; transition: all 0.12s; white-space: nowrap;
  }
  .sl-chip:hover { border-color: var(--accent); color: var(--accent); }
  .sl-chip.active { background: var(--accent); color: #fff; border-color: var(--accent); }
  .sl-chip.warn-active { background: var(--amber); color: #fff; border-color: var(--amber); }
  .sl-chip.red-active  { background: var(--red);   color: #fff; border-color: var(--red); }
  .sl-count { margin-left: auto; font-size: 0.77rem; color: var(--muted); }
  .sl-count strong { color: var(--accent); }


  /* Table */
  .sl-table-wrap {
    background: var(--card);
    border-radius: 16px;
    border: 1px solid var(--border);
    overflow: hidden;
    box-shadow: 0 1px 4px rgba(0,0,0,0.04);
  }
  .sl-table { width: 100%; border-collapse: collapse; }
  .sl-table thead tr { background: var(--section-bg); border-bottom: 1.5px solid var(--border); }
  .sl-table th {
    padding: 12px 14px;
    font-size: 0.67rem; font-weight: 700; color: var(--muted);
    text-transform: uppercase; letter-spacing: 0.6px; white-space: nowrap;
    text-align: left;
  }
  .sl-table th.center { text-align: center; }
  .sl-table td { padding: 14px 14px; border-bottom: 1px solid #f5f7f5; vertical-align: middle; }
  .sl-table tbody tr { transition: background 0.1s; }
  .sl-table tbody tr:hover { background: var(--accent-light); }
  .sl-table tbody tr:last-child td { border-bottom: none; }
  .sl-table tbody tr.low-stock { background: #fffaf5; }
  .sl-table tbody tr.expired   { background: #fff8f8; }


  .sl-med-name { font-weight: 700; font-size: 0.87rem; color: var(--text); }
  .sl-med-batch { font-size: 0.7rem; color: var(--muted); margin-top: 2px; font-family: monospace; }


  .sl-badge {
    display: inline-block; padding: 3px 9px; border-radius: 20px;
    font-size: 0.69rem; font-weight: 700;
  }
  .sl-cat-badge { background: var(--accent-light); color: var(--accent); }
  .sl-rx-badge  { background: var(--blue-light);   color: var(--blue); }
  .sl-otc-badge { background: var(--section-bg);   color: var(--muted); }


  /* Stock bar */
  .sl-stock-wrap { min-width: 120px; }
  .sl-stock-nums { display: flex; align-items: baseline; gap: 3px; margin-bottom: 5px; }
  .sl-stock-qty  { font-size: 1rem; font-weight: 800; }
  .sl-stock-max  { font-size: 0.72rem; color: var(--muted); }
  .sl-bar-track  { height: 5px; background: var(--section-bg); border-radius: 3px; overflow: hidden; }
  .sl-bar-fill   { height: 100%; border-radius: 3px; transition: width 0.3s; }


  /* Expiry */
  .sl-expiry-ok   { color: var(--accent); font-weight: 600; font-size: 0.82rem; }
  .sl-expiry-warn { color: var(--amber);  font-weight: 700; font-size: 0.82rem; }
  .sl-expiry-dead { color: var(--red);    font-weight: 700; font-size: 0.82rem; }
  .sl-expiry-sub  { font-size: 0.68rem; color: var(--muted); margin-top: 2px; }


  /* Actions */
  .sl-actions { display: flex; gap: 6px; justify-content: center; }
  .sl-btn-edit {
    display: flex; align-items: center; gap: 5px;
    padding: 6px 11px; border-radius: 7px;
    font-size: 0.73rem; font-weight: 600;
    cursor: pointer; border: none; font-family: inherit;
    background: var(--accent-light); color: var(--accent);
    transition: opacity 0.12s;
  }
  .sl-btn-del {
    display: flex; align-items: center; gap: 5px;
    padding: 6px 9px; border-radius: 7px;
    font-size: 0.73rem; font-weight: 600;
    cursor: pointer; border: none; font-family: inherit;
    background: var(--red-light); color: var(--red);
    transition: opacity 0.12s;
  }
  .sl-btn-edit:hover, .sl-btn-del:hover { opacity: 0.75; }


  /* State */
  .sl-state { padding: 60px 16px; text-align: center; color: var(--muted); }
  .sl-state-icon { font-size: 2.5rem; margin-bottom: 10px; }
  .sl-state p { font-size: 0.88rem; margin-bottom: 14px; }


  /* Overlay modal */
  .sl-overlay {
    position: fixed; inset: 0;
    background: rgba(0,0,0,0.35);
    backdrop-filter: blur(4px);
    z-index: 200;
  }
  .sl-modal-wrap {
    position: fixed; inset: 0; z-index: 201;
    display: flex; align-items: center; justify-content: center;
    padding: 20px;
  }
  .sl-modal {
    background: var(--card);
    border-radius: 20px;
    width: 100%; max-width: 640px;
    max-height: 92vh; overflow: auto;
    box-shadow: 0 28px 70px rgba(0,0,0,0.16);
    border: 1px solid var(--border);
  }
  .sl-modal-head {
    background: linear-gradient(135deg, var(--accent-dark), var(--accent));
    padding: 22px 28px; border-radius: 19px 19px 0 0;
    display: flex; justify-content: space-between; align-items: center;
  }
  .sl-modal-head h2 { font-size: 1.05rem; font-weight: 700; color: #fff; margin: 0; }
  .sl-modal-head p  { font-size: 0.75rem; color: rgba(255,255,255,0.6); margin: 4px 0 0; }
  .sl-modal-close {
    background: rgba(255,255,255,0.15); border: none; border-radius: 8px;
    padding: 7px; cursor: pointer; color: #fff; display: flex;
  }
  .sl-modal-close:hover { background: rgba(255,255,255,0.25); }
  .sl-modal-body { padding: 24px 28px 10px; }
  .sl-modal-footer {
    padding: 16px 28px 22px; display: flex; justify-content: flex-end; gap: 10px;
    border-top: 1px solid var(--border);
  }


  .sl-section-label {
    font-size: 0.69rem; font-weight: 700; color: var(--accent);
    text-transform: uppercase; letter-spacing: 0.6px;
    margin-bottom: 14px; display: flex; align-items: center; gap: 7px;
  }
  .sl-section-bar { width: 3px; height: 13px; background: var(--accent); border-radius: 2px; flex-shrink: 0; }
  .sl-form-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
  .sl-form-grid-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 14px; }
  .sl-section-gap { margin-bottom: 22px; }


  .sl-field label {
    display: block; font-size: 0.71rem; font-weight: 600; color: #424242;
    text-transform: uppercase; letter-spacing: 0.3px; margin-bottom: 5px;
  }
  .sl-field label span { color: var(--red); margin-left: 2px; }
  .sl-field input, .sl-field select {
    width: 100%; padding: 9px 12px;
    border: 1px solid var(--border); border-radius: 9px;
    font-size: 0.84rem; outline: none; font-family: inherit;
    color: var(--text); background: #fff; transition: border-color 0.15s;
    box-sizing: border-box;
  }
  .sl-field input:focus, .sl-field select:focus { border-color: var(--accent); }
  .sl-field.error input, .sl-field.error select { border-color: var(--red); background: #fff8f8; }
  .sl-field-err { font-size: 0.68rem; color: var(--red); margin-top: 3px; }


  /* Checkbox toggle */
  .sl-toggle-wrap {
    display: flex; align-items: center; gap: 10px;
    padding: 10px 14px; border-radius: 10px;
    border: 1px solid var(--border); background: var(--section-bg);
    cursor: pointer; user-select: none;
    transition: border-color 0.13s;
  }
  .sl-toggle-wrap:hover { border-color: var(--accent); }
  .sl-toggle-wrap.checked { border-color: var(--blue); background: var(--blue-light); }
  .sl-toggle {
    width: 38px; height: 20px; border-radius: 10px;
    background: var(--border); position: relative; transition: background 0.2s; flex-shrink: 0;
  }
  .sl-toggle.on { background: var(--blue); }
  .sl-toggle::after {
    content: ''; position: absolute; width: 14px; height: 14px;
    background: #fff; border-radius: 50%; top: 3px; left: 3px;
    transition: left 0.2s; box-shadow: 0 1px 3px rgba(0,0,0,0.2);
  }
  .sl-toggle.on::after { left: 21px; }
  .sl-toggle-label { font-size: 0.82rem; font-weight: 600; color: var(--text); }
  .sl-toggle-sub   { font-size: 0.72rem; color: var(--muted); margin-top: 1px; }


  .sl-btn-cancel {
    padding: 9px 20px; border: 1px solid var(--border); border-radius: 9px;
    background: var(--bg); color: var(--muted); font-weight: 600; font-size: 0.84rem;
    cursor: pointer; font-family: inherit; transition: border-color 0.13s;
  }
  .sl-btn-cancel:hover { border-color: var(--accent); color: var(--accent); }
  .sl-btn-save {
    padding: 9px 24px; border: none; border-radius: 9px;
    background: var(--accent); color: #fff; font-weight: 700; font-size: 0.84rem;
    cursor: pointer; font-family: inherit; display: flex; align-items: center; gap: 7px;
    transition: background 0.13s;
  }
  .sl-btn-save:hover { background: var(--accent-dark); }
  .sl-btn-save:disabled { opacity: 0.55; cursor: not-allowed; }


  /* Alert modal (low stock / expiring list) */
  .sl-alert-modal {
    background: var(--card); border-radius: 20px; width: 100%; max-width: 580px;
    max-height: 88vh; overflow: auto;
    box-shadow: 0 28px 70px rgba(0,0,0,0.16); border: 1px solid var(--border);
  }
  .sl-alert-head {
    padding: 20px 24px 16px; border-bottom: 1px solid var(--border);
    display: flex; justify-content: space-between; align-items: center;
  }
  .sl-alert-head.amber { border-top: 3px solid var(--amber); border-radius: 20px 20px 0 0; }
  .sl-alert-head.red   { border-top: 3px solid var(--red);   border-radius: 20px 20px 0 0; }
  .sl-alert-title { font-size: 1rem; font-weight: 800; color: var(--text); margin: 0; }
  .sl-alert-sub   { font-size: 0.76rem; color: var(--muted); margin: 3px 0 0; }
  .sl-alert-close {
    background: var(--section-bg); border: none; border-radius: 8px;
    padding: 7px; cursor: pointer; color: var(--muted); display: flex;
  }
  .sl-alert-list { padding: 6px 0; }
  .sl-alert-row {
    display: flex; align-items: center; justify-content: space-between;
    padding: 12px 24px; border-bottom: 1px solid var(--section-bg);
    transition: background 0.1s;
  }
  .sl-alert-row:hover { background: var(--section-bg); }
  .sl-alert-row:last-child { border-bottom: none; }
  .sl-alert-name { font-weight: 700; font-size: 0.85rem; color: var(--text); }
  .sl-alert-cat  { font-size: 0.72rem; color: var(--muted); margin-top: 2px; }
  .sl-alert-val  { font-size: 0.9rem; font-weight: 800; }
  .sl-alert-val.amber { color: var(--amber); }
  .sl-alert-val.red   { color: var(--red); }
  .sl-alert-val-sub { font-size: 0.7rem; color: var(--muted); text-align: right; margin-top: 2px; }
  .sl-alert-empty {
    padding: 40px 24px; text-align: center; color: var(--muted); font-size: 0.85rem;
  }
  .sl-alert-footer {
    padding: 14px 24px; border-top: 1px solid var(--border);
    display: flex; align-items: center; justify-content: space-between;
  }
  .sl-alert-count { font-size: 0.78rem; color: var(--muted); }
  .sl-alert-count strong { color: var(--text); }
  .sl-btn-export {
    display: flex; align-items: center; gap: 6px;
    padding: 7px 14px; border-radius: 8px; border: 1px solid var(--border);
    background: var(--bg); font-size: 0.76rem; font-weight: 600;
    cursor: pointer; font-family: inherit; color: var(--muted);
    transition: border-color 0.13s, color 0.13s;
  }
  .sl-btn-export:hover { border-color: var(--accent); color: var(--accent); }


  /* ── ADDED: Order Now button in alert footer ── */
  .sl-btn-order-now {
    display: flex; align-items: center; gap: 6px;
    padding: 9px 18px; border-radius: 9px; border: none;
    background: var(--accent); color: #fff;
    font-size: 0.82rem; font-weight: 700;
    cursor: pointer; font-family: inherit;
    transition: background 0.13s;
    box-shadow: 0 3px 10px rgba(42,96,73,0.22);
  }
  .sl-btn-order-now:hover { background: var(--accent-dark); }


  /* ── ADDED: Add to Cart button in table actions ── */
  .sl-btn-cart {
    display: flex; align-items: center; gap: 5px;
    padding: 6px 11px; border-radius: 7px;
    font-size: 0.73rem; font-weight: 600;
    cursor: pointer; border: none; font-family: inherit;
    background: var(--amber-light); color: var(--amber);
    transition: opacity 0.12s;
  }
  .sl-btn-cart:hover { opacity: 0.75; }


  /* Delete dialog */
  .sl-del-modal {
    background: var(--card); border-radius: 16px; padding: 32px 26px;
    width: 390px; text-align: center;
    box-shadow: 0 20px 60px rgba(0,0,0,0.16);
  }
  .sl-del-icon {
    width: 52px; height: 52px; border-radius: 50%;
    background: var(--red-light); display: flex; align-items: center; justify-content: center;
    margin: 0 auto 14px; color: var(--red);
  }
  .sl-del-title { font-size: 1rem; font-weight: 800; color: var(--text); margin-bottom: 8px; }
  .sl-del-body  { font-size: 0.83rem; color: var(--muted); margin-bottom: 22px; line-height: 1.5; }
  .sl-del-body strong { color: var(--accent); }
  .sl-btn-del-confirm {
    padding: 9px 22px; border: none; border-radius: 9px;
    background: var(--red); color: #fff; font-weight: 700; font-size: 0.84rem;
    cursor: pointer; font-family: inherit;
  }
  .sl-btn-del-confirm:hover { opacity: 0.85; }


  /* Toast */
  .sl-toast {
    position: fixed; bottom: 26px; right: 26px;
    background: var(--accent); color: #fff;
    padding: 12px 20px; border-radius: 10px; font-size: 0.83rem; font-weight: 600;
    z-index: 300; display: flex; align-items: center; gap: 8px;
    box-shadow: 0 6px 20px rgba(42,96,73,0.28);
    animation: sl-slidein 0.22s ease;
  }
  .sl-toast.err { background: var(--red); }
  @keyframes sl-slidein { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:translateY(0); } }
  @keyframes sl-spin { to { transform: rotate(360deg); } }
  .sl-spin { animation: sl-spin 0.7s linear infinite; display: inline-flex; }


  @media (max-width: 900px) {
    .sl-body { padding: 20px 16px; }
    .sl-stats { grid-template-columns: 1fr; }
    .sl-form-grid-2, .sl-form-grid-3 { grid-template-columns: 1fr; }
  }
`;


// ── Field helpers ─────────────────────────────────────────────────────────────
function Field({ label, k, type = "text", placeholder = "", required, form, setForm, errors, setErrors }) {
  return (
    <div className={`sl-field${errors[k] ? " error" : ""}`}>
      <label>{label}{required && <span>*</span>}</label>
      <input type={type} value={form[k]} placeholder={placeholder}
        onChange={e => { setForm(f => ({ ...f, [k]: e.target.value })); if (errors[k]) setErrors(er => ({ ...er, [k]: null })); }}
      />
      {errors[k] && <div className="sl-field-err">{errors[k]}</div>}
    </div>
  );
}
function SelectField({ label, k, options, required, form, setForm }) {
  return (
    <div className="sl-field">
      <label>{label}{required && <span>*</span>}</label>
      <select value={form[k]} onChange={e => setForm(f => ({ ...f, [k]: e.target.value }))}>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
}


// ── Stock Form Modal ──────────────────────────────────────────────────────────
function StockModal({ initial, onSave, onClose }) {
  const [form, setForm] = useState(initial ? { ...initial } : { ...EMPTY_FORM });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);


  const validate = () => {
    const e = {};
    if (!form.medicineName?.trim()) e.medicineName = "Required";
    if (!form.stockQty || isNaN(form.stockQty)) e.stockQty = "Required";
    if (!form.maxStock || isNaN(form.maxStock)) e.maxStock = "Required";
    if (!form.expiryDate?.trim()) e.expiryDate = "Required";
    if (!form.batchNumber?.trim()) e.batchNumber = "Required";
    return e;
  };


  const handleSave = async () => {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setSaving(true);
    await onSave({ ...form, stockQty: +form.stockQty, maxStock: +form.maxStock });
    setSaving(false);
  };


  const fp = { form, setForm, errors, setErrors };


  return (
    <>
      <div className="sl-overlay" onClick={onClose} />
      <div className="sl-modal-wrap">
        <div className="sl-modal">
          <div className="sl-modal-head">
            <div>
              <h2>{initial ? "Edit Stock Entry" : "Add Stock Entry"}</h2>
              <p>{initial ? "Update medicine stock details" : "Record a new medicine in the stock ledger"}</p>
            </div>
            <button className="sl-modal-close" onClick={onClose}>{Ic.close}</button>
          </div>


          <div className="sl-modal-body">
            {/* Medicine Info */}
            <div className="sl-section-gap">
              <div className="sl-section-label"><span className="sl-section-bar" />Medicine Details</div>
              <div className="sl-form-grid-2">
                <Field label="Medicine Name" k="medicineName" placeholder="e.g. Paracetamol 500mg" required {...fp} />
                <SelectField label="Category" k="category" options={CATEGORIES} required form={form} setForm={setForm} />
                <Field label="Batch Number" k="batchNumber" placeholder="e.g. BT-20240115" required {...fp} />
                <Field label="Expiry Date" k="expiryDate" type="date" required {...fp} />
              </div>
            </div>


            {/* Stock Levels */}
            <div className="sl-section-gap">
              <div className="sl-section-label"><span className="sl-section-bar" />Stock Levels</div>
              <div className="sl-form-grid-2">
                <Field label="Current Stock Qty" k="stockQty" type="number" placeholder="0" required {...fp} />
                <Field label="Max Stock Capacity" k="maxStock" type="number" placeholder="0" required {...fp} />
              </div>
            </div>


            {/* Prescription */}
            <div className="sl-section-gap">
              <div className="sl-section-label"><span className="sl-section-bar" />Dispensing Info</div>
              <div
                className={`sl-toggle-wrap${form.prescriptionRequired ? " checked" : ""}`}
                onClick={() => setForm(f => ({ ...f, prescriptionRequired: !f.prescriptionRequired }))}
              >
                <div className={`sl-toggle${form.prescriptionRequired ? " on" : ""}`} />
                <div>
                  <div className="sl-toggle-label">Prescription Required (Rx)</div>
                  <div className="sl-toggle-sub">Enable if this medicine requires a doctor's prescription</div>
                </div>
              </div>
            </div>
          </div>


          <div className="sl-modal-footer">
            <button className="sl-btn-cancel" onClick={onClose}>Cancel</button>
            <button className="sl-btn-save" onClick={handleSave} disabled={saving}>
              {saving ? <span className="sl-spin">{Ic.spin}</span> : Ic.check}
              {saving ? "Saving…" : initial ? "Update Entry" : "Add to Ledger"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}


// ── Alert List Modal ──────────────────────────────────────────────────────────
function AlertModal({ type, items, onClose, onOrderNow }) {
  const isLow = type === "low";
  const title = isLow ? "Low Stock Medicines" : "Expiring Soon";
  const sub = isLow
    ? `${items.length} medicines below 25% of maximum stock`
    : `${items.length} medicines expiring within 90 days`;


  const exportCSV = () => {
    const header = isLow
      ? "Medicine,Category,Stock Qty,Max Stock,% Remaining"
      : "Medicine,Category,Batch,Expiry Date,Days Left";
    const rows = items.map(m => isLow
      ? `${m.medicineName},${m.category},${m.stockQty},${m.maxStock},${stockPercent(m.stockQty, m.maxStock)}%`
      : `${m.medicineName},${m.category},${m.batchNumber},${m.expiryDate},${daysUntilExpiry(m.expiryDate)}`
    );
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${isLow ? "low-stock" : "expiring-soon"}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };


  return (
    <>
      <div className="sl-overlay" onClick={onClose} />
      <div className="sl-modal-wrap">
        <div className="sl-alert-modal">
          <div className={`sl-alert-head ${isLow ? "amber" : "red"}`}>
            <div>
              <h3 className="sl-alert-title">{isLow ? "⚠️" : "⏰"} {title}</h3>
              <p className="sl-alert-sub">{sub}</p>
            </div>
            <button className="sl-alert-close" onClick={onClose}>{Ic.close}</button>
          </div>


          <div className="sl-alert-list">
            {items.length === 0 ? (
              <div className="sl-alert-empty">✅ All good — nothing to report here!</div>
            ) : items.map((m, i) => (
              <div key={i} className="sl-alert-row">
                <div>
                  <div className="sl-alert-name">{m.medicineName}</div>
                  <div className="sl-alert-cat">{m.category} · Batch: {m.batchNumber || "—"}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  {isLow ? (
                    <>
                      <div className={`sl-alert-val amber`}>{m.stockQty} / {m.maxStock} units</div>
                      <div className="sl-alert-val-sub">{stockPercent(m.stockQty, m.maxStock)}% remaining</div>
                    </>
                  ) : (
                    <>
                      <div className={`sl-alert-val ${isExpired(m) ? "red" : "amber"}`}>
                        {isExpired(m) ? "EXPIRED" : `${daysUntilExpiry(m.expiryDate)} days left`}
                      </div>
                      <div className="sl-alert-val-sub">{formatDate(m.expiryDate)}</div>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>


          <div className="sl-alert-footer">
            <span className="sl-alert-count"><strong>{items.length}</strong> item{items.length !== 1 ? "s" : ""}</span>
            <div style={{ display: "flex", gap: 8 }}>
              <button className="sl-btn-export" onClick={exportCSV}>{Ic.download} Export CSV</button>
              {/* ── ADDED: Order Now — only shown on low-stock list with items ── */}
              {isLow && items.length > 0 && (
                <button className="sl-btn-order-now" onClick={() => onOrderNow(items)}>
                  {Ic.cart} Order Now
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}


// ── Delete Confirm ────────────────────────────────────────────────────────────
function DeleteConfirm({ name, onConfirm, onCancel, loading }) {
  return (
    <>
      <div className="sl-overlay" onClick={onCancel} />
      <div className="sl-modal-wrap">
        <div className="sl-del-modal">
          <div className="sl-del-icon">{Ic.trash}</div>
          <div className="sl-del-title">Remove Stock Entry?</div>
          <div className="sl-del-body"><strong>{name}</strong> will be permanently removed from the stock ledger.</div>
          <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
            <button className="sl-btn-cancel" onClick={onCancel}>Cancel</button>
            <button className="sl-btn-del-confirm" onClick={onConfirm} disabled={loading}>
              {loading ? "Removing…" : "Remove"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}


// ── Toast ────────────────────────────────────────────────────────────────────
function Toast({ msg, type }) {
  return <div className={`sl-toast${type === "err" ? " err" : ""}`}>{type === "err" ? "✗" : "✓"} {msg}</div>;
}


// ── Stock Bar ────────────────────────────────────────────────────────────────
function StockBar({ qty, max }) {
  const pct = stockPercent(qty, max);
  const low = pct <= 25;
  const mid = pct <= 60;
  const barColor = low ? "var(--red)" : mid ? "var(--amber)" : "var(--accent)";
  const qtyColor = low ? "var(--red)" : mid ? "var(--amber)" : "var(--accent)";
  return (
    <div className="sl-stock-wrap">
      <div className="sl-stock-nums">
        <span className="sl-stock-qty" style={{ color: qtyColor }}>{qty}</span>
        <span className="sl-stock-max">/ {max}</span>
      </div>
      <div className="sl-bar-track">
        <div className="sl-bar-fill" style={{ width: `${pct}%`, background: barColor }} />
      </div>
    </div>
  );
}


// ── Main Component ────────────────────────────────────────────────────────────
export default function StockLedger() {
  const [stock, setStock] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [catFilter, setCat] = useState("All");
  const [statusFilter, setStatus] = useState("All");


  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [deleteTarget, setDelete] = useState(null);
  const [delLoading, setDelLoading] = useState(false);
  const [alertType, setAlertType] = useState(null); // "low" | "expiry"
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);


  const showToast = (msg, type = "ok") => {
    clearTimeout(toastTimer.current);
    setToast({ msg, type });
    toastTimer.current = setTimeout(() => setToast(null), 3000);
  };


  // ── Real-time stock listener ─────────────────────────────────────────────
  useEffect(() => {
    const stockRef = ref(_rtdb, 'stock');
    const unsub = onValue(stockRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        setStock(Object.entries(data).map(([key, val]) => ({ ...val, _key: key })));
      } else {
        setStock([]);
      }
      setLoading(false);
    }, (err) => {
      showToast('Failed to load from Firebase', 'err');
      setLoading(false);
    });
    return () => unsub(); // cleanup on unmount
  }, []);



  const filtered = stock
    .filter(m => catFilter === "All" || m.category === catFilter)
    .filter(m => {
      if (statusFilter === "Low") return isLowStock(m);
      if (statusFilter === "Expiring") return isExpiringSoon(m) || isExpired(m);
      if (statusFilter === "Rx") return m.prescriptionRequired;
      return true;
    })
    .filter(m => {
      const q = search.toLowerCase();
      return (
        m.medicineName?.toLowerCase().includes(q) ||
        m.category?.toLowerCase().includes(q) ||
        m.batchNumber?.toLowerCase().includes(q)
      );
    });


  const lowItems = stock.filter(isLowStock);
  const expiryItems = stock.filter(m => isExpiringSoon(m) || isExpired(m));


  const handleSave = async (form) => {
    try {
      if (editItem) {
        await db.update(editItem._key, form);
        setStock(prev => prev.map(m => m._key === editItem._key ? { ...form, _key: editItem._key } : m));
        // Link to product master when updating
        await linkToProductMaster(form, editItem._key);
        showToast(`${form.medicineName} updated`);
      } else {
        const key = await db.add(form);
        setStock(prev => [...prev, { ...form, _key: key }]);
        // Link to product master when adding new entry
        await linkToProductMaster(form, key);
        showToast(`${form.medicineName} added to ledger`);
      }
      setShowModal(false); setEditItem(null);
    } catch { showToast("Firebase error — try again", "err"); }
  };


  const handleDelete = async () => {
    setDelLoading(true);
    try {
      await db.remove(deleteTarget._key);
      setStock(prev => prev.filter(m => m._key !== deleteTarget._key));
      showToast(`${deleteTarget.medicineName} removed`);
    } catch { showToast("Delete failed", "err"); }
    finally { setDelLoading(false); setDelete(null); }
  };


  const openEdit = (m) => { setEditItem(m); setShowModal(true); };
  const openAdd = () => { setEditItem(null); setShowModal(true); };


  // ── ADDED: write low-stock items to localStorage then navigate to Reorder page ──
  const handleOrderNow = (items) => {
    try {
      localStorage.setItem("hackfusion_pending_reorder", JSON.stringify(items));
    } catch { /* ignore storage errors */ }
    // Navigate to the Reorder page — adjust the path/hash to match your router
    window.location.href = "/reorder";
  };


  return (
    <>
      <style>{styles}</style>
      <div className="sl-root">


        {/* Modals */}
        {showModal && <StockModal initial={editItem} onSave={handleSave} onClose={() => { setShowModal(false); setEditItem(null); }} />}
        {deleteTarget && <DeleteConfirm name={deleteTarget.medicineName} onConfirm={handleDelete} onCancel={() => setDelete(null)} loading={delLoading} />}
        {alertType && <AlertModal type={alertType} items={alertType === "low" ? lowItems : expiryItems} onClose={() => setAlertType(null)} onOrderNow={handleOrderNow} />}
        {toast && <Toast msg={toast.msg} type={toast.type} />}


        <div className="sl-body">


          {/* Top */}
          <div className="sl-page-top">
            <div>
              <div className="sl-brand-badge">HACKFUSIONRX</div>
              <h1 className="sl-page-title">Stock Ledger</h1>
              <p className="sl-page-sub">Real-time medicine inventory from Firebase · track stock levels, expiry & dispensing</p>
            </div>
            <button className="sl-btn-add" onClick={openAdd}>{Ic.plus} Add Medicine</button>
          </div>


          {/* Stat cards */}
          <div className="sl-stats">


            {/* Total Items */}
            <div className="sl-stat-card accent">
              <div className="sl-stat-val">
                {loading ? <span className="sl-spin" style={{ color: "var(--accent)" }}>{Ic.spin}</span> : stock.length}
              </div>
              <div className="sl-stat-label">Total Items in Stock</div>
              <div className="sl-stat-icon">{Ic.box}</div>
            </div>


            {/* Low Stock */}
            <div className="sl-stat-card amber">
              <div className="sl-stat-val">
                {loading ? <span className="sl-spin" style={{ color: "var(--amber)" }}>{Ic.spin}</span> : lowItems.length}
              </div>
              <div className="sl-stat-label">Low Stock Medicines</div>
              <button className="sl-stat-action" onClick={() => setAlertType("low")}>
                {Ic.list} View Low Stock List
              </button>
              <div className="sl-stat-icon">{Ic.warn}</div>
            </div>


            {/* Expiring Soon */}
            <div className="sl-stat-card red">
              <div className="sl-stat-val">
                {loading ? <span className="sl-spin" style={{ color: "var(--red)" }}>{Ic.spin}</span> : expiryItems.length}
              </div>
              <div className="sl-stat-label">Expiring / Expired</div>
              <button className="sl-stat-action" onClick={() => setAlertType("expiry")}>
                {Ic.clock} View Expiry List
              </button>
              <div className="sl-stat-icon">{Ic.clock}</div>
            </div>


          </div>


          {/* Filters */}
          <div className="sl-filters">
            <div className="sl-search-wrap">
              <span className="sl-search-icon">{Ic.search}</span>
              <input className="sl-search-input" value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search medicine, batch…" />
            </div>


            <span className="sl-filter-label">Category</span>
            {["All", "Tablet", "Capsule", "Syrup", "Injection"].map(c => (
              <button key={c} className={`sl-chip${catFilter === c ? " active" : ""}`} onClick={() => setCat(c)}>{c}</button>
            ))}


            <span className="sl-filter-label" style={{ marginLeft: "auto" }}>Status</span>
            <button className={`sl-chip${statusFilter === "All" ? " active" : ""}`} onClick={() => setStatus("All")}>All</button>
            <button className={`sl-chip${statusFilter === "Low" ? " warn-active" : ""}`} onClick={() => setStatus("Low")}>⚠ Low Stock</button>
            <button className={`sl-chip${statusFilter === "Expiring" ? " red-active" : ""}`} onClick={() => setStatus("Expiring")}>⏰ Expiring</button>
            <button className={`sl-chip${statusFilter === "Rx" ? " active" : ""}`} onClick={() => setStatus("Rx")}>Rx Only</button>


            <span className="sl-count"><strong>{filtered.length}</strong> records</span>
          </div>


          {/* Table */}
          <div className="sl-table-wrap">
            <table className="sl-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Medicine Name</th>
                  <th>Category</th>
                  <th>Stock Quantity</th>
                  <th>Expiry Date</th>
                  <th>Batch Number</th>
                  <th className="center">Prescription</th>
                  <th className="center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={8}>
                    <div className="sl-state">
                      <div style={{ display: "flex", justifyContent: "center", marginBottom: 10 }}>
                        <span className="sl-spin" style={{ color: "var(--accent)" }}>{Ic.spin}</span>
                      </div>
                      <p>Loading stock data from Firebase…</p>
                    </div>
                  </td></tr>
                ) : filtered.length === 0 ? (
                  <tr><td colSpan={8}>
                    <div className="sl-state">
                      <div className="sl-state-icon">📦</div>
                      <p>{stock.length === 0 ? "No stock entries yet." : "No items match your filters."}</p>
                      <button className="sl-btn-add" style={{ margin: "0 auto" }} onClick={openAdd}>{Ic.plus} Add Medicine</button>
                    </div>
                  </td></tr>
                ) : (
                  filtered.map((m, idx) => {
                    const low = isLowStock(m);
                    const exp = isExpired(m);
                    const soon = isExpiringSoon(m);
                    const days = daysUntilExpiry(m.expiryDate);


                    let expiryClass = "sl-expiry-ok";
                    let expiryNote = days !== null ? `${days} days left` : "";
                    if (exp) { expiryClass = "sl-expiry-dead"; expiryNote = "EXPIRED"; }
                    else if (soon) { expiryClass = "sl-expiry-warn"; }


                    return (
                      <tr key={m._key || idx} className={exp ? "expired" : low ? "low-stock" : ""}>
                        <td style={{ fontSize: "0.77rem", color: "var(--muted)", fontWeight: 500 }}>{idx + 1}</td>


                        {/* Name */}
                        <td>
                          <div className="sl-med-name">{m.medicineName}</div>
                          {(low || exp || soon) && (
                            <div style={{ marginTop: 4, display: "flex", gap: 4, flexWrap: "wrap" }}>
                              {low && <span style={{ fontSize: "0.65rem", fontWeight: 700, color: "var(--amber)", background: "var(--amber-light)", padding: "1px 7px", borderRadius: 20 }}>⚠ Low Stock</span>}
                              {exp && <span style={{ fontSize: "0.65rem", fontWeight: 700, color: "var(--red)", background: "var(--red-light)", padding: "1px 7px", borderRadius: 20 }}>Expired</span>}
                              {!exp && soon && <span style={{ fontSize: "0.65rem", fontWeight: 700, color: "var(--red)", background: "var(--red-light)", padding: "1px 7px", borderRadius: 20 }}>Expiring Soon</span>}
                            </div>
                          )}
                        </td>


                        {/* Category */}
                        <td><span className="sl-badge sl-cat-badge">{m.category}</span></td>


                        {/* Stock */}
                        <td><StockBar qty={m.stockQty} max={m.maxStock} /></td>


                        {/* Expiry */}
                        <td>
                          <div className={expiryClass}>{formatDate(m.expiryDate)}</div>
                          {expiryNote && <div className="sl-expiry-sub">{expiryNote}</div>}
                        </td>


                        {/* Batch */}
                        <td><div className="sl-med-batch" style={{ fontSize: "0.8rem", fontFamily: "monospace", color: "var(--text)" }}>{m.batchNumber || "—"}</div></td>


                        {/* Rx */}
                        <td style={{ textAlign: "center" }}>
                          {m.prescriptionRequired
                            ? <span className="sl-badge sl-rx-badge">{Ic.rx} Rx</span>
                            : <span className="sl-badge sl-otc-badge">OTC</span>
                          }
                        </td>


                        {/* Actions */}
                        <td>
                          <div className="sl-actions">
                            <button className="sl-btn-edit" onClick={() => openEdit(m)}>{Ic.edit} Edit</button>
                            <button className="sl-btn-del" onClick={() => setDelete(m)}>{Ic.trash}</button>
                            {/* ── ADDED: Add to Cart — sends single item to Reorder page via localStorage ── */}
                            <button className="sl-btn-cart" onClick={() => handleOrderNow([m])}>{Ic.cart} Add to Cart</button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>


        </div>
      </div>
    </>
  );
}


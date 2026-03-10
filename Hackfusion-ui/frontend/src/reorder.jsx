import { useState, useEffect, useRef } from "react";

// ── Firebase ──────────────────────────────────────────────────────────────────
const FIREBASE_URL = "https://agentic-ai-499ab-default-rtdb.firebaseio.com";
const db = {
  async getStock() {
    try {
      const r = await fetch(`${FIREBASE_URL}/stock.json`);
      const data = await r.json();
      if (!data) return [];
      return Object.entries(data).map(([key, val]) => ({ ...val, _key: key }));
    } catch { return []; }
  },
  async saveOrder(order) {
    const r = await fetch(`${FIREBASE_URL}/reorders.json`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(order),
    });
    return (await r.json()).name;
  },
};



// ── Helpers ───────────────────────────────────────────────────────────────────
const getDaysLeft = (qty, daily) => (!daily || +daily === 0) ? 999 : Math.floor(+qty / +daily);
const isLowStock = (item) => +item.stockQty <= +item.maxStock * 0.25;
const stockPct = (qty, max) => !max ? 0 : Math.min(100, Math.round((+qty / +max) * 100));
const fmt = (n) => `₹${(+n).toLocaleString("en-IN")}`;
const fmtDate = (d) => d ? new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—";
const todayStr = () => new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" });
const makePO = () => `PO-${Date.now().toString().slice(-8)}`;

const urgency = (days) => {
  if (days <= 1) return { label: "Critical", color: "var(--red)", bg: "var(--red-light)", dot: "var(--red)" };
  if (days <= 3) return { label: "Urgent", color: "#b45309", bg: "#fef3c7", dot: "#d97706" };
  if (days <= 7) return { label: "Low", color: "var(--amber)", bg: "var(--amber-light)", dot: "var(--amber)" };
  return { label: "Moderate", color: "var(--accent)", bg: "var(--accent-light)", dot: "var(--accent)" };
};

// ── Icons ─────────────────────────────────────────────────────────────────────
const Ic = {
  plus: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>,
  minus: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="5" y1="12" x2="19" y2="12" /></svg>,
  search: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>,
  cart: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" /><path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6" /></svg>,
  close: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>,
  check: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12" /></svg>,
  spin: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M21 12a9 9 0 11-6.219-8.56" /></svg>,
  print: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="6 9 6 2 18 2 18 9" /><path d="M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2" /><rect x="6" y="14" width="12" height="8" /></svg>,
  eye: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>,
  edit: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>,
  trash: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14H6L5 6" /><path d="M10 11v6M14 11v6" /><path d="M9 6V4h6v2" /></svg>,
  warn: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" /></svg>,
  bill: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /><polyline points="10 9 9 9 8 9" /></svg>,
  pdf: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" /><polyline points="14 2 14 8 20 8" /><path d="M9 15v-4" /><path d="M12 15v-6" /><path d="M15 15v-2" /></svg>,
  box: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 002 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z" /></svg>,
};

// ── CSS ───────────────────────────────────────────────────────────────────────
const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap');
  :root{--bg:#f5f7f5;--card:#ffffff;--border:#e4ece7;--text:#1a2e25;--muted:#7a9688;--accent:#2a6049;--accent-dark:#1c4232;--accent-light:#eaf2ed;--red:#e05c5c;--amber:#c97c2a;--amber-light:#fdf3e8;--red-light:#fde8e8;--section-bg:#f0f5f2;}
  *{box-sizing:border-box;margin:0;padding:0;}
  .ro-root{font-family:'Inter',sans-serif;background:var(--bg);min-height:100vh;color:var(--text);display:flex;}
  .ro-main{flex:1;padding:32px 36px;min-width:0;}
  .ro-brand-badge{display:inline-block;font-size:0.67rem;font-weight:600;letter-spacing:0.8px;color:var(--accent);background:var(--accent-light);border:1px solid var(--border);border-radius:20px;padding:3px 10px;margin-bottom:10px;}
  .ro-page-title{font-size:1.75rem;font-weight:800;color:var(--text);line-height:1.2;}
  .ro-page-sub{font-size:0.82rem;color:var(--muted);margin-top:5px;}
  .ro-page-top{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:28px;}
  .ro-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:24px;}
  .ro-stat-card{background:var(--card);border:1.5px solid var(--border);border-radius:16px;padding:20px 22px;position:relative;overflow:hidden;transition:box-shadow 0.15s;}
  .ro-stat-card:hover{box-shadow:0 4px 14px rgba(0,0,0,0.07);}
  .ro-stat-card.green{border-color:var(--accent);}
  .ro-stat-card.amber{border-color:var(--amber);}
  .ro-stat-card.red{border-color:var(--red);}
  .ro-stat-val{font-size:2rem;font-weight:800;line-height:1;margin-bottom:5px;}
  .ro-stat-card.green .ro-stat-val{color:var(--accent);}
  .ro-stat-card.amber .ro-stat-val{color:var(--amber);}
  .ro-stat-card.red .ro-stat-val{color:var(--red);}
  .ro-stat-label{font-size:0.69rem;font-weight:700;text-transform:uppercase;letter-spacing:0.6px;color:var(--muted);}
  .ro-stat-sub{font-size:0.71rem;color:var(--muted);margin-top:3px;}
  .ro-stat-bg-icon{position:absolute;right:14px;top:50%;transform:translateY(-50%);opacity:0.06;}
  .ro-filters{background:var(--card);border:1px solid var(--border);border-radius:14px;padding:12px 18px;margin-bottom:16px;display:flex;align-items:center;gap:10px;flex-wrap:wrap;}
  .ro-search-wrap{position:relative;flex:1;min-width:180px;max-width:300px;}
  .ro-search-icon{position:absolute;left:10px;top:50%;transform:translateY(-50%);color:var(--muted);display:flex;}
  .ro-search-input{width:100%;padding:8px 12px 8px 32px;border:1px solid var(--border);border-radius:9px;font-size:0.83rem;outline:none;font-family:inherit;background:var(--bg);color:var(--text);transition:border-color 0.15s;}
  .ro-search-input:focus{border-color:var(--accent);background:#fff;}
  .ro-search-input::placeholder{color:var(--muted);}
  .ro-filter-label{font-size:0.69rem;color:var(--muted);font-weight:700;text-transform:uppercase;letter-spacing:0.4px;white-space:nowrap;}
  .ro-chip{padding:5px 12px;border-radius:8px;font-size:0.73rem;font-weight:600;cursor:pointer;border:1px solid var(--border);background:var(--bg);color:var(--muted);font-family:inherit;transition:all 0.12s;white-space:nowrap;}
  .ro-chip:hover{border-color:var(--accent);color:var(--accent);}
  .ro-chip.active{background:var(--accent);color:#fff;border-color:var(--accent);}
  .ro-sort{padding:7px 12px;border:1px solid var(--border);border-radius:9px;font-size:0.81rem;color:var(--text);background:#fff;cursor:pointer;outline:none;font-family:inherit;margin-left:auto;}
  .ro-count{font-size:0.77rem;color:var(--muted);white-space:nowrap;}
  .ro-count strong{color:var(--accent);}
  .ro-table-wrap{background:var(--card);border-radius:16px;border:1px solid var(--border);overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,0.04);}
  .ro-table{width:100%;border-collapse:collapse;}
  .ro-table thead tr{background:var(--section-bg);border-bottom:1.5px solid var(--border);}
  .ro-table th{padding:11px 13px;font-size:0.67rem;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:0.6px;white-space:nowrap;text-align:left;}
  .ro-table th.center{text-align:center;}
  .ro-table td{padding:13px 13px;border-bottom:1px solid #f5f7f5;vertical-align:middle;}
  .ro-table tbody tr{transition:background 0.1s;}
  .ro-table tbody tr:hover{background:var(--accent-light);}
  .ro-table tbody tr:last-child td{border-bottom:none;}
  .ro-prod-name{font-weight:700;font-size:0.87rem;color:var(--text);}
  .ro-prod-sup{font-size:0.71rem;color:var(--muted);margin-top:2px;}
  .ro-badge{display:inline-block;padding:3px 9px;border-radius:20px;font-size:0.69rem;font-weight:700;}
  .ro-cat-badge{background:var(--accent-light);color:var(--accent);}
  .ro-stock-qty{font-size:0.95rem;font-weight:800;}
  .ro-stock-max{font-size:0.71rem;color:var(--muted);margin-left:2px;}
  .ro-stock-sub{font-size:0.68rem;color:var(--muted);margin-top:1px;}
  .ro-bar-track{height:5px;background:var(--section-bg);border-radius:3px;overflow:hidden;margin-top:5px;}
  .ro-bar-fill{height:100%;border-radius:3px;transition:width 0.3s;}
  .ro-days-wrap{display:flex;align-items:center;gap:8px;}
  .ro-days-track{flex:1;height:5px;background:var(--section-bg);border-radius:3px;overflow:hidden;}
  .ro-days-fill{height:100%;border-radius:3px;transition:width 0.3s;}
  .ro-days-val{font-size:0.8rem;font-weight:800;min-width:28px;text-align:right;}
  .ro-days-sub{font-size:0.68rem;color:var(--muted);margin-top:4px;}
  .ro-urgency{display:inline-flex;align-items:center;gap:5px;padding:3px 10px;border-radius:20px;font-size:0.7rem;font-weight:700;}
  .ro-urgency-dot{width:6px;height:6px;border-radius:50%;flex-shrink:0;}
  .ro-qty-display{display:inline-flex;align-items:center;gap:6px;cursor:pointer;padding:4px 10px;border:1px dashed var(--border);border-radius:7px;font-size:0.84rem;color:var(--text);transition:border-color 0.13s;}
  .ro-qty-display:hover{border-color:var(--accent);}
  .ro-qty-input{width:60px;padding:5px 8px;border:1px solid var(--accent);border-radius:7px;font-size:0.84rem;text-align:center;outline:none;font-family:inherit;color:var(--text);}
  .ro-actions{display:flex;gap:5px;justify-content:center;flex-wrap:wrap;}
  .ro-btn{display:inline-flex;align-items:center;gap:4px;padding:5px 10px;border-radius:7px;font-size:0.72rem;font-weight:600;cursor:pointer;border:1px solid transparent;font-family:inherit;transition:opacity 0.12s,transform 0.1s;white-space:nowrap;}
  .ro-btn:hover{opacity:0.78;transform:translateY(-1px);}
  .ro-btn:active{transform:translateY(0);}
  .ro-btn.cart-add{background:var(--accent-light);color:var(--accent);border-color:var(--border);}
  .ro-btn.cart-in{background:var(--accent);color:#fff;border-color:var(--accent);}
  .ro-btn.view-btn{background:var(--section-bg);color:var(--muted);border-color:var(--border);}
  .ro-btn.mark-done{background:#e8f5e9;color:#2e7d32;border-color:#a5d6a7;}
  .ro-btn.del{background:var(--red-light);color:var(--red);border-color:var(--border);}
  .ro-btn.save-qty{background:var(--accent);color:#fff;border-color:var(--accent);padding:5px 9px;}
  .ro-btn.order-btn{background:var(--amber-light);color:var(--amber);border-color:var(--border);}
  .ro-ordered-wrap{margin-top:28px;}
  .ro-ordered-head{font-size:0.88rem;font-weight:700;color:var(--accent);margin-bottom:12px;display:flex;align-items:center;gap:7px;}
  .ro-ordered-table-wrap{background:var(--card);border-radius:14px;border:1.5px solid var(--border);overflow:hidden;}
  /* Cart */
  .ro-cart{width:292px;flex-shrink:0;background:var(--card);border-left:1px solid var(--border);min-height:100vh;padding:24px 18px;display:flex;flex-direction:column;gap:14px;position:sticky;top:0;max-height:100vh;overflow:auto;}
  .ro-cart-title{font-size:0.95rem;font-weight:800;color:var(--text);}
  .ro-cart-sub{font-size:0.71rem;color:var(--muted);margin-top:2px;}
  .ro-cart-divider{border:none;border-top:1px solid var(--border);margin:0;}
  .ro-cart-item{background:var(--section-bg);border-radius:10px;padding:11px 13px;border:1px solid var(--border);}
  .ro-cart-item-name{font-size:0.82rem;font-weight:700;color:var(--text);line-height:1.3;}
  .ro-cart-item-sup{font-size:0.69rem;color:var(--muted);margin:2px 0 8px;}
  .ro-stepper{display:flex;align-items:center;gap:5px;}
  .ro-step-btn{width:22px;height:22px;border-radius:6px;border:1px solid var(--border);background:var(--card);cursor:pointer;display:flex;align-items:center;justify-content:center;color:var(--text);transition:background 0.12s;}
  .ro-step-btn:hover{background:var(--accent-light);border-color:var(--accent);}
  .ro-step-val{font-size:0.84rem;font-weight:700;min-width:24px;text-align:center;color:var(--text);}
  .ro-step-unit{font-size:0.67rem;color:var(--muted);}
  .ro-cart-price{font-size:0.83rem;font-weight:800;color:var(--accent);}
  .ro-cart-remove{background:none;border:none;cursor:pointer;color:var(--muted);display:flex;padding:0;}
  .ro-cart-remove:hover{color:var(--red);}
  .ro-cart-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:160px;color:var(--muted);gap:7px;text-align:center;}
  .ro-cart-empty p{font-size:0.81rem;}
  .ro-cart-empty span{font-size:0.71rem;}
  .ro-cart-total{display:flex;justify-content:space-between;align-items:center;padding-top:10px;border-top:1px solid var(--border);}
  .ro-cart-total-label{font-size:0.8rem;color:var(--muted);font-weight:500;}
  .ro-cart-total-val{font-size:1.05rem;font-weight:800;color:var(--accent);}
  .ro-btn-gen{display:flex;align-items:center;justify-content:center;gap:7px;width:100%;padding:11px 16px;border:none;border-radius:10px;background:var(--accent);color:#fff;font-weight:700;font-size:0.84rem;cursor:pointer;font-family:inherit;transition:background 0.14s;}
  .ro-btn-gen:hover{background:var(--accent-dark);}
  /* Overlay / Modals */
  .ro-overlay{position:fixed;inset:0;background:rgba(0,0,0,0.38);backdrop-filter:blur(4px);z-index:200;}
  .ro-modal-wrap{position:fixed;inset:0;z-index:201;display:flex;align-items:center;justify-content:center;padding:20px;}
  /* Detail modal */
  .ro-detail-modal{background:var(--card);border-radius:20px;width:100%;max-width:420px;box-shadow:0 28px 70px rgba(0,0,0,0.16);border:1px solid var(--border);}
  .ro-detail-head{background:linear-gradient(135deg,var(--accent-dark),var(--accent));padding:20px 24px;border-radius:19px 19px 0 0;display:flex;justify-content:space-between;align-items:flex-start;}
  .ro-detail-title{font-size:1.05rem;font-weight:700;color:#fff;margin:0;}
  .ro-detail-cat{font-size:0.71rem;color:rgba(255,255,255,0.65);margin-top:4px;}
  .ro-detail-close{background:rgba(255,255,255,0.15);border:none;border-radius:8px;padding:7px;cursor:pointer;color:#fff;display:flex;}
  .ro-detail-body{padding:18px 24px;}
  .ro-detail-row{display:flex;justify-content:space-between;align-items:center;padding:9px 0;border-bottom:1px solid var(--section-bg);}
  .ro-detail-row:last-child{border-bottom:none;}
  .ro-detail-key{font-size:0.81rem;color:var(--muted);}
  .ro-detail-val{font-size:0.85rem;font-weight:700;color:var(--text);}
  .ro-detail-rec{margin:14px 24px 20px;background:var(--accent-light);border-radius:10px;padding:11px 13px;font-size:0.8rem;color:var(--accent-dark);line-height:1.5;border:1px solid var(--border);}
  /* Bill modal */
  .ro-bill-modal{background:var(--card);border-radius:20px;width:100%;max-width:880px;max-height:93vh;overflow:auto;box-shadow:0 28px 70px rgba(0,0,0,0.16);border:1px solid var(--border);}
  .ro-bill-modal-head{padding:20px 28px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--border);}
  .ro-bill-modal-title{font-size:1.05rem;font-weight:800;color:var(--text);margin:0;}
  .ro-bill-modal-sub{font-size:0.75rem;color:var(--muted);margin-top:4px;}
  .ro-modal-close{background:var(--section-bg);border:none;border-radius:8px;padding:7px;cursor:pointer;color:var(--muted);display:flex;}
  .ro-modal-close:hover{background:var(--border);}
  /* Supplier tabs */
  .ro-sup-tabs{display:flex;gap:0;border-bottom:1px solid var(--border);overflow-x:auto;padding:0 24px;}
  .ro-sup-tab{padding:10px 18px;font-size:0.78rem;font-weight:600;cursor:pointer;border:none;background:none;font-family:inherit;color:var(--muted);border-bottom:2px solid transparent;transition:all 0.13s;white-space:nowrap;}
  .ro-sup-tab:hover{color:var(--accent);}
  .ro-sup-tab.active{color:var(--accent);border-bottom-color:var(--accent);}
  /* Bill content */
  .ro-bill-content{padding:24px 28px 10px;}
  .ro-bill-header{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px;padding-bottom:18px;border-bottom:2px solid var(--accent-light);}
  .ro-bill-pharmacy-name{font-size:1.2rem;font-weight:800;color:var(--accent-dark);}
  .ro-bill-pharmacy-sub{font-size:0.74rem;color:var(--muted);margin-top:3px;line-height:1.6;}
  .ro-bill-po{text-align:right;}
  .ro-bill-po-label{font-size:0.72rem;color:var(--muted);font-weight:600;text-transform:uppercase;letter-spacing:0.4px;}
  .ro-bill-po-val{font-size:1rem;font-weight:800;color:var(--accent);margin-top:2px;}
  .ro-bill-po-date{font-size:0.72rem;color:var(--muted);margin-top:3px;}
  .ro-bill-sup-info{background:var(--section-bg);border-radius:11px;padding:14px 16px;margin-bottom:18px;display:flex;justify-content:space-between;align-items:flex-start;border:1px solid var(--border);}
  .ro-bill-sup-label{font-size:0.66rem;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:var(--muted);margin-bottom:5px;}
  .ro-bill-sup-name{font-size:0.9rem;font-weight:800;color:var(--text);}
  .ro-bill-sup-contact{font-size:0.74rem;color:var(--muted);margin-top:2px;}
  .ro-bill-table{width:100%;border-collapse:collapse;margin-bottom:6px;}
  .ro-bill-table th{padding:9px 12px;font-size:0.66rem;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:0.5px;background:var(--section-bg);text-align:left;}
  .ro-bill-table th.right{text-align:right;}
  .ro-bill-table td{padding:11px 12px;font-size:0.84rem;border-bottom:1px solid var(--section-bg);}
  .ro-bill-table tr:last-child td{border-bottom:none;}
  .ro-bill-table tbody tr:hover{background:var(--accent-light);}
  .ro-bill-subtotal{border-top:1px solid var(--border)!important;background:var(--section-bg);}
  .ro-bill-subtotal td{padding:10px 12px;font-weight:700;}
  .ro-bill-totals{margin:14px 0;padding:14px 16px;background:var(--section-bg);border-radius:10px;border:1px solid var(--border);}
  .ro-bill-total-row{display:flex;justify-content:space-between;align-items:center;padding:5px 0;font-size:0.84rem;}
  .ro-bill-total-row.grand{border-top:1px solid var(--border);margin-top:6px;padding-top:10px;}
  .ro-bill-total-row.grand .ro-bill-tval{font-size:1.1rem;font-weight:800;color:var(--accent-dark);}
  .ro-bill-total-row.grand .ro-bill-tlabel{font-size:0.88rem;font-weight:700;color:var(--text);}
  .ro-bill-tval{font-weight:700;color:var(--text);}
  .ro-bill-tlabel{color:var(--muted);}
  .ro-bill-sig{margin-top:28px;display:flex;justify-content:space-between;padding-top:16px;border-top:1px dashed var(--border);}
  .ro-bill-sig-block{text-align:center;}
  .ro-bill-sig-line{width:140px;border-bottom:1px solid var(--text);margin-bottom:5px;height:30px;}
  .ro-bill-sig-label{font-size:0.69rem;color:var(--muted);text-transform:uppercase;letter-spacing:0.4px;}
  .ro-bill-footer{padding:14px 28px 22px;display:flex;justify-content:flex-end;gap:10px;border-top:1px solid var(--border);}
  .ro-btn-cancel{padding:9px 18px;border:1px solid var(--border);border-radius:9px;background:var(--bg);color:var(--muted);font-weight:600;font-size:0.83rem;cursor:pointer;font-family:inherit;}
  .ro-btn-cancel:hover{border-color:var(--accent);color:var(--accent);}
  .ro-btn-add-med{display:inline-flex;align-items:center;gap:7px;padding:10px 18px;border-radius:10px;border:1.5px solid var(--accent);background:var(--accent-light);color:var(--accent);font-weight:700;font-size:0.84rem;cursor:pointer;font-family:inherit;transition:all 0.14s;}
  .ro-btn-add-med:hover{background:var(--accent);color:#fff;}
  /* Add medicine modal */
  .ro-add-modal{background:var(--card);border-radius:20px;width:100%;max-width:560px;max-height:92vh;overflow:auto;box-shadow:0 28px 70px rgba(0,0,0,0.16);border:1px solid var(--border);}
  .ro-add-modal-head{padding:20px 26px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--border);}
  .ro-add-modal-title{font-size:1.05rem;font-weight:800;color:var(--text);}
  .ro-add-modal-sub{font-size:0.74rem;color:var(--muted);margin-top:3px;}
  .ro-add-body{padding:22px 26px;display:grid;grid-template-columns:1fr 1fr;gap:16px;}
  .ro-add-body .full{grid-column:1/-1;}
  .ro-field-label{font-size:0.69rem;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:var(--muted);margin-bottom:5px;}
  .ro-field-input{width:100%;padding:9px 12px;border:1px solid var(--border);border-radius:9px;font-size:0.84rem;font-family:inherit;color:var(--text);background:var(--bg);outline:none;transition:border-color 0.14s;}
  .ro-field-input:focus{border-color:var(--accent);background:#fff;}
  .ro-field-input::placeholder{color:var(--muted);}
  .ro-field-select{width:100%;padding:9px 12px;border:1px solid var(--border);border-radius:9px;font-size:0.84rem;font-family:inherit;color:var(--text);background:var(--bg);outline:none;cursor:pointer;}
  .ro-field-select:focus{border-color:var(--accent);}
  .ro-toggle-wrap{display:flex;align-items:center;gap:10px;padding:9px 0;}
  .ro-toggle{position:relative;width:40px;height:22px;flex-shrink:0;}
  .ro-toggle input{opacity:0;width:0;height:0;position:absolute;}
  .ro-toggle-slider{position:absolute;inset:0;background:#d1d5db;border-radius:20px;cursor:pointer;transition:background 0.2s;}
  .ro-toggle-slider:before{content:"";position:absolute;width:16px;height:16px;left:3px;top:3px;background:#fff;border-radius:50%;transition:transform 0.2s;}
  .ro-toggle input:checked+.ro-toggle-slider{background:var(--accent);}
  .ro-toggle input:checked+.ro-toggle-slider:before{transform:translateX(18px);}
  .ro-toggle-label{font-size:0.83rem;color:var(--text);font-weight:500;}
  .ro-add-footer{padding:14px 26px 22px;display:flex;justify-content:flex-end;gap:10px;border-top:1px solid var(--border);}
  .ro-field-hint{font-size:0.68rem;color:var(--muted);margin-top:3px;}
  .ro-btn-print{display:flex;align-items:center;gap:6px;padding:9px 18px;border-radius:9px;border:1px solid var(--accent);background:var(--accent-light);color:var(--accent);font-weight:700;font-size:0.83rem;cursor:pointer;font-family:inherit;}
  .ro-btn-print:hover{background:var(--accent);color:#fff;}
  .ro-btn-pdf{display:flex;align-items:center;gap:6px;padding:9px 18px;border-radius:9px;border:1px solid var(--amber);background:var(--amber-light);color:var(--amber);font-weight:700;font-size:0.83rem;cursor:pointer;font-family:inherit;}
  .ro-btn-pdf:hover{background:var(--amber);color:#fff;}
  .ro-btn-confirm{display:flex;align-items:center;gap:6px;padding:9px 20px;border-radius:9px;border:none;background:var(--accent);color:#fff;font-weight:700;font-size:0.83rem;cursor:pointer;font-family:inherit;}
  .ro-btn-confirm:hover{background:var(--accent-dark);}
  .ro-btn-confirm:disabled{opacity:0.55;cursor:not-allowed;}
  /* state / toast */
  .ro-state{padding:56px 16px;text-align:center;color:var(--muted);}
  .ro-state-icon{font-size:2.4rem;margin-bottom:10px;}
  .ro-state p{font-size:0.87rem;}
  .ro-toast{position:fixed;bottom:26px;right:26px;background:var(--accent);color:#fff;padding:12px 20px;border-radius:10px;font-size:0.82rem;font-weight:600;z-index:400;display:flex;align-items:center;gap:8px;box-shadow:0 6px 20px rgba(42,96,73,0.28);animation:ro-in 0.22s ease;}
  .ro-toast.err{background:var(--red);}
  @keyframes ro-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
  @keyframes ro-spin{to{transform:rotate(360deg)}}
  .ro-spin{animation:ro-spin 0.7s linear infinite;display:inline-flex;}
  /* ── Print styles ── */
  @media print {
    @page { size: A4; margin: 14mm 16mm; }
    html, body { background: #fff !important; }
    body > * { display: none !important; }
    #ro-printable-bill { display: block !important; position: static !important; width: 100% !important; font-family: 'Inter', sans-serif; color: #1a2e25; font-size: 11px; }
    #ro-printable-bill .no-print { display: none !important; }
    .ro-bill-table th, .ro-bill-subtotal, .ro-bill-totals, .ro-bill-sup-info, .ro-bill-content { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  }
  #ro-printable-bill { display: none; }
  @media (max-width:1000px){.ro-main{padding:20px 16px;}.ro-cart{display:none;}.ro-stats{grid-template-columns:1fr 1fr;}}
`;

// ── Small pieces ──────────────────────────────────────────────────────────────
function UrgencyBadge({ days }) {
  const u = urgency(days);
  return <span className="ro-urgency" style={{ background: u.bg, color: u.color }}><span className="ro-urgency-dot" style={{ background: u.dot }} />{u.label}</span>;
}
function DaysBar({ days, avgDaily }) {
  const pct = Math.min((days / 14) * 100, 100);
  const col = days <= 1 ? "var(--red)" : days <= 3 ? "#d97706" : days <= 7 ? "var(--amber)" : "var(--accent)";
  return <div><div className="ro-days-wrap"><div className="ro-days-track"><div className="ro-days-fill" style={{ width: `${pct}%`, background: col }} /></div><span className="ro-days-val" style={{ color: col }}>{days === 999 ? "∞" : `${days}d`}</span></div><div className="ro-days-sub">~{avgDaily} units/day</div></div>;
}
function StockMini({ qty, max }) {
  const pct = stockPct(qty, max);
  const col = pct <= 25 ? "var(--red)" : pct <= 50 ? "var(--amber)" : "var(--accent)";
  return <div><div><span className="ro-stock-qty" style={{ color: col }}>{qty}</span><span className="ro-stock-max">/ {max}</span></div><div className="ro-bar-track"><div className="ro-bar-fill" style={{ width: `${pct}%`, background: col }} /></div><div className="ro-stock-sub">threshold: {Math.round(+max * 0.25)}</div></div>;
}
function Toast({ msg, type }) {
  return <div className={`ro-toast${type === "err" ? " err" : ""}`}>{type === "err" ? "✗" : "✓"} {msg}</div>;
}

// ── Detail Modal ──────────────────────────────────────────────────────────────
function DetailModal({ item, onClose }) {
  const days = getDaysLeft(item.stockQty, item.avgDailySales || 0);
  const suggested = Math.max(+item.maxStock - +item.stockQty, 10);
  return (
    <>
      <div className="ro-overlay" onClick={onClose} />
      <div className="ro-modal-wrap">
        <div className="ro-detail-modal">
          <div className="ro-detail-head">
            <div>
              <div className="ro-detail-title">{item.medicineName}</div>
              <div className="ro-detail-cat">{item.category} · {item.prescriptionRequired ? "Rx Required" : "OTC"} · Batch {item.batchNumber}</div>
            </div>
            <button className="ro-detail-close" onClick={onClose}>{Ic.close}</button>
          </div>
          <div className="ro-detail-body">
            {[
              ["Supplier", item.supplierName || "—"],
              ["Contact", item.supplierContact || "—"],
              ["Current Stock", `${item.stockQty} ${item.unit || "units"}`],
              ["Max Capacity", `${item.maxStock} ${item.unit || "units"}`],
              ["Avg Daily Sales", `${item.avgDailySales || 0} units/day`],
              ["Days Until Zero", days === 999 ? "N/A" : `${days} days`],
              ["Unit Price", +item.unitPrice > 0 ? fmt(item.unitPrice) : "—"],
              ["Expiry Date", fmtDate(item.expiryDate)],
              ["Urgency", null],
            ].map(([k, v]) => (
              <div key={k} className="ro-detail-row">
                <span className="ro-detail-key">{k}</span>
                {k === "Urgency" ? <UrgencyBadge days={days} /> : <span className="ro-detail-val">{v}</span>}
              </div>
            ))}
          </div>
          <div className="ro-detail-rec">
            <strong>Recommendation:</strong> Reorder at least <strong>{suggested} units</strong> to restore full capacity. Currently at <strong>{stockPct(item.stockQty, item.maxStock)}%</strong>.
          </div>
        </div>
      </div>
    </>
  );
}

// ── Bill Modal ────────────────────────────────────────────────────────────────
function BillModal({ cart, allStock, onClose, onConfirmOrder, saving, singleSupplier }) {
  const poRef = useRef(makePO());
  const po = poRef.current;

  const cartItems = cart.map(({ key, qty }) => {
    const item = allStock.find(i => i._key === key);
    if (!item) return null;
    const up = +(item.unitPrice || 0);
    return { ...item, orderQty: qty, unitPrice: up, lineTotal: +(up * qty).toFixed(2) };
  }).filter(Boolean);

  const bySupplier = cartItems.reduce((acc, i) => {
    const s = i.supplierName || "Unknown Supplier";
    if (!acc[s]) acc[s] = [];
    acc[s].push(i); return acc;
  }, {});

  const tabList = singleSupplier ? [singleSupplier] : Object.keys(bySupplier);
  const [activeTab, setActiveTab] = useState(singleSupplier || tabList[0] || "");

  const displayItems = bySupplier[activeTab] || [];
  const subtotal = +displayItems.reduce((s, i) => s + i.lineTotal, 0).toFixed(2);
  const gst = +(subtotal * 0.12).toFixed(2);
  const grandTotal = +(subtotal + gst).toFixed(2);
  const allSubtotal = +cartItems.reduce((s, i) => s + i.lineTotal, 0).toFixed(2);
  const allGst = +(allSubtotal * 0.12).toFixed(2);
  const allGrand = +(allSubtotal + allGst).toFixed(2);
  const supInfo = displayItems[0] || {};

  // Build printable HTML for a single tab
  const buildPrintHTML = (supplier, items) => {
    const sub = +items.reduce((s, i) => s + i.lineTotal, 0).toFixed(2);
    const g = +(sub * 0.12).toFixed(2);
    const tot = +(sub + g).toFixed(2);
    const rows = items.map((item, i) => `
      <tr>
        <td style="padding:9px 11px;border-bottom:1px solid #f0f5f2;">${i + 1}</td>
        <td style="padding:9px 11px;border-bottom:1px solid #f0f5f2;font-weight:700;">${item.medicineName}${item.prescriptionRequired ? '<div style="font-size:10px;color:#3a6fd8">Rx</div>' : ''}</td>
        <td style="padding:9px 11px;border-bottom:1px solid #f0f5f2;">${item.category}</td>
        <td style="padding:9px 11px;border-bottom:1px solid #f0f5f2;font-family:monospace;font-size:11px;">${item.batchNumber || '—'}</td>
        <td style="padding:9px 11px;border-bottom:1px solid #f0f5f2;text-align:right;">${item.orderQty} ${item.unit || 'units'}</td>
        <td style="padding:9px 11px;border-bottom:1px solid #f0f5f2;text-align:right;">${item.unitPrice > 0 ? fmt(item.unitPrice) : '—'}</td>
        <td style="padding:9px 11px;border-bottom:1px solid #f0f5f2;text-align:right;font-weight:700;">${item.unitPrice > 0 ? fmt(item.lineTotal) : '—'}</td>
      </tr>`).join('');
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>PO_${supplier}_${po}</title>
    <style>@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
    *{box-sizing:border-box;margin:0;padding:0;}body{font-family:'Inter',sans-serif;color:#1a2e25;padding:24px;font-size:12px;background:#fff;}
    .header{display:flex;justify-content:space-between;align-items:flex-start;padding-bottom:16px;border-bottom:2px solid #eaf2ed;margin-bottom:18px;}
    .ph-name{font-size:18px;font-weight:800;color:#1c4232;}.ph-sub{font-size:11px;color:#7a9688;line-height:1.6;margin-top:3px;}
    .po-right{text-align:right;}.po-label{font-size:10px;color:#7a9688;font-weight:600;text-transform:uppercase;letter-spacing:0.4px;}
    .po-val{font-size:14px;font-weight:800;color:#2a6049;margin-top:2px;}.po-date{font-size:10px;color:#7a9688;margin-top:2px;}
    .sup-box{background:#f0f5f2;border-radius:8px;padding:12px 14px;margin-bottom:16px;display:flex;justify-content:space-between;border:1px solid #e4ece7;}
    .sup-label{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.4px;color:#7a9688;margin-bottom:4px;}
    .sup-name{font-size:14px;font-weight:800;color:#1a2e25;}.sup-contact{font-size:11px;color:#7a9688;margin-top:2px;}
    table{width:100%;border-collapse:collapse;}
    thead tr{background:#f0f5f2;}th{padding:9px 11px;font-size:10px;font-weight:700;color:#7a9688;text-transform:uppercase;letter-spacing:0.4px;text-align:left;}
    th.right{text-align:right;}
    .sub-row td{background:#f0f5f2;padding:9px 11px;font-weight:700;border-top:1px solid #e4ece7;}
    .totals{margin-top:14px;padding:14px;background:#f0f5f2;border-radius:8px;border:1px solid #e4ece7;}
    .trow{display:flex;justify-content:space-between;padding:4px 0;font-size:12px;}
    .trow.grand{border-top:1px solid #e4ece7;margin-top:6px;padding-top:8px;}
    .trow.grand .tval{font-size:16px;font-weight:800;color:#1c4232;}.trow.grand .tlabel{font-size:13px;font-weight:700;}
    .tval{font-weight:700;}.tlabel{color:#7a9688;}
    .sig{margin-top:32px;display:flex;justify-content:space-between;padding-top:16px;border-top:1px dashed #e4ece7;}
    .sig-block{text-align:center;}.sig-line{width:140px;border-bottom:1px solid #1a2e25;margin-bottom:5px;height:28px;}
    .sig-label{font-size:9px;color:#7a9688;text-transform:uppercase;letter-spacing:0.4px;}
    </style></head><body>
    <div class="header"><div><div class="ph-name">HackFusionRx Pharmacy</div><div class="ph-sub">123, Medical Complex, MG Road, Bangalore – 560001<br>GSTIN: 29ABCDE1234F1Z5 · +91 98765 43210</div></div>
    <div class="po-right"><div class="po-label">Purchase Order</div><div class="po-val">${po}</div><div class="po-date">Date: ${todayStr()}</div></div></div>
    <div class="sup-box"><div><div class="sup-label">Supplier</div><div class="sup-name">${supplier}</div>${supInfo.supplierContact ? `<div class="sup-contact">📞 ${supInfo.supplierContact}</div>` : ''}</div>
    <div style="text-align:right"><div class="sup-label">Deliver To</div><div class="sup-name" style="font-size:12px">HackFusionRx Pharmacy</div><div class="sup-contact">Expected: 3–5 business days</div></div></div>
    <table><thead><tr><th>#</th><th>Medicine</th><th>Category</th><th>Batch</th><th class="right">Qty</th><th class="right">Unit Price</th><th class="right">Amount</th></tr></thead>
    <tbody>${rows}<tr class="sub-row"><td colspan="6" style="text-align:right;color:#7a9688;font-size:11px;">Subtotal</td><td style="text-align:right;color:#2a6049;">${sub > 0 ? fmt(sub) : '—'}</td></tr></tbody></table>
    ${sub > 0 ? `<div class="totals"><div class="trow"><span class="tlabel">Subtotal</span><span class="tval">${fmt(sub)}</span></div><div class="trow"><span class="tlabel">GST (12%)</span><span class="tval">${fmt(g)}</span></div><div class="trow grand"><span class="tlabel">Total Payable</span><span class="tval">${fmt(tot)}</span></div></div>` : ''}
    <div class="sig"><div class="sig-block"><div class="sig-line"></div><div class="sig-label">Prepared By</div></div><div class="sig-block"><div class="sig-line"></div><div class="sig-label">Pharmacist / Manager</div></div><div class="sig-block"><div class="sig-line"></div><div class="sig-label">Supplier Acknowledgement</div></div></div>
    </body></html>`;
  };

  const handlePrint = () => {
    const html = buildPrintHTML(activeTab, displayItems);
    const w = window.open("", "_blank", "width=900,height=700");
    w.document.write(html);
    w.document.close();
    w.onload = () => { w.focus(); w.print(); };
  };

  const handleSavePDF = () => {
    const html = buildPrintHTML(activeTab, displayItems);
    const w = window.open("", "_blank", "width=900,height=700");
    w.document.write(html);
    w.document.close();
    w.onload = () => {
      w.focus();
      // Show print dialog with PDF save option
      setTimeout(() => { w.print(); }, 400);
    };
  };

  return (
    <>
      <div className="ro-overlay" onClick={onClose} />
      <div className="ro-modal-wrap">
        <div className="ro-bill-modal">
          {/* Header */}
          <div className="ro-bill-modal-head">
            <div>
              <div className="ro-bill-modal-title">{singleSupplier ? `Purchase Order · ${singleSupplier}` : "Purchase Order Bill"}</div>
              <div className="ro-bill-modal-sub">{tabList.length} supplier{tabList.length !== 1 ? "s" : ""} · {cartItems.length} item{cartItems.length !== 1 ? "s" : ""} · {po}</div>
            </div>
            <button className="ro-modal-close" onClick={onClose}>{Ic.close}</button>
          </div>

          {/* Tabs */}
          {tabList.length > 1 && (
            <div className="ro-sup-tabs">
              {tabList.map(s => (
                <button key={s} className={`ro-sup-tab${activeTab === s ? " active" : ""}`} onClick={() => setActiveTab(s)}>
                  {s}<span style={{ fontSize: "0.63rem", marginLeft: 4, opacity: 0.7 }}>({bySupplier[s]?.length || 0})</span>
                </button>
              ))}
            </div>
          )}

          {/* Bill body */}
          <div className="ro-bill-content">
            {/* Header row */}
            <div className="ro-bill-header">
              <div>
                <div className="ro-bill-pharmacy-name">HackFusionRx Pharmacy</div>
                <div className="ro-bill-pharmacy-sub">
                  123, Medical Complex, MG Road, Bangalore – 560001<br />
                  GSTIN: 29ABCDE1234F1Z5 &nbsp;·&nbsp; 📞 +91 98765 43210
                </div>
              </div>
              <div className="ro-bill-po">
                <div className="ro-bill-po-label">Purchase Order</div>
                <div className="ro-bill-po-val">{po}</div>
                <div className="ro-bill-po-date">Date: {todayStr()}</div>
              </div>
            </div>

            {/* Supplier info */}
            <div className="ro-bill-sup-info">
              <div>
                <div className="ro-bill-sup-label">Supplier</div>
                <div className="ro-bill-sup-name">{activeTab}</div>
                {supInfo.supplierContact && <div className="ro-bill-sup-contact">📞 {supInfo.supplierContact}</div>}
              </div>
              <div style={{ textAlign: "right" }}>
                <div className="ro-bill-sup-label">Deliver To</div>
                <div className="ro-bill-sup-name" style={{ fontSize: "0.82rem" }}>HackFusionRx Pharmacy</div>
                <div className="ro-bill-sup-contact">Expected: 3–5 business days</div>
              </div>
            </div>

            {/* Items table */}
            <table className="ro-bill-table">
              <thead>
                <tr>
                  <th style={{ width: 28 }}>#</th>
                  <th>Medicine / Product</th>
                  <th>Category</th>
                  <th>Batch</th>
                  <th className="right">Qty</th>
                  <th className="right">Unit Price</th>
                  <th className="right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {displayItems.map((item, i) => (
                  <tr key={item._key}>
                    <td style={{ color: "var(--muted)", fontWeight: 500 }}>{i + 1}</td>
                    <td>
                      <div style={{ fontWeight: 700, color: "var(--text)" }}>{item.medicineName}</div>
                      {item.prescriptionRequired && <div style={{ fontSize: "0.65rem", color: "#3a6fd8", marginTop: 1 }}>Rx Required</div>}
                    </td>
                    <td><span className="ro-badge ro-cat-badge">{item.category}</span></td>
                    <td style={{ fontFamily: "monospace", fontSize: "0.76rem", color: "var(--muted)" }}>{item.batchNumber || "—"}</td>
                    <td style={{ textAlign: "right", fontWeight: 600 }}>{item.orderQty} {item.unit || "units"}</td>
                    <td style={{ textAlign: "right", color: "var(--muted)" }}>{item.unitPrice > 0 ? fmt(item.unitPrice) : "—"}</td>
                    <td style={{ textAlign: "right", fontWeight: 700 }}>{item.unitPrice > 0 ? fmt(item.lineTotal) : "—"}</td>
                  </tr>
                ))}
                <tr className="ro-bill-subtotal">
                  <td colSpan={6} style={{ textAlign: "right", color: "var(--muted)", fontSize: "0.76rem" }}>Subtotal</td>
                  <td style={{ textAlign: "right", color: "var(--accent)" }}>{subtotal > 0 ? fmt(subtotal) : "—"}</td>
                </tr>
              </tbody>
            </table>

            {/* Totals */}
            {subtotal > 0 && (
              <div className="ro-bill-totals">
                <div className="ro-bill-total-row"><span className="ro-bill-tlabel">Subtotal</span><span className="ro-bill-tval">{fmt(subtotal)}</span></div>
                <div className="ro-bill-total-row"><span className="ro-bill-tlabel">GST (12%)</span><span className="ro-bill-tval">{fmt(gst)}</span></div>
                <div className="ro-bill-total-row"><span className="ro-bill-tlabel">Discount</span><span className="ro-bill-tval" style={{ color: "var(--red)" }}>— ₹0</span></div>
                <div className="ro-bill-total-row grand">
                  <span className="ro-bill-tlabel">Total Payable to {activeTab}</span>
                  <span className="ro-bill-tval">{fmt(grandTotal)}</span>
                </div>
                {tabList.length > 1 && (
                  <div style={{ marginTop: 8, paddingTop: 8, borderTop: "1px dashed var(--border)", fontSize: "0.71rem", color: "var(--muted)" }}>
                    Combined all-supplier grand total (incl. 12% GST): <strong style={{ color: "var(--accent-dark)" }}>{fmt(allGrand)}</strong>
                  </div>
                )}
              </div>
            )}

            {/* Signatures */}
            <div className="ro-bill-sig">
              <div className="ro-bill-sig-block"><div className="ro-bill-sig-line" /><div className="ro-bill-sig-label">Prepared By</div></div>
              <div className="ro-bill-sig-block"><div className="ro-bill-sig-line" /><div className="ro-bill-sig-label">Pharmacist / Manager</div></div>
              <div className="ro-bill-sig-block"><div className="ro-bill-sig-line" /><div className="ro-bill-sig-label">Supplier Acknowledgement</div></div>
            </div>
          </div>

          {/* Footer */}
          <div className="ro-bill-footer">
            <button className="ro-btn-cancel" onClick={onClose}>Close</button>
            <button className="ro-btn-print" onClick={handlePrint}>{Ic.print} Print</button>
            <button className="ro-btn-pdf" onClick={handleSavePDF}>{Ic.pdf} Save as PDF</button>
            {!singleSupplier && (
              <button className="ro-btn-confirm" disabled={saving} onClick={() => onConfirmOrder(cartItems)}>
                {saving ? <span className="ro-spin">{Ic.spin}</span> : Ic.check}
                {saving ? "Saving…" : "Confirm Order"}
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

// ── Table Row ─────────────────────────────────────────────────────────────────
function ReorderRow({ item, inCart, onAddToCart, onMarkOrdered, onRemove, onQtyChange, onViewDetail, onViewOrder }) {
  const [editing, setEditing] = useState(false);
  const [qty, setQty] = useState(item._reorderQty || Math.max(+item.maxStock - +item.stockQty, 10));
  const days = getDaysLeft(item.stockQty, item.avgDailySales || 0);
  const saveQty = () => { onQtyChange(item._key, qty); setEditing(false); };
  return (
    <tr>
      <td style={{ minWidth: 160 }}><div className="ro-prod-name">{item.medicineName}</div><div className="ro-prod-sup">{item.supplierName || "—"}</div></td>
      <td><span className="ro-badge ro-cat-badge">{item.category}</span></td>
      <td style={{ minWidth: 115 }}><StockMini qty={item.stockQty} max={item.maxStock} /></td>
      <td style={{ minWidth: 140 }}><DaysBar days={days} avgDaily={item.avgDailySales || 0} /></td>
      <td style={{ textAlign: "center" }}><UrgencyBadge days={days} /></td>
      <td style={{ textAlign: "center" }}>
        {editing ? (
          <div style={{ display: "flex", alignItems: "center", gap: 5, justifyContent: "center" }}>
            <input className="ro-qty-input" type="number" min={1} value={qty} autoFocus
              onChange={e => setQty(+e.target.value)}
              onKeyDown={e => { if (e.key === "Enter") saveQty(); if (e.key === "Escape") setEditing(false); }}
            />
            <button className="ro-btn save-qty" onClick={saveQty}>{Ic.check}</button>
          </div>
        ) : (
          <div className="ro-qty-display" onClick={() => setEditing(true)} title="Click to edit">
            {qty}<span style={{ fontSize: "0.63rem", color: "var(--muted)" }}>{item.unit || "units"}</span>{Ic.edit}
          </div>
        )}
      </td>
      <td>
        <div className="ro-actions">
          <button className={`ro-btn ${inCart ? "cart-in" : "cart-add"}`} onClick={() => onAddToCart(item._key, qty)}>{Ic.cart}{inCart ? "In Cart" : "Add"}</button>
          <button className="ro-btn view-btn" onClick={() => onViewDetail(item)}>{Ic.eye} Info</button>
          <button className="ro-btn order-btn" onClick={() => onViewOrder(item)}>{Ic.bill} Order</button>
          <button className="ro-btn mark-done" onClick={() => onMarkOrdered(item._key)}>{Ic.check}</button>
          <button className="ro-btn del" onClick={() => onRemove(item._key)}>{Ic.trash}</button>
        </div>
      </td>
    </tr>
  );
}

// ── Cart Sidebar ──────────────────────────────────────────────────────────────
function CartSidebar({ cart, allStock, onUpdateQty, onRemove, onOpenBill }) {
  const cartItems = cart.map(({ key, qty }) => { const item = allStock.find(i => i._key === key); return item ? { ...item, orderQty: qty } : null; }).filter(Boolean);
  const total = cartItems.reduce((s, i) => s + (+(i.unitPrice || 0)) * i.orderQty, 0);
  if (!cart.length) return (
    <div className="ro-cart-empty">
      <div style={{ color: "var(--muted)", opacity: 0.3 }}>{Ic.cart}</div>
      <p>Cart is empty</p><span>Use "Add" on each row to add items</span>
    </div>
  );
  return (
    <>
      <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
        {cartItems.map(item => (
          <div key={item._key} className="ro-cart-item">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div className="ro-cart-item-name">{item.medicineName}</div>
              <button className="ro-cart-remove" onClick={() => onRemove(item._key)}>{Ic.close}</button>
            </div>
            <div className="ro-cart-item-sup">{item.supplierName || "—"} · {item.category}</div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div className="ro-stepper">
                <button className="ro-step-btn" onClick={() => onUpdateQty(item._key, item.orderQty - 1)}>{Ic.minus}</button>
                <span className="ro-step-val">{item.orderQty}</span>
                <button className="ro-step-btn" onClick={() => onUpdateQty(item._key, item.orderQty + 1)}>{Ic.plus}</button>
                <span className="ro-step-unit">{item.unit || "units"}</span>
              </div>
              {+(item.unitPrice || 0) > 0 ? <span className="ro-cart-price">{fmt(+(item.unitPrice) * item.orderQty)}</span> : <span style={{ fontSize: "0.69rem", color: "var(--muted)" }}>—</span>}
            </div>
          </div>
        ))}
      </div>
      <div className="ro-cart-total">
        <span className="ro-cart-total-label">Estimated Total</span>
        <span className="ro-cart-total-val">{total > 0 ? fmt(total) : "—"}</span>
      </div>
      <button className="ro-btn-gen" onClick={onOpenBill}>{Ic.bill} Generate Bill</button>
    </>
  );
}

// ── Add Medicine Modal ────────────────────────────────────────────────────────
const EMPTY_FORM = {
  medicineName: "", category: "Tablet", stockQty: "", maxStock: "",
  avgDailySales: "", supplierName: "", supplierContact: "",
  unitPrice: "", unit: "strips", batchNumber: "", expiryDate: "",
  prescriptionRequired: false,
};
const CATS = ["Tablet", "Capsule", "Syrup", "Injection", "Ointment", "Spray", "Drops", "Sachet", "Supply"];
const UNITS = ["strips", "pcs", "boxes", "bottles", "vials", "bags", "sachets", "tubes"];

function AddMedicineModal({ onClose, onAdd, allStock }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});

  const set = (k, v) => { setForm(p => ({ ...p, [k]: v })); setErrors(p => ({ ...p, [k]: "" })); };

  const validate = () => {
    const e = {};
    if (!form.medicineName.trim()) e.medicineName = "Required";
    if (!form.stockQty || +form.stockQty < 0) e.stockQty = "Required";
    if (!form.maxStock || +form.maxStock < 1) e.maxStock = "Required";
    if (+form.stockQty > +form.maxStock) e.stockQty = "Cannot exceed max stock";
    if (!form.supplierName.trim()) e.supplierName = "Required";
    return e;
  };

  const handleSubmit = () => {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    onAdd({
      medicineName: form.medicineName.trim(),
      category: form.category,
      stockQty: +form.stockQty,
      maxStock: +form.maxStock,
      avgDailySales: +form.avgDailySales || 0,
      supplierName: form.supplierName.trim(),
      supplierContact: form.supplierContact.trim(),
      unitPrice: +form.unitPrice || 0,
      unit: form.unit,
      batchNumber: form.batchNumber.trim(),
      expiryDate: form.expiryDate,
      prescriptionRequired: form.prescriptionRequired,
    });
    onClose();
  };

  const F = ({ label, k, type = "text", placeholder = "", hint = "" }) => (
    <div>
      <div className="ro-field-label">{label}{errors[k] && <span style={{ color: "var(--red)", marginLeft: 6, textTransform: "none", fontWeight: 400, fontSize: "0.67rem" }}>— {errors[k]}</span>}</div>
      <input className="ro-field-input" type={type} placeholder={placeholder} value={form[k]}
        onChange={e => set(k, e.target.value)}
        style={errors[k] ? { borderColor: "var(--red)" } : {}}
      />
      {hint && <div className="ro-field-hint">{hint}</div>}
    </div>
  );

  // Check if medicine already in Firebase stock
  const alreadyExists = allStock.some(m => m.medicineName?.toLowerCase() === form.medicineName.toLowerCase().trim() && form.medicineName.trim().length > 0);

  return (
    <>
      <div className="ro-overlay" onClick={onClose} />
      <div className="ro-modal-wrap">
        <div className="ro-add-modal">
          {/* Header */}
          <div className="ro-add-modal-head">
            <div>
              <div className="ro-add-modal-title">Add Medicine to Reorder</div>
              <div className="ro-add-modal-sub">Manually add a medicine entry to the reorder list</div>
            </div>
            <button className="ro-modal-close" onClick={onClose}>{Ic.close}</button>
          </div>

          {/* Form */}
          <div className="ro-add-body">
            {/* Medicine name — full width */}
            <div className="full">
              <div className="ro-field-label">
                Medicine Name
                {errors.medicineName && <span style={{ color: "var(--red)", marginLeft: 6, textTransform: "none", fontWeight: 400, fontSize: "0.67rem" }}>— {errors.medicineName}</span>}
              </div>
              <input className="ro-field-input" placeholder="e.g. Paracetamol 500mg" value={form.medicineName}
                onChange={e => set("medicineName", e.target.value)}
                style={errors.medicineName ? { borderColor: "var(--red)" } : {}}
              />
              {alreadyExists && (
                <div style={{ marginTop: 5, fontSize: "0.72rem", color: "var(--amber)", display: "flex", alignItems: "center", gap: 5 }}>
                  {Ic.warn} This medicine already exists in your stock list.
                </div>
              )}
            </div>

            {/* Category */}
            <div>
              <div className="ro-field-label">Category</div>
              <select className="ro-field-select" value={form.category} onChange={e => set("category", e.target.value)}>
                {CATS.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>

            {/* Unit */}
            <div>
              <div className="ro-field-label">Unit</div>
              <select className="ro-field-select" value={form.unit} onChange={e => set("unit", e.target.value)}>
                {UNITS.map(u => <option key={u}>{u}</option>)}
              </select>
            </div>

            {/* Stock Qty */}
            <div>
              <div className="ro-field-label">Current Stock{errors.stockQty && <span style={{ color: "var(--red)", marginLeft: 6, textTransform: "none", fontWeight: 400, fontSize: "0.67rem" }}>— {errors.stockQty}</span>}</div>
              <input className="ro-field-input" type="number" min="0" placeholder="e.g. 10"
                value={form.stockQty} onChange={e => set("stockQty", e.target.value)}
                style={errors.stockQty ? { borderColor: "var(--red)" } : {}}
              />
            </div>

            {/* Max Stock */}
            <div>
              <div className="ro-field-label">Max Stock{errors.maxStock && <span style={{ color: "var(--red)", marginLeft: 6, textTransform: "none", fontWeight: 400, fontSize: "0.67rem" }}>— {errors.maxStock}</span>}</div>
              <input className="ro-field-input" type="number" min="1" placeholder="e.g. 200"
                value={form.maxStock} onChange={e => set("maxStock", e.target.value)}
                style={errors.maxStock ? { borderColor: "var(--red)" } : {}}
              />
              <div className="ro-field-hint">Item shows if stock ≤ 25% of max</div>
            </div>

            {/* Avg Daily Sales */}
            <F label="Avg Daily Sales" k="avgDailySales" type="number" placeholder="e.g. 15" hint="Used to calculate days until zero" />

            {/* Unit Price */}
            <F label="Unit Price (₹)" k="unitPrice" type="number" placeholder="e.g. 45" />

            {/* Supplier Name */}
            <div>
              <div className="ro-field-label">Supplier Name{errors.supplierName && <span style={{ color: "var(--red)", marginLeft: 6, textTransform: "none", fontWeight: 400, fontSize: "0.67rem" }}>— {errors.supplierName}</span>}</div>
              <input className="ro-field-input" placeholder="e.g. MedCore Pharma" value={form.supplierName}
                onChange={e => set("supplierName", e.target.value)}
                style={errors.supplierName ? { borderColor: "var(--red)" } : {}}
              />
            </div>

            {/* Supplier Contact */}
            <F label="Supplier Contact" k="supplierContact" placeholder="e.g. 9800001111" />

            {/* Batch Number */}
            <F label="Batch Number" k="batchNumber" placeholder="e.g. BT-240101" />

            {/* Expiry Date */}
            <div>
              <div className="ro-field-label">Expiry Date</div>
              <input className="ro-field-input" type="date" value={form.expiryDate} onChange={e => set("expiryDate", e.target.value)} />
            </div>

            {/* Prescription Required */}
            <div className="full">
              <div className="ro-toggle-wrap">
                <label className="ro-toggle">
                  <input type="checkbox" checked={form.prescriptionRequired} onChange={e => set("prescriptionRequired", e.target.checked)} />
                  <span className="ro-toggle-slider" />
                </label>
                <span className="ro-toggle-label">Prescription Required (Rx)</span>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="ro-add-footer">
            <button className="ro-btn-cancel" onClick={onClose}>Cancel</button>
            <button className="ro-btn-confirm" onClick={handleSubmit}>{Ic.plus} Add to Reorder List</button>
          </div>
        </div>
      </div>
    </>
  );
}

// ── Pending Reorder Confirmation Modal (from Stock Ledger "Order Now") ────────
function PendingReorderModal({ items, onConfirm, onDismiss }) {
  // Each item gets an editable reorder qty defaulting to (maxStock - stockQty)
  const [qtys, setQtys] = useState(() => {
    const init = {};
    items.forEach(m => { init[m._key] = Math.max(+m.maxStock - +m.stockQty, 1); });
    return init;
  });

  const setQty = (key, val) => setQtys(p => ({ ...p, [key]: Math.max(1, +val || 1) }));

  return (
    <>
      <div className="ro-overlay" style={{ zIndex: 300 }} onClick={onDismiss} />
      <div className="ro-modal-wrap" style={{ zIndex: 301 }}>
        <div style={{
          background: "var(--card)", borderRadius: 20, width: "100%", maxWidth: 700,
          maxHeight: "92vh", overflow: "auto", boxShadow: "0 28px 70px rgba(0,0,0,0.18)",
          border: "1px solid var(--border)"
        }}>
          {/* Header */}
          <div style={{
            background: "linear-gradient(135deg,var(--accent-dark),var(--accent))",
            padding: "20px 26px", borderRadius: "19px 19px 0 0",
            display: "flex", justifyContent: "space-between", alignItems: "center"
          }}>
            <div>
              <div style={{ color: "#fff", fontWeight: 800, fontSize: "1.05rem" }}>
                🛒 Confirm Reorder — {items.length} Medicine{items.length !== 1 ? "s" : ""}
              </div>
              <div style={{ color: "rgba(255,255,255,0.65)", fontSize: "0.75rem", marginTop: 4 }}>
                Review quantities before placing the order. All fields are editable.
              </div>
            </div>
            <button className="ro-modal-close" onClick={onDismiss}>{Ic.close}</button>
          </div>

          {/* Items table */}
          <div style={{ padding: "18px 24px 10px" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ borderBottom: "1.5px solid var(--border)", background: "var(--section-bg)" }}>
                  {["#", "Medicine", "Category", "Current Stock", "Reorder Qty"].map(h => (
                    <th key={h} style={{ padding: "10px 12px", fontSize: "0.67rem", fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.5px", textAlign: h === "Reorder Qty" ? "center" : "left" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((m, i) => (
                  <tr key={m._key || i} style={{ borderBottom: "1px solid var(--section-bg)" }}>
                    <td style={{ padding: "11px 12px", fontSize: "0.77rem", color: "var(--muted)", fontWeight: 500 }}>{i + 1}</td>
                    <td style={{ padding: "11px 12px" }}>
                      <div style={{ fontWeight: 700, fontSize: "0.86rem", color: "var(--text)" }}>{m.medicineName}</div>
                      {m.prescriptionRequired && <span style={{ fontSize: "0.63rem", fontWeight: 700, color: "#3a6fd8", background: "#eef2fc", padding: "1px 6px", borderRadius: 20 }}>Rx</span>}
                    </td>
                    <td style={{ padding: "11px 12px" }}>
                      <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--accent)", background: "var(--accent-light)", padding: "2px 9px", borderRadius: 20 }}>{m.category}</span>
                    </td>
                    <td style={{ padding: "11px 12px" }}>
                      <span style={{ fontWeight: 700, color: "var(--amber)", fontSize: "0.9rem" }}>{m.stockQty}</span>
                      <span style={{ fontSize: "0.71rem", color: "var(--muted)" }}> / {m.maxStock}</span>
                    </td>
                    <td style={{ padding: "11px 12px", textAlign: "center" }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                        <button onClick={() => setQty(m._key, qtys[m._key] - 1)}
                          style={{ width: 24, height: 24, borderRadius: 6, border: "1px solid var(--border)", background: "var(--bg)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text)" }}>
                          {Ic.minus}
                        </button>
                        <input
                          type="number" min={1} value={qtys[m._key]}
                          onChange={e => setQty(m._key, e.target.value)}
                          style={{ width: 62, textAlign: "center", padding: "4px 6px", border: "1px solid var(--border)", borderRadius: 7, fontSize: "0.88rem", fontWeight: 700, fontFamily: "inherit", color: "var(--text)", outline: "none" }}
                        />
                        <button onClick={() => setQty(m._key, qtys[m._key] + 1)}
                          style={{ width: 24, height: 24, borderRadius: 6, border: "1px solid var(--border)", background: "var(--bg)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text)" }}>
                          {Ic.plus}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Footer */}
          <div style={{ padding: "14px 24px 22px", borderTop: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ fontSize: "0.8rem", color: "var(--muted)" }}>
              Items will be added to cart with your quantities
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button className="ro-btn-cancel" onClick={onDismiss}>Cancel</button>
              <button className="ro-btn-confirm" onClick={() => onConfirm(items.map(m => ({ key: m._key, qty: qtys[m._key] })))}>
                {Ic.check} Add All to Cart
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────
export default function ReorderPage() {
  const [allStock, setAllStock] = useState([]);
  const [loading, setLoading] = useState(true);
  const [ordered, setOrdered] = useState([]);
  const [cart, setCart] = useState([]);
  const [reorderQtys, setRQtys] = useState({});

  const [search, setSearch] = useState("");
  const [catFilter, setCat] = useState("All");
  const [sortBy, setSort] = useState("days");

  const [detailItem, setDetailItem] = useState(null);
  const [billOpen, setBillOpen] = useState(false);
  const [singleSupCart, setSingleSupCart] = useState(null);
  const [singleSup, setSingleSup] = useState(null);
  const [orderSaving, setOrderSaving] = useState(false);
  const [addMedOpen, setAddMedOpen] = useState(false);
  const [pendingReorder, setPendingReorder] = useState(null); // items from Stock Ledger "Order Now"

  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  const showToast = (msg, type = "ok") => { clearTimeout(toastTimer.current); setToast({ msg, type }); toastTimer.current = setTimeout(() => setToast(null), 3000); };

  useEffect(() => {
    (async () => {
      try {
        const data = await db.getStock();
        setAllStock(data);
      } catch {
        showToast("Failed to load from Firebase", "err");
      } finally {
        setLoading(false);
      }
    })();
    // ── ADDED: check if Stock Ledger sent a pending reorder via localStorage ──
    try {
      const pending = localStorage.getItem("hackfusion_pending_reorder");
      if (pending) {
        setPendingReorder(JSON.parse(pending));
        localStorage.removeItem("hackfusion_pending_reorder");
      }
    } catch { /* ignore */ }
  }, []);

  const reorderItems = allStock.filter(m => isLowStock(m) && !ordered.includes(m._key)).map(m => ({ ...m, _reorderQty: reorderQtys[m._key] }));
  const filtered = reorderItems
    .filter(m => catFilter === "All" || m.category === catFilter)
    .filter(m => { const q = search.toLowerCase(); return m.medicineName?.toLowerCase().includes(q) || m.supplierName?.toLowerCase().includes(q); })
    .sort((a, b) => {
      if (sortBy === "days") return getDaysLeft(a.stockQty, a.avgDailySales || 0) - getDaysLeft(b.stockQty, b.avgDailySales || 0);
      if (sortBy === "stock") return +a.stockQty - +b.stockQty;
      if (sortBy === "name") return a.medicineName?.localeCompare(b.medicineName);
      return 0;
    });

  const criticalCount = reorderItems.filter(m => getDaysLeft(m.stockQty, m.avgDailySales || 0) <= 1).length;
  const urgentCount = reorderItems.filter(m => { const d = getDaysLeft(m.stockQty, m.avgDailySales || 0); return d > 1 && d <= 3; }).length;
  const cartKeySet = new Set(cart.map(c => c.key));

  const handleAddToCart = (key, qty) => setCart(prev => { if (prev.find(c => c.key === key)) return prev.filter(c => c.key !== key); return [...prev, { key, qty }]; });
  const handleUpdateCartQty = (key, qty) => { if (qty < 1) { setCart(prev => prev.filter(c => c.key !== key)); return; } setCart(prev => prev.map(c => c.key === key ? { ...c, qty } : c)); };
  const handleRemoveFromCart = (key) => setCart(prev => prev.filter(c => c.key !== key));
  const handleMarkOrdered = (key) => { setOrdered(prev => [...prev, key]); setCart(prev => prev.filter(c => c.key !== key)); showToast("Marked as ordered"); };
  const handleRemove = (key) => { setOrdered(prev => [...prev, key]); setCart(prev => prev.filter(c => c.key !== key)); };
  const handleQtyChange = (key, qty) => { setRQtys(prev => ({ ...prev, [key]: qty })); setCart(prev => prev.map(c => c.key === key ? { ...c, qty } : c)); };

  const handleViewOrder = (item) => {
    const qty = reorderQtys[item._key] || Math.max(+item.maxStock - +item.stockQty, 10);
    setSingleSupCart([{ key: item._key, qty }]);
    setSingleSup(item.supplierName || "Unknown Supplier");
    setBillOpen(true);
  };

  const handleAddManual = (newItem) => {
    const key = `m-${Date.now()}`;
    setAllStock(prev => [...prev, { ...newItem, _key: key }]);
    showToast(`"${newItem.medicineName}" added to reorder list`);
  };

  // ── ADDED: called when user confirms the pending reorder from Stock Ledger ──
  const handlePendingReorderConfirm = (cartEntries) => {
    // cartEntries = [{key, qty}] — add all to cart
    setCart(prev => {
      const existing = new Set(prev.map(c => c.key));
      const newEntries = cartEntries.filter(e => !existing.has(e.key));
      return [...prev, ...newEntries];
    });
    setPendingReorder(null);
    showToast(`${cartEntries.length} medicine${cartEntries.length !== 1 ? "s" : ""} added to cart`);
  };

  const handleConfirmOrder = async (cartItems) => {
    setOrderSaving(true);
    try {
      await db.saveOrder({ date: new Date().toISOString(), poNumber: makePO(), items: cartItems.map(i => ({ medicineName: i.medicineName, category: i.category, supplierName: i.supplierName || "—", orderQty: i.orderQty, unit: i.unit || "units", unitPrice: i.unitPrice || 0, lineTotal: i.lineTotal || 0 })), grandTotal: cartItems.reduce((s, i) => s + (i.lineTotal || 0), 0) });
      setOrdered(prev => [...prev, ...cartItems.map(i => i._key)]);
      setCart([]);
      setBillOpen(false); setSingleSupCart(null); setSingleSup(null);
      showToast("Order confirmed & saved to Firebase");
    } catch { showToast("Failed to save order", "err"); }
    finally { setOrderSaving(false); }
  };

  const orderedItems = allStock.filter(m => ordered.includes(m._key));

  return (
    <>
      <style>{styles}</style>
      <div className="ro-root">
        {detailItem && <DetailModal item={detailItem} onClose={() => setDetailItem(null)} />}
        {billOpen && <BillModal cart={singleSupCart || cart} allStock={allStock} onClose={() => { setBillOpen(false); setSingleSupCart(null); setSingleSup(null); }} onConfirmOrder={handleConfirmOrder} saving={orderSaving} singleSupplier={singleSup} />}
        {addMedOpen && <AddMedicineModal onClose={() => setAddMedOpen(false)} onAdd={handleAddManual} allStock={allStock} />}
        {/* ADDED: pending reorder confirmation from Stock Ledger "Order Now" */}
        {pendingReorder && (
          <PendingReorderModal
            items={pendingReorder}
            onConfirm={handlePendingReorderConfirm}
            onDismiss={() => setPendingReorder(null)}
          />
        )}
        {toast && <Toast msg={toast.msg} type={toast.type} />}

        <div className="ro-main">
          {/* Top */}
          <div className="ro-page-top">
            <div>
              <div className="ro-brand-badge">HACKFUSIONRX</div>
              <h1 className="ro-page-title">Reorder Management</h1>
              <p className="ro-page-sub">Low stock items sorted by urgency · Firebase Realtime DB</p>
            </div>
            <div style={{ display: "flex", gap: 10, marginTop: 8, alignItems: "center" }}>
              <button className="ro-btn-add-med" onClick={() => setAddMedOpen(true)}>
                {Ic.plus} Add Medicine to Reorder
              </button>
              {cart.length > 0 && (
                <button className="ro-btn-gen" style={{ width: "auto", padding: "10px 20px" }} onClick={() => { setSingleSupCart(null); setSingleSup(null); setBillOpen(true); }}>
                  {Ic.bill} Generate Bill
                  <span style={{ background: "rgba(255,255,255,0.22)", borderRadius: 20, padding: "1px 7px", fontSize: "0.69rem", marginLeft: 3 }}>{cart.length}</span>
                </button>
              )}
            </div>
          </div>

          {/* Stats */}
          <div className="ro-stats">
            <div className="ro-stat-card green"><div className="ro-stat-val">{loading ? <span className="ro-spin" style={{ color: "var(--accent)" }}>{Ic.spin}</span> : reorderItems.length}</div><div className="ro-stat-label">Low Stock Items</div><div className="ro-stat-sub">need reorder</div><div className="ro-stat-bg-icon">{Ic.box}</div></div>
            <div className="ro-stat-card red"><div className="ro-stat-val">{loading ? <span className="ro-spin" style={{ color: "var(--red)" }}>{Ic.spin}</span> : criticalCount}</div><div className="ro-stat-label">Critical (≤1 day)</div><div className="ro-stat-sub">order immediately</div><div className="ro-stat-bg-icon">{Ic.warn}</div></div>
            <div className="ro-stat-card amber"><div className="ro-stat-val">{loading ? <span className="ro-spin" style={{ color: "var(--amber)" }}>{Ic.spin}</span> : urgentCount}</div><div className="ro-stat-label">Urgent (≤3 days)</div><div className="ro-stat-sub">order today</div><div className="ro-stat-bg-icon">{Ic.warn}</div></div>
            <div className="ro-stat-card green"><div className="ro-stat-val">{cart.length}</div><div className="ro-stat-label">In Cart</div><div className="ro-stat-sub">ready to order</div><div className="ro-stat-bg-icon">{Ic.cart}</div></div>
          </div>

          {/* Filters */}
          <div className="ro-filters">
            <div className="ro-search-wrap"><span className="ro-search-icon">{Ic.search}</span><input className="ro-search-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search medicine or supplier…" /></div>
            <span className="ro-filter-label">Category</span>
            {["All", "Tablet", "Capsule", "Syrup", "Injection", "Supply"].map(c => <button key={c} className={`ro-chip${catFilter === c ? " active" : ""}`} onClick={() => setCat(c)}>{c}</button>)}
            <select className="ro-sort" value={sortBy} onChange={e => setSort(e.target.value)}>
              <option value="days">Sort: Days Left</option>
              <option value="stock">Sort: Stock Qty</option>
              <option value="name">Sort: Name A–Z</option>
            </select>
            <span className="ro-count"><strong>{filtered.length}</strong> items</span>
          </div>

          {/* Table */}
          <div className="ro-table-wrap">
            <table className="ro-table">
              <thead><tr>
                <th>Product</th><th>Category</th><th>Current Stock</th><th>Days Until Zero</th>
                <th className="center">Urgency</th><th className="center">Reorder Qty</th><th className="center">Actions</th>
              </tr></thead>
              <tbody>
                {loading ? (<tr><td colSpan={7}><div className="ro-state"><div style={{ display: "flex", justifyContent: "center", marginBottom: 10 }}><span className="ro-spin" style={{ color: "var(--accent)" }}>{Ic.spin}</span></div><p>Loading from Firebase…</p></div></td></tr>)
                  : filtered.length === 0 ? (<tr><td colSpan={7}><div className="ro-state"><div className="ro-state-icon">🎉</div><p>{reorderItems.length === 0 ? "All stock levels look healthy!" : "No items match your filters."}</p></div></td></tr>)
                    : filtered.map(item => (
                      <ReorderRow key={item._key} item={item} inCart={cartKeySet.has(item._key)}
                        onAddToCart={handleAddToCart} onMarkOrdered={handleMarkOrdered} onRemove={handleRemove}
                        onQtyChange={handleQtyChange} onViewDetail={setDetailItem} onViewOrder={handleViewOrder}
                      />
                    ))}
              </tbody>
            </table>
          </div>

          {/* Ordered */}
          {orderedItems.length > 0 && (
            <div className="ro-ordered-wrap">
              <div className="ro-ordered-head">{Ic.check} Ordered / Dismissed ({orderedItems.length})</div>
              <div className="ro-ordered-table-wrap">
                <table className="ro-table">
                  <thead><tr><th>Product</th><th>Category</th><th>Supplier</th><th>Stock at Action</th><th className="center">Status</th></tr></thead>
                  <tbody>
                    {orderedItems.map(item => (
                      <tr key={item._key}>
                        <td><div className="ro-prod-name">{item.medicineName}</div></td>
                        <td><span className="ro-badge ro-cat-badge">{item.category}</span></td>
                        <td style={{ fontSize: "0.82rem", color: "var(--muted)" }}>{item.supplierName || "—"}</td>
                        <td style={{ fontSize: "0.84rem", fontWeight: 600 }}>{item.stockQty} {item.unit || "units"}</td>
                        <td style={{ textAlign: "center" }}><span style={{ background: "var(--accent-light)", color: "var(--accent)", fontSize: "0.7rem", fontWeight: 700, padding: "3px 10px", borderRadius: 20 }}>Ordered ✓</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Cart Sidebar */}
        <div className="ro-cart">
          <div><div className="ro-cart-title">Order Cart</div><div className="ro-cart-sub">{cart.length} item{cart.length !== 1 ? "s" : ""}</div></div>
          <hr className="ro-cart-divider" />
          <CartSidebar cart={cart} allStock={allStock} onUpdateQty={handleUpdateCartQty} onRemove={handleRemoveFromCart} onOpenBill={() => { setSingleSupCart(null); setSingleSup(null); setBillOpen(true); }} />
        </div>
      </div>
    </>
  );
}


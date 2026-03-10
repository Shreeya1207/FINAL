// AI Alerts Page Component
// Features: Alert Center, Purchase Order, Expiry Management
// ✅ Purchase "Confirm & Generate Bill" → saves to Firebase /reorders + localStorage → navigates to /reorder (shows bill)
// ✅ Expiry "Confirm Disposal" → PATCHes each disposed item's stockQty=0 in Firebase → navigates to /stock-ledger

import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import { logout } from "./firebase";
import BillingPage from "./billing";
import CustomerHistory from "./cust_hist";
import ProductMastery from "./product-mastery";
import StockLedger from "./stock-ledger";
import Reorder from "./reorder";

// ─────────────────────────────────────────────────────────────────────────────
// Firebase helpers
// ─────────────────────────────────────────────────────────────────────────────
const FIREBASE_URL = "https://agentic-ai-499ab-default-rtdb.firebaseio.com";

async function fetchStock() {
  try {
    const r = await fetch(`${FIREBASE_URL}/stock.json`);
    const data = await r.json();
    if (!data) return [];
    return Object.entries(data).map(([key, val]) => ({ ...val, _key: key }));
  } catch { return []; }
}

async function zeroStockInFirebase(key) {
  return fetch(`${FIREBASE_URL}/stock/${key}.json`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ stockQty: 0 }),
  });
}

async function saveToFirebaseReorders(record) {
  return fetch(`${FIREBASE_URL}/reorders.json`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(record),
  });
}

async function saveDisposalAudit(record) {
  return fetch(`${FIREBASE_URL}/disposals.json`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(record),
  });
}

const genPO = () => `PO-${Date.now().toString().slice(-8)}`;

// ─────────────────────────────────────────────────────────────────────────────
// Pure helpers
// ─────────────────────────────────────────────────────────────────────────────
const isLowStock = (item) => +item.stockQty <= +item.maxStock * 0.25;

const daysUntilExpiry = (expiryDate) => {
  if (!expiryDate) return null;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const exp = new Date(expiryDate); exp.setHours(0, 0, 0, 0);
  return Math.ceil((exp - today) / 86400000);
};

const fmt = (n) => `₹${(+n).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`;
const fmtDate = (d) => d ? new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—";
const pct = (qty, max) => !max ? 0 : Math.min(100, Math.round((+qty / +max) * 100));

// ─────────────────────────────────────────────────────────────────────────────
// SVG Icons
// ─────────────────────────────────────────────────────────────────────────────
const Ic = {
  Bell: ({ s = 17 }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" /></svg>,
  AI: ({ s = 17 }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3" /><path d="M12 1v4M12 19v4M4.22 4.22l2.83 2.83M16.95 16.95l2.83 2.83M1 12h4M19 12h4M4.22 19.78l2.83-2.83M16.95 7.05l2.83-2.83" /></svg>,
  Left: ({ s = 17 }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" /></svg>,
  Grid: ({ s = 17 }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /><rect x="14" y="14" width="7" height="7" /></svg>,
  Cart: ({ s = 17 }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" /><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" /></svg>,
  Trend: ({ s = 17 }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18" /><polyline points="17 6 23 6 23 12" /></svg>,
  Users: ({ s = 17 }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>,
  Logout: ({ s = 17 }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>,
  Box: ({ s = 16 }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" /></svg>,
  Doc: ({ s = 16 }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /></svg>,
  Refresh: ({ s = 14 }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" /><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" /></svg>,
  Check: ({ s = 14 }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>,
  Spin: ({ s = 28 }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ animation: "spin 0.8s linear infinite" }}><path d="M21 12a9 9 0 11-6.219-8.56" /></svg>,
};

// ─────────────────────────────────────────────────────────────────────────────
// Nav config
// ─────────────────────────────────────────────────────────────────────────────
const NAV = [
  { key: "dashboard", label: "Dashboard", icon: <Ic.Grid />, badge: null, path: "/" },
  { key: "ai", label: "AI Assistant", icon: <Ic.AI />, badge: null, path: "/" },
  null,
  { key: "purchase", label: "Purchase", icon: <Ic.Cart />, badge: null, path: "/reorder" },
  { key: "sales", label: "Sales", icon: <Ic.Trend />, badge: null, path: "/billing" },
  { key: "product-mastery", label: "Product Mastery", icon: <Ic.Box />, badge: null, path: "/product-mastery" },
  { key: "stock-ledger", label: "Stock Ledger", icon: <Ic.Doc />, badge: null, path: "/stock-ledger" },
  { key: "alerts", label: "AI Alerts", icon: <Ic.Bell />, badge: 3, path: "/ai-alerts" },
  { key: "customers", label: "Customer History", icon: <Ic.Users />, badge: null, path: "/customer-history" },
];

// ─────────────────────────────────────────────────────────────────────────────
// Sidebar style helpers
// ─────────────────────────────────────────────────────────────────────────────
const S = {
  sidebar: (e) => ({ width: e ? 220 : 72, background: "#1a2e25", display: "flex", flexDirection: "column", alignItems: "center", padding: "20px 0", gap: 4, position: "fixed", top: 0, left: 0, bottom: 0, zIndex: 100, transition: "width 0.28s cubic-bezier(.22,.68,0,1.1)", overflow: "hidden", flexShrink: 0 }),
  logo: { width: 40, height: 40, flexShrink: 0, background: "linear-gradient(135deg,#2a6049,#1c4232)", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 13, fontWeight: 700, marginBottom: 16 },
  divider: (e) => ({ width: e ? 180 : 32, height: 1, background: "rgba(255,255,255,.10)", margin: "5px 0", transition: "width 0.28s", flexShrink: 0 }),
  navItem: (a, d, h) => ({ width: "100%", display: "flex", alignItems: "center", gap: 13, padding: "10px 16px", cursor: "pointer", color: d ? (h ? "rgba(255,120,120,0.9)" : "rgba(255,130,130,0.75)") : a ? "#fff" : h ? "rgba(255,255,255,.9)" : "rgba(255,255,255,0.5)", background: a ? "rgba(255,255,255,.10)" : h ? "rgba(255,255,255,.06)" : "transparent", borderLeft: a ? "3px solid #6ee7b7" : "3px solid transparent", whiteSpace: "nowrap", transition: "color 0.18s, background 0.18s" }),
  iconWrap: (a, h) => ({ width: 40, height: 40, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 10, background: (a || h) ? "rgba(255,255,255,.08)" : "transparent", transition: "background 0.18s" }),
  label: (e) => ({ fontSize: 13.5, fontWeight: 500, flex: 1, opacity: e ? 1 : 0, transform: e ? "translateX(0)" : "translateX(-8px)", transition: "opacity 0.22s 0.04s, transform 0.22s 0.04s" }),
  badge: (e) => ({ background: "#e05c5c", color: "#fff", fontSize: 10, fontWeight: 700, padding: "2px 7px", borderRadius: 100, flexShrink: 0, opacity: e ? 1 : 0, transition: "opacity 0.22s" }),
};

// ─────────────────────────────────────────────────────────────────────────────
// Tag & button helpers
// ─────────────────────────────────────────────────────────────────────────────
const tagBase = { display: "inline-block", padding: "2px 7px", borderRadius: 4, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.4px" };
const TAGS = {
  critical: { ...tagBase, background: "#fff2f0", color: "#d94f3d", border: "1px solid #ffd5d0" },
  warning: { ...tagBase, background: "#fffbf0", color: "#b87a00", border: "1px solid #fde8aa" },
  ok: { ...tagBase, background: "#f0faf4", color: "#1e7d4a", border: "1px solid #b8e8cc" },
  predicted: { ...tagBase, background: "#f0f5ff", color: "#2563a8", border: "1px solid #c0d4f5" },
};
const btnBase = { display: "inline-flex", alignItems: "center", gap: 6, padding: "9px 18px", borderRadius: 8, fontFamily: "'Outfit',sans-serif", fontSize: 13, fontWeight: 600, cursor: "pointer", transition: "all 0.15s", border: "none" };
const btnPrimary = { ...btnBase, background: "#1e4d2b", color: "#fff" };
const btnGhost = { ...btnBase, background: "#fff", color: "#4a6741", border: "1px solid #e2e8e2" };
const btnAmber = { ...btnBase, background: "#b87a00", color: "#fff" };
const btnSm = { padding: "6px 12px", fontSize: 12 };

// ─────────────────────────────────────────────────────────────────────────────
// Micro components
// ─────────────────────────────────────────────────────────────────────────────
const Spinner = () => <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "80px 0", gap: 14, color: "#8aa08a" }}><Ic.Spin /><div style={{ fontSize: 13 }}>Fetching live stock data from Firebase…</div></div>;
const PulseDot = () => <div style={{ width: 7, height: 7, borderRadius: "50%", background: "#1e7d4a", boxShadow: "0 0 8px rgba(30,125,74,0.5)", animation: "pulse 2s infinite" }} />;
const SectionTag = ({ text }) => <div style={{ display: "inline-block", background: "#e8f0e8", color: "#1e4d2b", fontSize: 11, fontWeight: 600, letterSpacing: "0.8px", textTransform: "uppercase", padding: "4px 10px", borderRadius: 20, marginBottom: 10 }}>{text}</div>;
const EmptyCard = ({ icon, title, sub }) => <div style={{ background: "#fff", border: "1.5px solid #e2e8e2", borderRadius: 16, padding: "56px 48px", textAlign: "center", color: "#8aa08a" }}><div style={{ fontSize: 36, marginBottom: 12 }}>{icon}</div><div style={{ fontSize: 15, fontWeight: 600, color: "#1a2e1a", marginBottom: 6 }}>{title}</div><div style={{ fontSize: 13 }}>{sub}</div></div>;

// ─────────────────────────────────────────────────────────────────────────────
// Stat card
// ─────────────────────────────────────────────────────────────────────────────
const STAT_COLORS = { red: "#d94f3d", amber: "#b87a00", blue: "#2563a8", green: "#1e7d4a" };
const STAT_BG = { red: { borderColor: "#ffd5d0", background: "#fff2f0" }, amber: { borderColor: "#fde8aa", background: "#fffbf0" }, blue: { borderColor: "#c0d4f5", background: "#f0f5ff" }, green: { borderColor: "#b8e8cc" } };

function StatCard({ type, icon, label, value, sub, onAction, actionLabel }) {
  return (
    <div style={{ background: "#fff", border: "1.5px solid #e2e8e2", borderRadius: 14, padding: "22px 24px", display: "flex", flexDirection: "column", gap: 6, position: "relative", overflow: "hidden", ...STAT_BG[type] }}>
      <div style={{ position: "absolute", right: 20, top: "50%", transform: "translateY(-50%)", fontSize: 36, opacity: 0.12 }}>{icon}</div>
      <div style={{ fontSize: 11, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.8px", color: "#8aa08a" }}>{label}</div>
      <div style={{ fontSize: 36, fontWeight: 800, lineHeight: 1, letterSpacing: "-1px", color: STAT_COLORS[type] }}>{value}</div>
      <div style={{ fontSize: 11, color: "#8aa08a" }}>{sub}</div>
      {onAction && <button onClick={onAction} style={{ display: "inline-flex", alignItems: "center", gap: 5, marginTop: 4, fontSize: 12, fontWeight: 600, cursor: "pointer", border: "none", background: `${STAT_COLORS[type]}18`, fontFamily: "'Outfit',sans-serif", padding: "6px 10px", borderRadius: 6, width: "fit-content", color: STAT_COLORS[type] }}>{actionLabel}</button>}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Alert row components
// ─────────────────────────────────────────────────────────────────────────────
function RestockRow({ item, color, tagLabel, tagType }) {
  const p = pct(item.stockQty, item.maxStock);
  return (
    <div style={{ display: "grid", gridTemplateColumns: "3px 1fr auto", gap: 14, alignItems: "center", padding: "13px 12px", borderRadius: 10, marginBottom: 3, transition: "background 0.15s" }}
      onMouseEnter={e => e.currentTarget.style.background = "#f7faf7"} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
      <div style={{ background: color, borderRadius: 3, alignSelf: "stretch", minHeight: 36 }} />
      <div>
        <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 3, display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
          {item.medicineName}<span style={TAGS[tagType]}>{tagLabel}</span>
        </div>
        <div style={{ fontSize: 11, color: "#8aa08a" }}>{item.category} · Supplier: {item.supplierName || "—"} · Min: {Math.round(+item.maxStock * 0.25)} {item.unit || "units"}</div>
        <div style={{ marginTop: 7, height: 3, background: "#f0f4f0", borderRadius: 4, overflow: "hidden" }}>
          <div style={{ width: `${p}%`, height: "100%", background: color, borderRadius: 4 }} />
        </div>
      </div>
      <div style={{ textAlign: "right", flexShrink: 0 }}>
        <div style={{ fontSize: 20, fontWeight: 800, lineHeight: 1, color }}>{item.stockQty}</div>
        <div style={{ fontSize: 10, color: "#8aa08a", fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.5px", marginTop: 1 }}>{item.unit || "units"} left</div>
      </div>
    </div>
  );
}

function ExpiryRow({ item, daysLeft, color, tagLabel, tagType }) {
  const p = Math.min(100, Math.max(0, Math.round((daysLeft / 30) * 100)));
  const parts = fmtDate(item.expiryDate).split(" ");
  const shortDate = parts.length >= 2 ? `${parts[0]} ${parts[1]}` : fmtDate(item.expiryDate);
  return (
    <div style={{ display: "grid", gridTemplateColumns: "3px 1fr auto", gap: 14, alignItems: "center", padding: "13px 12px", borderRadius: 10, marginBottom: 3, transition: "background 0.15s" }}
      onMouseEnter={e => e.currentTarget.style.background = "#f7faf7"} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
      <div style={{ background: color, borderRadius: 3, alignSelf: "stretch", minHeight: 36 }} />
      <div>
        <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 3, display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
          {item.medicineName}<span style={TAGS[tagType]}>{tagLabel}</span>
        </div>
        <div style={{ fontSize: 11, color: "#8aa08a" }}>Batch {item.batchNumber || "—"} · {item.stockQty} {item.unit || "units"} remaining</div>
        <div style={{ marginTop: 7, height: 3, background: "#f0f4f0", borderRadius: 4, overflow: "hidden" }}>
          <div style={{ width: `${p}%`, height: "100%", background: color, borderRadius: 4 }} />
        </div>
      </div>
      <div style={{ textAlign: "right", flexShrink: 0 }}>
        <div style={{ fontSize: 14, fontWeight: 800, lineHeight: 1, color }}>{shortDate}</div>
        <div style={{ fontSize: 10, color: "#8aa08a", fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.5px", marginTop: 1 }}>expires</div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// VIEW 1: Alert Center
// ─────────────────────────────────────────────────────────────────────────────
function AlertCenter({ stockItems, loading, onRefresh, lastScanned, onShowPurchasePage, onShowExpiryPage }) {
  const getSev = (item) => { const p = +item.stockQty / +item.maxStock; if (p <= 0.10) return { color: "#d94f3d", tagLabel: "Critical", tagType: "critical" }; if (p <= 0.20) return { color: "#b87a00", tagLabel: "Low", tagType: "warning" }; return { color: "#2563a8", tagLabel: "Watch", tagType: "predicted" }; };
  const getExpSev = (d) => { if (d <= 0) return { color: "#d94f3d", tagLabel: "Expired!", tagType: "critical" }; if (d <= 5) return { color: "#d94f3d", tagLabel: `${d}d`, tagType: "critical" }; if (d <= 14) return { color: "#b87a00", tagLabel: `${d}d`, tagType: "warning" }; return { color: "#1e7d4a", tagLabel: `${d}d`, tagType: "ok" }; };

  const lowStock = stockItems.filter(isLowStock).sort((a, b) => (+a.stockQty / +a.maxStock) - (+b.stockQty / +b.maxStock));
  const expiring = stockItems.filter(i => { const d = daysUntilExpiry(i.expiryDate); return d !== null && d <= 30; }).sort((a, b) => daysUntilExpiry(a.expiryDate) - daysUntilExpiry(b.expiryDate));
  const critStock = lowStock.filter(i => +i.stockQty <= +i.maxStock * 0.10).length;
  const critExp = expiring.filter(i => daysUntilExpiry(i.expiryDate) <= 5).length;
  const healthy = stockItems.filter(i => !isLowStock(i) && (daysUntilExpiry(i.expiryDate) === null || daysUntilExpiry(i.expiryDate) > 30)).length;
  const predicted = lowStock.filter(i => { const d = daysUntilExpiry(i.expiryDate); return d !== null && d > 30 && d <= 60; }).length;

  return (
    <div style={{ maxWidth: 1200, margin: "0 auto", padding: "36px 40px 60px", display: "flex", flexDirection: "column", gap: 28 }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <div>
          <SectionTag text="HackFusionRx" />
          <h1 style={{ fontSize: 30, fontWeight: 800, color: "#1a2e1a", letterSpacing: "-0.5px" }}>AI Alert Center</h1>
          <p style={{ color: "#8aa08a", fontSize: 13, marginTop: 4 }}>Live from Firebase · {stockItems.length} items tracked{lastScanned && ` · Last scan ${lastScanned}`}</p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 7, background: "#fff", border: "1px solid #e2e8e2", borderRadius: 20, padding: "7px 14px", fontSize: 12, color: "#4a6741", fontWeight: 500 }}>
            <PulseDot /> AI Engine Active
          </div>
          <button onClick={onRefresh} disabled={loading} style={{ ...btnGhost, opacity: loading ? 0.6 : 1 }}>
            <Ic.Refresh /> {loading ? "Refreshing…" : "Refresh"}
          </button>
        </div>
      </div>

      {loading ? <Spinner /> : <>
        {/* Stat cards */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 16 }}>
          <StatCard type="red" icon="📦" label="Low Stock Items" value={lowStock.length} sub={`${critStock} critical · below 10%`} onAction={lowStock.length > 0 ? onShowPurchasePage : null} actionLabel="☰ View & Order" />
          <StatCard type="amber" icon="⏳" label="Expiring ≤ 30 Days" value={expiring.length} sub={`${critExp} expire within 5 days`} onAction={expiring.length > 0 ? onShowExpiryPage : null} actionLabel="⏱ View Expiry List" />
          <StatCard type="blue" icon="🤖" label="AI Predictions" value={predicted} sub="May run low within 60 days" />
          <StatCard type="green" icon="✅" label="Items Healthy" value={healthy} sub="Good stock & expiry status" />
        </div>

        {/* Alert panels */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
          {/* Restock panel */}
          <div style={{ background: "#fff", border: "1.5px solid #e2e8e2", borderRadius: 16, overflow: "hidden" }}>
            <div style={{ padding: "18px 22px", borderBottom: "1px solid #edf2ed", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 36, height: 36, borderRadius: 10, background: "#fff2f0", border: "1px solid #ffd5d0", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 17 }}>📦</div>
                <div><div style={{ fontSize: 15, fontWeight: 700 }}>Restock Alerts</div><div style={{ fontSize: 11, color: "#8aa08a", marginTop: 1 }}>Stock below 25% of max capacity</div></div>
              </div>
              {lowStock.length > 0 && <span style={TAGS.critical}>{lowStock.length} items</span>}
            </div>
            <div style={{ padding: 8 }}>
              {lowStock.length === 0
                ? <div style={{ padding: "32px 16px", textAlign: "center", color: "#8aa08a", fontSize: 12.5 }}>✅ All stock levels are healthy!</div>
                : lowStock.slice(0, 6).map(item => { const sv = getSev(item); return <RestockRow key={item._key} item={item} color={sv.color} tagLabel={sv.tagLabel} tagType={sv.tagType} />; })
              }
            </div>
            {lowStock.length > 0 && (
              <div style={{ padding: "12px 20px", borderTop: "1px solid #edf2ed", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f7faf7" }}>
                <span style={{ fontSize: 11, color: "#8aa08a" }}>AI suggests ordering {critStock} items immediately</span>
                <button style={{ ...btnPrimary, ...btnSm }} onClick={onShowPurchasePage}>Order Critical Items →</button>
              </div>
            )}
          </div>

          {/* Expiry panel */}
          <div style={{ background: "#fff", border: "1.5px solid #e2e8e2", borderRadius: 16, overflow: "hidden" }}>
            <div style={{ padding: "18px 22px", borderBottom: "1px solid #edf2ed", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 36, height: 36, borderRadius: 10, background: "#fffbf0", border: "1px solid #fde8aa", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 17 }}>⏰</div>
                <div><div style={{ fontSize: 15, fontWeight: 700 }}>Expiry Alerts</div><div style={{ fontSize: 11, color: "#8aa08a", marginTop: 1 }}>Expiring within 30 days</div></div>
              </div>
              {expiring.length > 0 && <span style={TAGS.warning}>{expiring.length} items</span>}
            </div>
            <div style={{ padding: 8 }}>
              {expiring.length === 0
                ? <div style={{ padding: "32px 16px", textAlign: "center", color: "#8aa08a", fontSize: 12.5 }}>🎉 No medicines expiring in the next 30 days!</div>
                : expiring.slice(0, 6).map(item => { const d = daysUntilExpiry(item.expiryDate); const sv = getExpSev(d); return <ExpiryRow key={item._key} item={item} daysLeft={d} color={sv.color} tagLabel={sv.tagLabel} tagType={sv.tagType} />; })
              }
            </div>
            {expiring.length > 0 && (
              <div style={{ padding: "12px 20px", borderTop: "1px solid #edf2ed", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f7faf7" }}>
                <span style={{ fontSize: 11, color: "#8aa08a" }}>{critExp} items need immediate action</span>
                <button style={{ ...btnBase, fontSize: 12, padding: "6px 12px", background: "#fffbf0", color: "#b87a00", border: "1.5px solid #fde8aa", fontWeight: 700 }} onClick={onShowExpiryPage}>View & Manage Expiry →</button>
              </div>
            )}
          </div>
        </div>
      </>}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// VIEW 2: Purchase Order
// ✅ On confirm:
//   1. Saves payload to Firebase /reorders
//   2. Writes same payload to localStorage["hackfusion_pending_reorder"]
//   3. navigate("/reorder") → reorder.jsx reads the key and opens the bill modal
// ─────────────────────────────────────────────────────────────────────────────
function PurchasePage({ stockItems, onBack, navigate }) {
  const rawLow = stockItems.filter(isLowStock);
  const [items, setItems] = useState(() => rawLow.map(i => ({ ...i, orderQty: Math.max(+i.maxStock - +i.stockQty, 10) })));
  const [notes, setNotes] = useState("");
  const [deliveryDate, setDeliveryDate] = useState(() => { const d = new Date(); d.setDate(d.getDate() + 4); return d.toISOString().slice(0, 10); });
  const [status, setStatus] = useState("idle"); // idle | saving | done | error

  const updateQty = (k, v) => setItems(p => p.map(i => i._key === k ? { ...i, orderQty: Math.max(0, parseInt(v) || 0) } : i));
  const removeItem = (k) => setItems(p => p.filter(i => i._key !== k));

  const subtotal = items.reduce((s, i) => s + (+i.unitPrice || 0) * i.orderQty, 0);
  const gst = subtotal * 0.12;
  const total = subtotal + gst;
  const totalUnits = items.reduce((s, i) => s + i.orderQty, 0);

  const handleConfirm = async () => {
    if (items.length === 0 || status !== "idle") return;
    setStatus("saving");
    try {
      const po = genPO();
      const payload = {
        date: new Date().toISOString(),
        poNumber: po,
        notes,
        deliveryDate,
        source: "ai-alerts",
        grandTotal: +total.toFixed(2),
        items: items.map(i => ({
          medicineName: i.medicineName,
          category: i.category || "",
          supplierName: i.supplierName || "",
          orderQty: i.orderQty,
          unit: i.unit || "units",
          unitPrice: +i.unitPrice || 0,
          lineTotal: +((+i.unitPrice || 0) * i.orderQty).toFixed(2),
          batchNumber: i.batchNumber || "",
          _key: i._key,
        })),
      };

      // 1️⃣ Save to Firebase /reorders
      await saveToFirebaseReorders(payload);

      // 2️⃣ Signal reorder.jsx to show bill modal via localStorage
      //    reorder.jsx reads "hackfusion_pending_reorder" on mount and triggers the bill
      localStorage.setItem("hackfusion_pending_reorder", JSON.stringify(payload));

      setStatus("done");

      // 3️⃣ Redirect to /reorder — reorder.jsx detects the pending PO and opens bill
      setTimeout(() => navigate("/reorder"), 700);
    } catch (err) {
      console.error(err);
      setStatus("error");
      setTimeout(() => setStatus("idle"), 2500);
    }
  };

  const th = { padding: "13px 18px", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.8px", color: "#8aa08a" };

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: "36px 40px 60px", display: "flex", flexDirection: "column", gap: 24 }}>
      <button onClick={onBack} style={{ ...btnGhost, background: "none", border: "none", padding: "6px 0", width: "fit-content" }}><Ic.Left s={14} /> Back to Alert Center</button>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <SectionTag text="HackFusionRx · Purchase Order" />
          <h1 style={{ fontSize: 26, fontWeight: 800, letterSpacing: "-0.5px", color: "#1a2e1a" }}>Low Stock — Purchase Order</h1>
          <p style={{ fontSize: 13, color: "#8aa08a", marginTop: 4 }}>{items.length} item{items.length !== 1 ? "s" : ""} auto-pulled from Firebase · Adjust quantities then confirm to generate the bill</p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 7, background: "#fff", border: "1px solid #e2e8e2", borderRadius: 20, padding: "7px 14px", fontSize: 12, color: "#4a6741", fontWeight: 500 }}>
          <PulseDot /> AI auto-filled suggested quantities
        </div>
      </div>

      {items.length === 0
        ? <EmptyCard icon="✅" title="All stock levels are healthy!" sub="No low-stock items found in the stock ledger." />
        : <>
          {/* Items table */}
          <div style={{ background: "#fff", border: "1.5px solid #e2e8e2", borderRadius: 16, overflow: "hidden" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ background: "#f7faf7", borderBottom: "1.5px solid #e2e8e2" }}>
                  {["#", "Medicine", "Current Stock", "Max Stock", "Supplier", "Unit Price", "Order Qty", "Total", ""].map(h => (
                    <th key={h} style={{ ...th, textAlign: (h === "Total" || h === "Unit Price") ? "right" : "left" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((item, i) => (
                  <tr key={item._key} style={{ borderBottom: "1px solid #edf2ed" }}>
                    <td style={{ padding: "14px 18px", fontSize: 12, color: "#8aa08a" }}>{i + 1}</td>
                    <td style={{ padding: "14px 18px" }}>
                      <div style={{ fontWeight: 600, color: "#1a2e1a" }}>{item.medicineName}</div>
                      <div style={{ fontSize: 11, color: "#8aa08a" }}>{item.category} · {item.batchNumber || "No batch"}</div>
                    </td>
                    <td style={{ padding: "14px 18px", fontSize: 13 }}><span style={{ color: "#d94f3d", fontWeight: 700 }}>{item.stockQty}</span><span style={{ color: "#8aa08a" }}> / {item.maxStock} {item.unit || "units"}</span></td>
                    <td style={{ padding: "14px 18px", fontSize: 13, color: "#4a6741" }}>{item.maxStock} {item.unit || "units"}</td>
                    <td style={{ padding: "14px 18px", fontSize: 12, color: "#4a6741" }}>{item.supplierName || "—"}</td>
                    <td style={{ padding: "14px 18px", textAlign: "right", fontSize: 13, fontWeight: 600 }}>{+item.unitPrice > 0 ? fmt(item.unitPrice) : "—"}</td>
                    <td style={{ padding: "14px 18px" }}>
                      <input type="number" min="1" value={item.orderQty} onChange={e => updateQty(item._key, e.target.value)}
                        style={{ width: 72, padding: "6px 10px", border: "1.5px solid #e2e8e2", borderRadius: 7, fontFamily: "'Outfit',sans-serif", fontSize: 13, fontWeight: 600, color: "#1a2e1a", background: "#f0f4f0", textAlign: "center", outline: "none" }} />
                    </td>
                    <td style={{ padding: "14px 18px", textAlign: "right", fontWeight: 700, color: "#1a2e1a" }}>{+item.unitPrice > 0 ? fmt((+item.unitPrice) * item.orderQty) : "—"}</td>
                    <td style={{ padding: "14px 18px", textAlign: "center" }}>
                      <button onClick={() => removeItem(item._key)} style={{ background: "none", border: "none", cursor: "pointer", color: "#8aa08a", fontSize: 16, padding: "4px 8px", borderRadius: 6 }}>✕</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Notes + Summary */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 300px", gap: 20, alignItems: "start" }}>
            <div style={{ background: "#fff", border: "1.5px solid #e2e8e2", borderRadius: 14, padding: "20px 24px" }}>
              <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 12, color: "#1a2e1a" }}>📝 Order Notes</div>
              <textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Add notes for the supplier (optional)…"
                style={{ width: "100%", height: 80, border: "1.5px solid #e2e8e2", borderRadius: 8, padding: "10px 14px", fontFamily: "'Outfit',sans-serif", fontSize: 13, color: "#1a2e1a", background: "#f0f4f0", resize: "none", outline: "none" }} />
              <div style={{ display: "flex", gap: 8, marginTop: 10, alignItems: "center" }}>
                <span style={{ fontSize: 12, color: "#8aa08a" }}>Expected delivery:</span>
                <input type="date" value={deliveryDate} onChange={e => setDeliveryDate(e.target.value)}
                  style={{ border: "1.5px solid #e2e8e2", borderRadius: 6, padding: "4px 10px", fontFamily: "'Outfit',sans-serif", fontSize: 12, color: "#1a2e1a", outline: "none" }} />
              </div>
            </div>
            <div style={{ background: "#fff", border: "1.5px solid #e2e8e2", borderRadius: 16, padding: "24px 28px" }}>
              <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 16, color: "#1a2e1a" }}>Order Summary</div>
              {[["Items", `${items.length} medicines`], ["Total Units", `${totalUnits} units`], ["Subtotal", subtotal > 0 ? fmt(subtotal) : "—"], ["GST (12%)", subtotal > 0 ? fmt(gst) : "—"]].map(([k, v]) => (
                <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid #edf2ed", fontSize: 13 }}>
                  <span style={{ color: "#4a6741" }}>{k}</span><span style={{ fontWeight: 600 }}>{v}</span>
                </div>
              ))}
              <div style={{ display: "flex", justifyContent: "space-between", paddingTop: 14, fontSize: 16, fontWeight: 800 }}>
                <span style={{ color: "#4a6741" }}>Grand Total</span>
                <span style={{ color: "#1e4d2b" }}>{subtotal > 0 ? fmt(total) : "—"}</span>
              </div>
            </div>
          </div>

          {/* ── Action footer ── */}
          <div style={{ background: "#fff", border: "1.5px solid #e2e8e2", borderRadius: 16, padding: "20px 24px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ fontSize: 13, color: "#4a6741", flex: 1, marginRight: 24 }}>
              {status === "done" && <span style={{ color: "#1e7d4a", fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}><Ic.Check s={16} />Order saved to Firebase! Redirecting to Reorder module…</span>}
              {status === "error" && <span style={{ color: "#d94f3d", fontWeight: 600 }}>⚠ Save failed — please check your connection and try again.</span>}
              {(status === "idle" || status === "saving") && <>Review the quantities above, then click <strong style={{ color: "#1a2e1a" }}>Confirm & Generate Bill</strong> to save the order and open the purchase bill in the Reorder module.</>}
            </div>
            <div style={{ display: "flex", gap: 10, flexShrink: 0 }}>
              <button onClick={onBack} disabled={status === "saving" || status === "done"} style={{ ...btnGhost, opacity: (status === "saving" || status === "done") ? 0.5 : 1 }}>Cancel</button>
              <button onClick={handleConfirm} disabled={status !== "idle" || items.length === 0}
                style={{ ...btnPrimary, minWidth: 210, justifyContent: "center", opacity: (status !== "idle" || items.length === 0) ? 0.7 : 1 }}>
                {status === "saving" ? "Saving to Firebase…" : status === "done" ? "✓ Redirecting to Reorder…" : "Confirm & Generate Bill →"}
              </button>
            </div>
          </div>
        </>
      }
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// VIEW 3: Expiry Disposal
// ✅ On confirm:
//   1. PATCHes stockQty = 0 for each item in Firebase /stock/{key}
//   2. Saves disposal audit to Firebase /disposals
//   3. navigate("/stock-ledger") so user sees zeroed quantities immediately
// ─────────────────────────────────────────────────────────────────────────────
function ExpiryPage({ stockItems, onBack, navigate }) {
  const rawExpiry = stockItems.filter(i => { const d = daysUntilExpiry(i.expiryDate); return d !== null && d <= 30; }).sort((a, b) => daysUntilExpiry(a.expiryDate) - daysUntilExpiry(b.expiryDate));
  const [items, setItems] = useState(() => rawExpiry.map(i => ({ ...i, disposeQty: +i.stockQty })));
  const [reason, setReason] = useState("Near expiry — ≤ 7 days remaining");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState("idle"); // idle | saving | done | error
  const [progress, setProgress] = useState({ done: 0, total: 0 });

  const updateQty = (k, v) => setItems(p => p.map(i => i._key === k ? { ...i, disposeQty: Math.max(0, parseInt(v) || 0) } : i));
  const removeItem = (k) => setItems(p => p.filter(i => i._key !== k));

  const totalWriteoff = items.reduce((s, i) => s + (+i.unitPrice || 0) * i.disposeQty, 0);
  const totalUnits = items.reduce((s, i) => s + i.disposeQty, 0);
  const critCount = items.filter(i => daysUntilExpiry(i.expiryDate) <= 5).length;

  const handleConfirmDisposal = async () => {
    if (items.length === 0 || status !== "idle") return;
    setStatus("saving");
    setProgress({ done: 0, total: items.length });
    try {
      // 1️⃣ PATCH each item's stockQty to 0 in Firebase /stock
      for (let idx = 0; idx < items.length; idx++) {
        if (items[idx].disposeQty > 0) {
          await zeroStockInFirebase(items[idx]._key);
        }
        setProgress({ done: idx + 1, total: items.length });
      }

      // 2️⃣ Save disposal audit record
      await saveDisposalAudit({
        date: new Date().toISOString(),
        reason,
        notes,
        totalWriteOff: +totalWriteoff.toFixed(2),
        items: items.map(i => ({
          medicineName: i.medicineName,
          batchNumber: i.batchNumber || "—",
          expiryDate: i.expiryDate,
          disposeQty: i.disposeQty,
          unitPrice: +i.unitPrice || 0,
          writeOff: +((+i.unitPrice || 0) * i.disposeQty).toFixed(2),
          _key: i._key,
        })),
      });

      setStatus("done");

      // 3️⃣ Navigate to /stock-ledger — stockQty is now 0 for disposed items
      setTimeout(() => navigate("/stock-ledger"), 900);
    } catch (err) {
      console.error(err);
      setStatus("error");
      setTimeout(() => setStatus("idle"), 2500);
    }
  };

  const th = { padding: "13px 18px", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.8px", color: "#8aa08a" };

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: "36px 40px 60px", display: "flex", flexDirection: "column", gap: 24 }}>
      <button onClick={onBack} style={{ ...btnGhost, background: "none", border: "none", padding: "6px 0", width: "fit-content" }}><Ic.Left s={14} /> Back to Alert Center</button>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <SectionTag text="HackFusionRx · Expiry Management" />
          <h1 style={{ fontSize: 26, fontWeight: 800, letterSpacing: "-0.5px", color: "#1a2e1a" }}>Expiry List — Disposal Order</h1>
          <p style={{ fontSize: 13, color: "#8aa08a", marginTop: 4 }}>{items.length} item{items.length !== 1 ? "s" : ""} auto-pulled from Firebase · Confirming sets their stock to 0 in the Stock Ledger</p>
        </div>
        {critCount > 0 && <div style={{ display: "flex", alignItems: "center", gap: 7, background: "#fffbf0", border: "1px solid #fde8aa", borderRadius: 20, padding: "7px 14px", fontSize: 12, color: "#b87a00", fontWeight: 500 }}>⚠️ {critCount} item{critCount !== 1 ? "s" : ""} expire within 5 days</div>}
      </div>

      {items.length === 0
        ? <EmptyCard icon="🎉" title="No medicines expiring soon!" sub="All stock has expiry dates beyond 30 days." />
        : <>
          {/* Items table */}
          <div style={{ background: "#fff", border: "1.5px solid #e2e8e2", borderRadius: 16, overflow: "hidden" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ background: "#f7faf7", borderBottom: "1.5px solid #e2e8e2" }}>
                  {["#", "Medicine", "Batch No.", "Expiry Date", "Days Left", "Units to Dispose", "Unit Value", "Write-off", ""].map(h => (
                    <th key={h} style={{ ...th, textAlign: (h === "Write-off" || h === "Unit Value") ? "right" : "left" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((item, i) => {
                  const d = daysUntilExpiry(item.expiryDate);
                  const uc = d <= 0 ? "#d94f3d" : d <= 5 ? "#d94f3d" : d <= 14 ? "#b87a00" : "#1e7d4a";
                  return (
                    <tr key={item._key} style={{ borderBottom: "1px solid #edf2ed" }}>
                      <td style={{ padding: "14px 18px", fontSize: 12, color: "#8aa08a" }}>{i + 1}</td>
                      <td style={{ padding: "14px 18px" }}><div style={{ fontWeight: 600, color: "#1a2e1a" }}>{item.medicineName}</div><div style={{ fontSize: 11, color: "#8aa08a" }}>{item.category}</div></td>
                      <td style={{ padding: "14px 18px", fontSize: 12, color: "#4a6741" }}>{item.batchNumber || "—"}</td>
                      <td style={{ padding: "14px 18px", fontWeight: 600, color: "#1a2e1a" }}>{fmtDate(item.expiryDate)}</td>
                      <td style={{ padding: "14px 18px" }}><span style={{ color: uc, fontWeight: 700 }}>{d <= 0 ? "EXPIRED" : `${d} days`}</span></td>
                      <td style={{ padding: "14px 18px" }}>
                        <input type="number" min="0" max={item.stockQty} value={item.disposeQty} onChange={e => updateQty(item._key, e.target.value)}
                          style={{ width: 72, padding: "6px 10px", border: "1.5px solid #e2e8e2", borderRadius: 7, fontFamily: "'Outfit',sans-serif", fontSize: 13, fontWeight: 600, color: "#1a2e1a", background: "#f0f4f0", textAlign: "center", outline: "none" }} />
                      </td>
                      <td style={{ padding: "14px 18px", textAlign: "right", fontSize: 13, fontWeight: 600 }}>{+item.unitPrice > 0 ? fmt(item.unitPrice) : "—"}</td>
                      <td style={{ padding: "14px 18px", textAlign: "right", fontWeight: 700, color: "#d94f3d" }}>{+item.unitPrice > 0 ? fmt((+item.unitPrice) * item.disposeQty) : "—"}</td>
                      <td style={{ padding: "14px 18px", textAlign: "center" }}>
                        <button onClick={() => removeItem(item._key)} style={{ background: "none", border: "none", cursor: "pointer", color: "#8aa08a", fontSize: 16, padding: "4px 8px", borderRadius: 6 }}>✕</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Reason + Summary */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 300px", gap: 20, alignItems: "start" }}>
            <div style={{ background: "#fff", border: "1.5px solid #e2e8e2", borderRadius: 14, padding: "20px 24px" }}>
              <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 12, color: "#1a2e1a" }}>📋 Disposal Reason</div>
              <select value={reason} onChange={e => setReason(e.target.value)}
                style={{ width: "100%", border: "1.5px solid #e2e8e2", borderRadius: 8, padding: "9px 14px", fontFamily: "'Outfit',sans-serif", fontSize: 13, color: "#1a2e1a", marginBottom: 10, background: "#f0f4f0", outline: "none" }}>
                <option>Near expiry — ≤ 7 days remaining</option>
                <option>Expired — Past expiry date</option>
                <option>Damaged packaging</option>
                <option>Recall by manufacturer</option>
              </select>
              <textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Additional notes for the disposal record…"
                style={{ width: "100%", height: 72, border: "1.5px solid #e2e8e2", borderRadius: 8, padding: "10px 14px", fontFamily: "'Outfit',sans-serif", fontSize: 13, color: "#1a2e1a", background: "#f0f4f0", resize: "none", outline: "none" }} />
            </div>
            <div style={{ background: "#fff", border: "1.5px solid #e2e8e2", borderRadius: 16, padding: "24px 28px" }}>
              <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 16, color: "#1a2e1a" }}>Disposal Summary</div>
              {[["Items", `${items.length} medicines`], ["Total Units", `${totalUnits} units`]].map(([k, v]) => (
                <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid #edf2ed", fontSize: 13 }}>
                  <span style={{ color: "#4a6741" }}>{k}</span><span style={{ fontWeight: 600 }}>{v}</span>
                </div>
              ))}
              {/* Live progress bar while saving */}
              {status === "saving" && (
                <div style={{ marginTop: 10 }}>
                  <div style={{ fontSize: 11, color: "#8aa08a", marginBottom: 5 }}>Updating stock in Firebase… ({progress.done}/{progress.total})</div>
                  <div style={{ height: 4, background: "#f0f4f0", borderRadius: 4, overflow: "hidden" }}>
                    <div style={{ height: "100%", background: "#b87a00", borderRadius: 4, transition: "width 0.3s", width: `${progress.total ? Math.round(progress.done / progress.total * 100) : 0}%` }} />
                  </div>
                </div>
              )}
              <div style={{ display: "flex", justifyContent: "space-between", paddingTop: 14, fontSize: 16, fontWeight: 800, color: "#d94f3d" }}>
                <span>Total Write-off</span>
                <span>{totalWriteoff > 0 ? fmt(totalWriteoff) : "—"}</span>
              </div>
            </div>
          </div>

          {/* ── Action footer ── */}
          <div style={{ background: "#fff", border: "1.5px solid #e2e8e2", borderRadius: 16, padding: "20px 24px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ fontSize: 13, color: "#4a6741", flex: 1, marginRight: 24 }}>
              {status === "done" && <span style={{ color: "#1e7d4a", fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}><Ic.Check s={16} />Stock set to 0 in Firebase! Redirecting to Stock Ledger…</span>}
              {status === "error" && <span style={{ color: "#d94f3d", fontWeight: 600 }}>⚠ Update failed — please check your connection and try again.</span>}
              {(status === "idle" || status === "saving") && <>⚠️ Confirming will <strong style={{ color: "#1a2e1a" }}>set stockQty = 0</strong> for all listed items directly in Firebase and save a disposal audit record.</>}
            </div>
            <div style={{ display: "flex", gap: 10, flexShrink: 0 }}>
              <button onClick={onBack} disabled={status === "saving" || status === "done"} style={{ ...btnGhost, opacity: (status === "saving" || status === "done") ? 0.5 : 1 }}>Cancel</button>
              <button onClick={handleConfirmDisposal} disabled={status !== "idle" || items.length === 0}
                style={{ ...btnAmber, minWidth: 250, justifyContent: "center", opacity: (status !== "idle" || items.length === 0) ? 0.7 : 1 }}>
                {status === "saving" ? `Updating Firebase… (${progress.done}/${progress.total})` : status === "done" ? "✓ Redirecting to Stock Ledger…" : "Confirm Disposal & Update Stock →"}
              </button>
            </div>
          </div>
        </>
      }
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Sidebar + Topbar
// ─────────────────────────────────────────────────────────────────────────────
function NavItem({ item, isActive, expanded, onClick, danger = false }) {
  const [hov, setHov] = useState(false);
  return (
    <div onClick={onClick} onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)} style={S.navItem(isActive, danger, hov)}>
      <div style={S.iconWrap(isActive, hov)}>{item.icon}</div>
      <span style={S.label(expanded)}>{item.label}</span>
      {item.badge && <span style={S.badge(expanded)}>{item.badge}</span>}
    </div>
  );
}

function Sidebar({ active, onNavigate, onLogout }) {
  const [expanded, setExpanded] = useState(false);
  const navigate = useNavigate();
  const go = (item) => { navigate(item.path !== "/" ? item.path : "/"); onNavigate(item.key); };
  return (
    <nav style={S.sidebar(expanded)} onMouseEnter={() => setExpanded(true)} onMouseLeave={() => setExpanded(false)}>
      <div style={S.logo}>Rx</div>
      {NAV.map((item, i) => item === null ? <div key={`d${i}`} style={S.divider(expanded)} /> : <NavItem key={item.key} item={item} isActive={active === item.key} expanded={expanded} onClick={() => go(item)} />)}
      <div style={{ marginTop: "auto", width: "100%" }}>
        <div style={S.divider(expanded)} />
        <NavItem item={{ key: "logout", label: "Logout", icon: <Ic.Logout />, badge: null }} isActive={false} expanded={expanded} onClick={onLogout} danger />
      </div>
    </nav>
  );
}

function Topbar({ displayName, onLogout }) {
  const firstName = (displayName || "User").split(" ")[0];
  const [hov, setHov] = useState(false);
  const h = new Date().getHours();
  const gr = h < 12 ? "Morning" : h < 17 ? "Afternoon" : "Evening";
  return (
    <div style={{ height: 64, background: "#fff", borderBottom: "1px solid #e4ece7", display: "flex", alignItems: "center", padding: "0 28px", gap: 14, flexShrink: 0, position: "sticky", top: 0, zIndex: 50 }}>
      <div style={{ flex: 1, fontFamily: "'Lora',serif", fontSize: "1.3rem", color: "#1a2e25", lineHeight: 1 }}>
        Good <span style={{ color: "#7a9688", fontWeight: 400 }}>{gr}</span>, <strong>{firstName}</strong>
      </div>
      <button style={{ width: 38, height: 38, borderRadius: 10, border: "1.5px solid #e4ece7", background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#7a9688", position: "relative" }}>
        <Ic.Bell s={17} /><span style={{ position: "absolute", top: 7, right: 7, width: 7, height: 7, borderRadius: "50%", background: "#e05c5c", border: "1.5px solid #fff" }} />
      </button>
      <div style={{ display: "flex", alignItems: "center", gap: 9, padding: "5px 14px 5px 5px", border: "1.5px solid #e4ece7", borderRadius: 100, background: "#fff" }}>
        <div style={{ width: 30, height: 30, borderRadius: "50%", background: "linear-gradient(135deg,#2a6049,#1c4232)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 13, fontWeight: 700 }}>{firstName[0]?.toUpperCase()}</div>
        <span style={{ fontSize: 13, fontWeight: 500, color: "#1a2e25" }}>{firstName}</span>
      </div>
      <button onClick={onLogout} onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
        style={{ padding: "7px 14px", background: "none", border: `1.5px solid ${hov ? "#e05c5c" : "#e4ece7"}`, borderRadius: 9, fontFamily: "'Outfit',sans-serif", fontSize: 12.5, fontWeight: 500, color: hov ? "#e05c5c" : "#7a9688", cursor: "pointer", display: "flex", alignItems: "center", gap: 5, transition: "border-color .2s, color .2s" }}>
        <Ic.Logout s={14} /> Sign out
      </button>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ROOT
// ─────────────────────────────────────────────────────────────────────────────
export default function AIAlertsPage() {
  const { displayName } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [section, setSection] = useState("alerts");
  const [currentView, setCurrentView] = useState("alert");
  const [stockItems, setStockItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastScanned, setLastScanned] = useState(null);

  const loadData = async () => {
    setLoading(true);
    setStockItems(await fetchStock());
    setLastScanned(new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }));
    setLoading(false);
  };

  useEffect(() => { loadData(); }, []);

  useEffect(() => {
    const map = { "/billing": "sales", "/customer-history": "customers", "/product-mastery": "product-mastery", "/stock-ledger": "stock-ledger", "/reorder": "purchase", "/ai-alerts": "alerts" };
    if (map[location.pathname]) setSection(map[location.pathname]);
  }, [location.pathname]);

  const handleLogout = async () => { await logout(); navigate("/login"); };
  const showView = (v) => { setCurrentView(v); window.scrollTo(0, 0); };

  const renderPage = () => {
    if (section === "sales" || location.pathname === "/billing") return <BillingPage />;
    if (section === "customers" || location.pathname === "/customer-history") return <CustomerHistory />;
    if (section === "product-mastery" || location.pathname === "/product-mastery") return <ProductMastery />;
    if (section === "stock-ledger" || location.pathname === "/stock-ledger") return <StockLedger />;
    if (section === "purchase" || location.pathname === "/reorder") return <Reorder />;

    // All 3 alert views share the same live stockItems. navigate prop threaded down so
    // child pages can redirect without needing their own useNavigate hook.
    if (currentView === "purchase") return <PurchasePage stockItems={stockItems} onBack={() => showView("alert")} navigate={navigate} />;
    if (currentView === "expiry") return <ExpiryPage stockItems={stockItems} onBack={() => showView("alert")} navigate={navigate} />;
    return (
      <AlertCenter
        stockItems={stockItems} loading={loading} onRefresh={loadData} lastScanned={lastScanned}
        onShowPurchasePage={() => showView("purchase")} onShowExpiryPage={() => showView("expiry")}
      />
    );
  };

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "#f5f7f5" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Lora:wght@400;600;700&family=Outfit:wght@300;400;500;600;700&display=swap');
        @keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
        @keyframes pulse{0%,100%{opacity:1;transform:scale(1);}50%{opacity:0.5;transform:scale(0.8);}}
        @keyframes spin{to{transform:rotate(360deg)}}
        *{box-sizing:border-box;}
        ::-webkit-scrollbar{width:5px}::-webkit-scrollbar-track{background:transparent}::-webkit-scrollbar-thumb{background:rgba(42,96,73,.2);border-radius:3px}
        button,input,select,textarea{font-family:'Outfit',sans-serif;}
      `}</style>
      <Sidebar active={section} onNavigate={setSection} onLogout={handleLogout} />
      <div style={{ marginLeft: 72, flex: 1, display: "flex", flexDirection: "column", height: "100vh", overflow: "hidden" }}>
        <Topbar displayName={displayName} onLogout={handleLogout} />
        <div style={{ flex: 1, overflowY: "auto" }}>{renderPage()}</div>
      </div>
    </div>
  );
}

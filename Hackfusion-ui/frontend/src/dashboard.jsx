// Dashboard.jsx
// Drop into: client/src/pages/Dashboard.jsx
// Requires: react-router-dom, AuthContext (useAuth), firebase logout()
// CSS variables should be set in your global index.css (see bottom of this file)




import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import { logout, fetchTransactions, fetchReorders, fetchStockForAlerts, fetchMedicinesForAlerts } from "./firebase";
import BillingPage from "./billing";
import CustomerHistory from "./cust_hist";
import ProductMastery from "./product-mastery";
import StockLedger from "./stock-ledger";
import Reorder from "./reorder";
import AIAlertsPage from "./ai-alerts";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, Legend,
} from "recharts";




// ─────────────────────────────────────────────────────────────────────────────
// SVG Icons (no emojis — all standard line icons)
// ─────────────────────────────────────────────────────────────────────────────
const IconGrid = ({ s = 17 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" />
    <rect x="3" y="14" width="7" height="7" /><rect x="14" y="14" width="7" height="7" />
  </svg>
);




const IconAI = ({ s = 17 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="3" />
    <path d="M12 1v4M12 19v4M4.22 4.22l2.83 2.83M16.95 16.95l2.83 2.83M1 12h4M19 12h4M4.22 19.78l2.83-2.83M16.95 7.05l2.83-2.83" />
  </svg>
);




const IconCart = ({ s = 17 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" />
    <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
  </svg>
);




const IconTrend = ({ s = 17 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
    <polyline points="17 6 23 6 23 12" />
  </svg>
);




const IconBell = ({ s = 17 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
  </svg>
);




const IconUsers = ({ s = 17 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);




const IconLogout = ({ s = 17 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <polyline points="16 17 21 12 16 7" />
    <line x1="21" y1="12" x2="9" y2="12" />
  </svg>
);




const IconClock = ({ s = 17 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <polyline points="12 6 12 12 16 14" />
  </svg>
);




const IconCal = ({ s = 14 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="4" width="18" height="18" rx="2" />
    <line x1="16" y1="2" x2="16" y2="6" />
    <line x1="8" y1="2" x2="8" y2="6" />
    <line x1="3" y1="10" x2="21" y2="10" />
  </svg>
);




const IconWarn = ({ s = 18 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
);




const IconShield = ({ s = 20 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
  </svg>
);




const IconDoc = ({ s = 16 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
  </svg>
);




const IconBox = ({ s = 16 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
  </svg>
);




const IconTools = ({ s = 18 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
  </svg>
);




const IconSend = ({ s = 16 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="22" y1="2" x2="11" y2="13" />
    <polygon points="22 2 15 22 11 13 2 9 22 2" />
  </svg>
);




const IconDots = ({ s = 16 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /><circle cx="5" cy="12" r="1" />
  </svg>
);




const IconArrow = ({ s = 12 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="5" y1="12" x2="19" y2="12" />
    <polyline points="12 5 19 12 12 19" />
  </svg>
);




const IconBarChart = ({ s = 16 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="20" x2="18" y2="10" />
    <line x1="12" y1="20" x2="12" y2="4" />
    <line x1="6" y1="20" x2="6" y2="14" />
    <line x1="2" y1="20" x2="22" y2="20" />
  </svg>
);




// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────
const getGreeting = () => {
  const h = new Date().getHours();
  if (h < 12) return "Morning";
  if (h < 17) return "Afternoon";
  return "Evening";
};




const todayDate = () =>
  new Date().toLocaleDateString("en-IN", {
    weekday: "short", day: "numeric", month: "long", year: "numeric",
  });




// Today's date as YYYY-MM-DD
const todayISO = () => new Date().toISOString().slice(0, 10);




// Build last-N-days labels
const buildDayLabels = (n) => {
  const days = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }));
  }
  return days;
};




// ─────────────────────────────────────────────────────────────────────────────
// Firebase base URL
// ─────────────────────────────────────────────────────────────────────────────
const FIREBASE_URL = "https://agentic-ai-499ab-default-rtdb.firebaseio.com";




// Load daily sales data (used by chart) — groups transaction totals by date
async function loadSalesData() {
  try {
    const r = await fetch(`${FIREBASE_URL}/transactions.json`);
    const data = await r.json();
    if (!data) return {};
    const byDay = {};
    Object.values(data).forEach((tx) => {
      const date = tx.date ? tx.date.slice(0, 10) : null;
      if (!date) return;
      byDay[date] = (byDay[date] || 0) + (Number(tx.total) || 0);
    });
    return byDay;
  } catch {
    return {};
  }
}




// ─────────────────────────────────────────────────────────────────────────────
// Load today's purchase count from /reorders
// ─────────────────────────────────────────────────────────────────────────────
async function loadTodayPurchaseCount() {
  try {
    const r = await fetch(`${FIREBASE_URL}/reorders.json`);
    const data = await r.json();
    if (!data) return 0;
    const today = todayISO();
    const todayOrders = Object.values(data).filter((order) => {
      if (!order.date) return false;
      return order.date.slice(0, 10) === today;
    });
    const itemCount = todayOrders.reduce((sum, order) => {
      return sum + (Array.isArray(order.items) ? order.items.length : 1);
    }, 0);
    return itemCount;
  } catch {
    return 0;
  }
}




// ─────────────────────────────────────────────────────────────────────────────
// Load today's sales (bill) count from /transactions
// ─────────────────────────────────────────────────────────────────────────────
async function loadTodaySalesCount() {
  try {
    const r = await fetch(`${FIREBASE_URL}/transactions.json`);
    const data = await r.json();
    if (!data) return 0;
    const today = todayISO();
    const todayTxns = Object.values(data).filter((tx) => {
      if (!tx.date) return false;
      return tx.date.slice(0, 10) === today;
    });
    return todayTxns.length;
  } catch {
    return 0;
  }
}




// ─────────────────────────────────────────────────────────────────────────────
// NEW: Load live alert count from Firebase /stock
// Counts items that are low stock (≤25% of max) OR expiring within 30 days
// This keeps the sidebar badge and stat card in sync with AIAlertsPage
// ─────────────────────────────────────────────────────────────────────────────
async function loadLiveAlertCount() {
  try {
    const r = await fetch(`${FIREBASE_URL}/stock.json`);
    const data = await r.json();
    if (!data) return 0;


    const items = Object.values(data);
    const today = new Date();
    today.setHours(0, 0, 0, 0);


    let count = 0;
    const seen = new Set(); // avoid double-counting items that are BOTH low stock AND expiring


    items.forEach((item) => {
      let flagged = false;


      // Low stock: stockQty ≤ 25% of maxStock
      if (+item.stockQty <= +item.maxStock * 0.25) {
        flagged = true;
      }


      // Expiring within 30 days
      if (!flagged && item.expiryDate) {
        const exp = new Date(item.expiryDate);
        exp.setHours(0, 0, 0, 0);
        const daysLeft = Math.ceil((exp - today) / 86400000);
        if (daysLeft <= 30) flagged = true;
      }


      if (flagged) count++;
    });


    return count;
  } catch {
    return 0;
  }
}




// ─────────────────────────────────────────────────────────────────────────────
// Custom Tooltip for bar chart
// ─────────────────────────────────────────────────────────────────────────────
function SalesTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;
  const val = payload[0].value;
  return (
    <div style={{
      background: "#1a2e25", color: "#fff",
      padding: "10px 14px", borderRadius: 10,
      fontSize: 12.5, boxShadow: "0 6px 20px rgba(0,0,0,0.2)",
      lineHeight: 1.6,
    }}>
      <div style={{ fontWeight: 700, marginBottom: 3 }}>{label}</div>
      <div style={{ color: "#6ee7b7" }}>
        ₹{val.toLocaleString("en-IN")} sales
      </div>
    </div>
  );
}




// ─────────────────────────────────────────────────────────────────────────────
// Daily Sales Bar Chart Panel
// ─────────────────────────────────────────────────────────────────────────────
const RANGE_OPTIONS = [7, 14, 30];




function DailySalesChart() {
  const [range, setRange] = useState(14);
  const [salesMap, setSalesMap] = useState({});
  const [loading, setLoading] = useState(true);




  useEffect(() => {
    (async () => {
      setLoading(true);
      const map = await loadSalesData();
      setSalesMap(map);
      setLoading(false);
    })();
  }, []);




  const days = buildDayLabels(range);
  const today = new Date();




  const chartData = days.map((label, i) => {
    const d = new Date();
    d.setDate(today.getDate() - (range - 1 - i));
    const key = d.toISOString().slice(0, 10);
    const val = salesMap[key] || 0;
    const isToday = i === days.length - 1;
    return { day: label, sales: val, isToday };
  });




  const totalInRange = chartData.reduce((s, d) => s + d.sales, 0);
  const todaySales = chartData[chartData.length - 1]?.sales || 0;
  const peakDay = [...chartData].sort((a, b) => b.sales - a.sales)[0];
  const avgSales = range > 0 ? Math.round(totalInRange / range) : 0;




  const hasData = chartData.some(d => d.sales > 0);




  return (
    <div style={{
      background: "var(--card)", border: "1px solid var(--border)",
      borderRadius: 16, padding: "22px 24px",
      animation: "fadeUp 0.4s 0.15s ease both",
    }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: "var(--accent-light)", display: "flex",
            alignItems: "center", justifyContent: "center", color: "var(--accent)",
          }}>
            <IconBarChart s={17} />
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text)", lineHeight: 1.2 }}>Daily Sales</div>
            <div style={{ fontSize: 11.5, color: "var(--muted)" }}>Revenue overview · last {range} days</div>
          </div>
        </div>




        {/* Range toggle */}
        <div style={{ display: "flex", gap: 4 }}>
          {RANGE_OPTIONS.map(r => (
            <button
              key={r}
              onClick={() => setRange(r)}
              style={{
                padding: "5px 12px", borderRadius: 7, border: "1px solid var(--border)",
                background: range === r ? "var(--accent)" : "var(--bg)",
                color: range === r ? "#fff" : "var(--muted)",
                fontSize: 12, fontWeight: 600, cursor: "pointer",
                fontFamily: "inherit", transition: "all 0.13s",
              }}
            >
              {r}d
            </button>
          ))}
        </div>
      </div>




      {/* Summary pills */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10, marginBottom: 20 }}>
        {[
          { label: "Today", value: `₹${todaySales.toLocaleString("en-IN")}`, color: "var(--accent)", bg: "var(--accent-light)" },
          { label: `${range}d Total`, value: `₹${totalInRange.toLocaleString("en-IN")}`, color: "#3a6fd8", bg: "#eef2fc" },
          { label: "Daily Avg", value: `₹${avgSales.toLocaleString("en-IN")}`, color: "var(--amber)", bg: "var(--amber-light)" },
        ].map(({ label, value, color, bg }) => (
          <div key={label} style={{
            background: bg, borderRadius: 10, padding: "10px 14px",
            border: `1px solid ${color}22`,
          }}>
            <div style={{ fontSize: 10.5, color, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.4px", marginBottom: 3 }}>{label}</div>
            <div style={{ fontSize: 16, fontWeight: 800, color, fontFamily: "'Lora',serif" }}>{value}</div>
          </div>
        ))}
      </div>




      {/* Chart */}
      {loading ? (
        <div style={{ height: 220, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--muted)", fontSize: 13 }}>
          Loading sales data…
        </div>
      ) : !hasData ? (
        <div style={{ height: 220, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10, color: "var(--muted)" }}>
          <div style={{ width: 48, height: 48, borderRadius: 14, background: "var(--accent-light)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--accent)" }}>
            <IconBarChart s={22} />
          </div>
          <div style={{ fontSize: 13.5, fontWeight: 600, color: "var(--text)" }}>No sales data yet</div>
          <div style={{ fontSize: 12, maxWidth: 260, textAlign: "center", lineHeight: 1.55 }}>
            Once bills are generated in the Sales module, daily revenue will appear here.
          </div>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={chartData} barSize={range <= 7 ? 28 : range <= 14 ? 20 : 12} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e4ece7" vertical={false} />
            <XAxis
              dataKey="day"
              tick={{ fontSize: 10.5, fill: "#7a9688", fontFamily: "inherit" }}
              axisLine={false} tickLine={false}
              interval={range <= 7 ? 0 : range <= 14 ? 1 : 4}
            />
            <YAxis
              tick={{ fontSize: 10.5, fill: "#7a9688", fontFamily: "inherit" }}
              axisLine={false} tickLine={false}
              tickFormatter={v => v === 0 ? "0" : `₹${(v / 1000).toFixed(0)}k`}
              width={42}
            />
            <Tooltip content={<SalesTooltip />} cursor={{ fill: "rgba(42,96,73,0.06)", radius: 6 }} />
            <Bar dataKey="sales" radius={[5, 5, 0, 0]}>
              {chartData.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={
                    entry.isToday
                      ? "#2a6049"
                      : entry.sales === peakDay?.sales && entry.sales > 0
                        ? "#3aad6e"
                        : "#eaf2ed"
                  }
                  stroke={
                    entry.isToday ? "#1c4232"
                      : entry.sales === peakDay?.sales && entry.sales > 0 ? "#2a8050"
                        : "#c8ddd1"
                  }
                  strokeWidth={1}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}




      {/* Legend */}
      <div style={{ display: "flex", gap: 16, marginTop: 12, justifyContent: "flex-end" }}>
        {[
          { color: "#2a6049", label: "Today" },
          { color: "#3aad6e", label: "Peak day" },
          { color: "#eaf2ed", stroke: "#c8ddd1", label: "Other days" },
        ].map(({ color, stroke, label }) => (
          <div key={label} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11, color: "var(--muted)" }}>
            <div style={{ width: 10, height: 10, borderRadius: 3, background: color, border: stroke ? `1px solid ${stroke}` : "none" }} />
            {label}
          </div>
        ))}
      </div>
    </div>
  );
}




// ─────────────────────────────────────────────────────────────────────────────
// Sidebar nav config
// NOTE: badge is now dynamic — passed in as a prop from root Dashboard
// ─────────────────────────────────────────────────────────────────────────────
const buildNAV = (alertCount) => [
  { key: "dashboard", label: "Dashboard", icon: <IconGrid />, badge: null, path: "/" },
  { key: "ai", label: "AI Assistant", icon: <IconAI />, badge: null, path: "/" },
  null,
  { key: "purchase", label: "Purchase", icon: <IconCart />, badge: null, path: "/reorder" },
  { key: "sales", label: "Sales", icon: <IconTrend />, badge: null, path: "/billing" },
  { key: "product-mastery", label: "Product Mastery", icon: <IconBox />, badge: null, path: "/product-mastery" },
  { key: "stock-ledger", label: "Stock Ledger", icon: <IconDoc />, badge: null, path: "/stock-ledger" },
  // ↓ Live badge count — shows real number of active alerts from Firebase
  { key: "alerts", label: "AI Alerts", icon: <IconBell />, badge: alertCount > 0 ? alertCount : null, path: "/ai-alerts" },
  { key: "customers", label: "Customer History", icon: <IconUsers />, badge: null, path: "/customer-history" },
];




// ─────────────────────────────────────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────────────────────────────────────
const S = {
  sidebar: (expanded) => ({
    width: expanded ? 220 : 72,
    background: "#1a2e25",
    display: "flex", flexDirection: "column",
    alignItems: "center", padding: "20px 0", gap: 4,
    position: "fixed", top: 0, left: 0, bottom: 0, zIndex: 100,
    transition: "width 0.28s cubic-bezier(.22,.68,0,1.1)",
    overflow: "hidden", flexShrink: 0,
  }),
  sidebarLogo: {
    width: 40, height: 40, flexShrink: 0,
    background: "linear-gradient(135deg,#2a6049,#1c4232)",
    borderRadius: 12, display: "flex", alignItems: "center",
    justifyContent: "center", color: "#fff",
    fontSize: 13, fontWeight: 700, letterSpacing: "-0.5px",
    marginBottom: 16,
  },
  divider: (expanded) => ({
    width: expanded ? 180 : 32, height: 1,
    background: "rgba(255,255,255,.10)", margin: "5px 0",
    transition: "width 0.28s", flexShrink: 0,
  }),
  navItem: (isActive, danger, hov) => ({
    width: "100%", display: "flex", alignItems: "center",
    gap: 13, padding: "10px 16px", cursor: "pointer",
    color: danger
      ? (hov ? "rgba(255,120,120,0.9)" : "rgba(255,130,130,0.75)")
      : isActive ? "#fff" : hov ? "rgba(255,255,255,.9)" : "rgba(255,255,255,0.5)",
    background: isActive
      ? "rgba(255,255,255,.10)"
      : hov ? "rgba(255,255,255,.06)" : "transparent",
    borderLeft: isActive ? "3px solid #6ee7b7" : "3px solid transparent",
    whiteSpace: "nowrap", transition: "color 0.18s, background 0.18s",
  }),
  navIconWrap: (isActive, hov) => ({
    width: 40, height: 40, flexShrink: 0,
    display: "flex", alignItems: "center", justifyContent: "center",
    borderRadius: 10,
    background: isActive || hov ? "rgba(255,255,255,.08)" : "transparent",
    transition: "background 0.18s",
  }),
  navLabel: (expanded) => ({
    fontSize: 13.5, fontWeight: 500,
    opacity: expanded ? 1 : 0,
    transform: expanded ? "translateX(0)" : "translateX(-8px)",
    transition: "opacity 0.22s 0.04s, transform 0.22s 0.04s",
    flex: 1,
  }),
  navBadge: (expanded) => ({
    background: "#e05c5c", color: "#fff",
    fontSize: 10, fontWeight: 700,
    padding: "2px 7px", borderRadius: 100,
    flexShrink: 0,
    opacity: expanded ? 1 : 0,
    transition: "opacity 0.22s",
  }),
};




// ─────────────────────────────────────────────────────────────────────────────
// Collapsed sidebar badge dot (visible even when sidebar is collapsed)
// Shows a red dot on the bell icon when alerts > 0, regardless of expanded state
// ─────────────────────────────────────────────────────────────────────────────
function NavItem({ item, isActive, expanded, onClick, danger = false, showDot = false }) {
  const [hov, setHov] = useState(false);
  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={S.navItem(isActive, danger, hov)}
    >
      {/* Icon wrapper with optional red dot for collapsed state */}
      <div style={{ ...S.navIconWrap(isActive, hov), position: "relative" }}>
        {item.icon}
        {/* Red dot — always visible in collapsed sidebar when there are alerts */}
        {showDot && (
          <span style={{
            position: "absolute", top: 6, right: 6,
            width: 7, height: 7, borderRadius: "50%",
            background: "#e05c5c",
            border: "1.5px solid #1a2e25",
            boxShadow: "0 0 6px rgba(224,92,92,0.7)",
          }} />
        )}
      </div>
      <span style={S.navLabel(expanded)}>{item.label}</span>
      {item.badge && (
        <span style={S.navBadge(expanded)}>{item.badge}</span>
      )}
    </div>
  );
}




// ─────────────────────────────────────────────────────────────────────────────
// Sidebar — now receives alertCount to build dynamic NAV
// ─────────────────────────────────────────────────────────────────────────────
function Sidebar({ active, onNavigate, onLogout, alertCount = 0 }) {
  const [expanded, setExpanded] = useState(false);
  const navigate = useNavigate();
  const NAV = buildNAV(alertCount);


  const handleNavClick = (item) => {
    if (item.key === "ai") {
      window.location.href = "http://localhost:5173";
      return;
    }
    if (item.path && item.path !== "/") {
      navigate(item.path);
    } else if (item.path === "/") {
      navigate("/");
    }
    onNavigate(item.key);
  };


  return (
    <nav
      style={S.sidebar(expanded)}
      onMouseEnter={() => setExpanded(true)}
      onMouseLeave={() => setExpanded(false)}
    >
      <div style={S.sidebarLogo}>Rx</div>


      {NAV.map((item, i) =>
        item === null ? (
          <div key={`div-${i}`} style={S.divider(expanded)} />
        ) : (
          <NavItem
            key={item.key}
            item={item}
            isActive={active === item.key}
            expanded={expanded}
            onClick={() => handleNavClick(item)}
            // Show a persistent red dot on the bell icon (collapsed state) if alerts exist
            showDot={item.key === "alerts" && alertCount > 0}
          />
        )
      )}


      <div style={{ marginTop: "auto", width: "100%" }}>
        <div style={S.divider(expanded)} />
        <NavItem
          item={{ key: "logout", label: "Logout", icon: <IconLogout />, badge: null }}
          isActive={false}
          expanded={expanded}
          onClick={onLogout}
          danger
        />
      </div>
    </nav>
  );
}




// ─────────────────────────────────────────────────────────────────────────────
// Topbar
// ─────────────────────────────────────────────────────────────────────────────
function Topbar({ displayName, onLogout, alertCount = 0, onAlertClick }) {
  const firstName = (displayName || "User").split(" ")[0];
  const [hovSignout, setHovSignout] = useState(false);


  return (
    <div style={{
      height: 64, background: "#fff",
      borderBottom: "1px solid var(--border)",
      display: "flex", alignItems: "center",
      padding: "0 28px", gap: 14, flexShrink: 0,
      position: "sticky", top: 0, zIndex: 50,
    }}>
      <div style={{ flex: 1, fontFamily: "'Lora',serif", fontSize: "1.3rem", color: "var(--text)", lineHeight: 1 }}>
        Good <span style={{ color: "var(--muted)", fontWeight: 400 }}>{getGreeting()}</span>,{" "}
        <strong>{firstName}</strong>
      </div>


      {/* Bell button — clickable, navigates to AI Alerts */}
      <button
        onClick={onAlertClick}
        title={alertCount > 0 ? `${alertCount} active alerts` : "No active alerts"}
        style={{
          width: 38, height: 38, borderRadius: 10,
          border: `1.5px solid ${alertCount > 0 ? "rgba(224,92,92,0.4)" : "var(--border)"}`,
          background: alertCount > 0 ? "rgba(224,92,92,0.06)" : "#fff",
          display: "flex", alignItems: "center", justifyContent: "center",
          cursor: "pointer",
          color: alertCount > 0 ? "#e05c5c" : "var(--muted)",
          position: "relative",
          transition: "border-color .2s, color .2s, background .2s",
        }}
      >
        <IconBell s={17} />
        {/* Show count bubble or simple dot */}
        {alertCount > 0 ? (
          <span style={{
            position: "absolute", top: -5, right: -5,
            minWidth: 17, height: 17,
            background: "#e05c5c", color: "#fff",
            fontSize: 10, fontWeight: 700,
            borderRadius: 100, border: "2px solid #fff",
            display: "flex", alignItems: "center", justifyContent: "center",
            padding: "0 3px",
          }}>
            {alertCount > 99 ? "99+" : alertCount}
          </span>
        ) : (
          <span style={{
            position: "absolute", top: 7, right: 7,
            width: 7, height: 7, borderRadius: "50%",
            background: "#e05c5c", border: "1.5px solid #fff",
          }} />
        )}
      </button>


      <div style={{
        display: "flex", alignItems: "center", gap: 9,
        padding: "5px 14px 5px 5px",
        border: "1.5px solid var(--border)", borderRadius: 100,
        background: "#fff",
      }}>
        <div style={{
          width: 30, height: 30, borderRadius: "50%",
          background: "linear-gradient(135deg, var(--accent), var(--accent-dark))",
          display: "flex", alignItems: "center", justifyContent: "center",
          color: "#fff", fontSize: 13, fontWeight: 700,
        }}>
          {firstName[0]?.toUpperCase()}
        </div>
        <span style={{ fontSize: 13, fontWeight: 500, color: "var(--text)" }}>{firstName}</span>
      </div>


      <button
        onClick={onLogout}
        onMouseEnter={() => setHovSignout(true)}
        onMouseLeave={() => setHovSignout(false)}
        style={{
          padding: "7px 14px", background: "none",
          border: `1.5px solid ${hovSignout ? "#e05c5c" : "var(--border)"}`,
          borderRadius: 9,
          fontFamily: "'Outfit',sans-serif", fontSize: 12.5,
          fontWeight: 500,
          color: hovSignout ? "#e05c5c" : "var(--muted)",
          cursor: "pointer",
          display: "flex", alignItems: "center", gap: 5,
          transition: "border-color .2s, color .2s",
        }}
      >
        <IconLogout s={14} /> Sign out
      </button>
    </div>
  );
}




// ─────────────────────────────────────────────────────────────────────────────
// Stat Card
// ─────────────────────────────────────────────────────────────────────────────
function StatCard({ icon, label, value, unit, sub, badge, badgeStyle, accent = false, delay = 0, onClick }) {
  const [hov, setHov] = useState(false);
  return (
    <div
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      onClick={onClick}
      style={{
        background: "var(--card)", border: "1px solid var(--border)",
        borderRadius: 16, padding: "20px 22px",
        animation: `fadeUp 0.4s ${delay}s ease both`,
        boxShadow: hov ? "0 4px 20px rgba(42,96,73,.10)" : "none",
        transition: "box-shadow 0.2s",
        cursor: onClick ? "pointer" : "default",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
          <div style={{
            width: 38, height: 38, borderRadius: 10,
            background: accent ? "rgba(224,92,92,.12)" : "var(--accent-light)",
            display: "flex", alignItems: "center", justifyContent: "center",
            color: accent ? "var(--red)" : "var(--accent)",
          }}>
            {icon}
          </div>
          <span style={{ fontSize: 14, fontWeight: 600, color: "var(--text)" }}>{label}</span>
        </div>
        <button style={{ background: "none", border: "none", cursor: "pointer", color: "var(--muted)", padding: 4 }}>
          <IconDots />
        </button>
      </div>


      <div style={{ marginBottom: 4 }}>
        <span style={{
          fontFamily: "'Lora',serif", fontSize: "2rem", fontWeight: 600,
          color: accent ? "var(--red)" : "var(--text)", lineHeight: 1,
        }}>
          {value}
        </span>
        {unit && <span style={{ fontSize: 14, color: "var(--muted)", marginLeft: 5 }}>{unit}</span>}
      </div>
      <div style={{ fontSize: 12.5, color: "var(--muted)" }}>{sub}</div>


      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        marginTop: 16, paddingTop: 13, borderTop: "1px solid var(--border)",
      }}>
        <span style={{ fontSize: 12.5, color: "var(--accent)", fontWeight: 500, cursor: "pointer", display: "flex", alignItems: "center", gap: 4 }}>
          See Detail <IconArrow s={12} />
        </span>
        <span style={{ fontSize: 11.5, fontWeight: 600, padding: "3px 10px", borderRadius: 100, ...badgeStyle }}>
          {badge}
        </span>
      </div>
    </div>
  );
}




// ─────────────────────────────────────────────────────────────────────────────
// AI Panel
// ─────────────────────────────────────────────────────────────────────────────
const AI_REPLIES = [
  "I'm PharmaAssist AI. Once fully integrated, I can help with drug interactions, stock queries, expiry alerts, and more!",
  "Great question! I'll be able to pull live inventory data once connected to your backend.",
  "I can assist with checking drug interactions, locating medicines, and generating reports.",
  "That's on my roadmap! Full AI integration is coming soon.",
];




function AIPanel({ setAgentActivity }) {
  const [msg, setMsg] = useState("");
  const [chat, setChat] = useState([]);
  const [typing, setTyping] = useState(false);
  const [replyIdx, setReplyIdx] = useState(0);

  const handleSend = () => {
    if (!msg.trim()) return;
    const userMsg = msg.trim();
    setMsg("");
    setChat(c => [...c, { role: "user", text: userMsg }]);
    setTyping(true);

    // Simulate multi-agent flow — each message shows for 3 seconds
    setAgentActivity("🔎 Intent Classifier Agent — analyzing your request…");

    setTimeout(() => {
      setAgentActivity("📦 Inventory Retrieval Agent — scanning stock levels…");

      setTimeout(() => {
        setAgentActivity("💊 Pharmacist Agent — formulating response…");

        setTimeout(() => {
          setAgentActivity("");
          setChat(c => [...c, { role: "ai", text: AI_REPLIES[replyIdx % AI_REPLIES.length] }]);
          setReplyIdx(i => i + 1);
          setTyping(false);
        }, 3000);
      }, 3000);
    }, 3000);
  };




  return (
    <div style={{
      background: "linear-gradient(145deg,#0f1f18,#162b20,#0e1e17)",
      border: "1px solid rgba(42,96,73,0.4)", borderRadius: 16, padding: 22,
      position: "relative", overflow: "hidden",
      animation: "fadeUp 0.4s 0.3s ease both", display: "flex", flexDirection: "column",
    }}>
      <div style={{ position: "absolute", top: -40, right: -40, width: 160, height: 160, borderRadius: "50%", background: "radial-gradient(circle,rgba(42,96,73,.35) 0%,transparent 70%)", pointerEvents: "none" }} />


      <div style={{ fontSize: 13.5, fontWeight: 600, color: "#fff", display: "flex", alignItems: "center", gap: 8, marginBottom: 14, position: "relative", zIndex: 1 }}>
        <span style={{ background: "rgba(110,231,183,.15)", border: "1px solid rgba(110,231,183,.3)", borderRadius: 6, padding: "2px 7px", fontSize: 10, color: "#6ee7b7", letterSpacing: ".05em", textTransform: "uppercase" }}>AI</span>
        Powered Assistant
        <span style={{ marginLeft: "auto", fontSize: 10, color: "rgba(255,255,255,.3)", fontWeight: 400 }}>PharmaAssist AI</span>
      </div>


      <div style={{
        width: 76, height: 76, borderRadius: "50%",
        background: "radial-gradient(circle at 35% 35%,#4dd9ac,#0f5c3a 60%,#050e09)",
        margin: "0 auto 12px",
        display: "flex", alignItems: "center", justifyContent: "center",
        animation: "orbPulse 3s ease-in-out infinite",
        position: "relative", zIndex: 1,
      }}>
        <IconAI s={28} />
      </div>


      <div style={{ position: "relative", zIndex: 1, flex: 1, marginBottom: 12, minHeight: 60, maxHeight: 120, overflowY: "auto" }}>
        {chat.length === 0 && (
          <div style={{ fontSize: 12.5, color: "rgba(255,255,255,.45)", textAlign: "center" }}>
            Hello! How can I assist your pharmacy today?
          </div>
        )}
        {chat.map((m, i) => (
          <div key={i} style={{ marginBottom: 8, display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start" }}>
            <div style={{
              background: m.role === "user" ? "rgba(42,96,73,.5)" : "rgba(255,255,255,.08)",
              borderRadius: m.role === "user" ? "10px 10px 2px 10px" : "10px 10px 10px 2px",
              padding: "7px 11px", maxWidth: "85%",
              fontSize: 12, color: m.role === "user" ? "#e0f5ea" : "rgba(255,255,255,.75)", lineHeight: 1.45,
            }}>
              {m.text}
            </div>
          </div>
        ))}
        {typing && (
          <div style={{ display: "flex", gap: 5, padding: "6px 10px" }}>
            {[0, 1, 2].map(i => (
              <div key={i} style={{ width: 6, height: 6, borderRadius: "50%", background: "rgba(110,231,183,.5)", animation: `blink 1s ${i * 0.2}s infinite` }} />
            ))}
          </div>
        )}
      </div>


      <div style={{ display: "flex", gap: 8, position: "relative", zIndex: 1 }}>
        <input
          value={msg}
          onChange={e => setMsg(e.target.value)}
          onKeyDown={e => e.key === "Enter" && handleSend()}
          placeholder="Ask about drugs, stock, interactions…"
          style={{
            flex: 1, background: "rgba(255,255,255,.08)",
            border: "1px solid rgba(255,255,255,.12)", borderRadius: 9,
            padding: "9px 12px", fontFamily: "'Outfit',sans-serif",
            fontSize: 12.5, color: "#fff", outline: "none",
          }}
        />
        <button
          onClick={handleSend}
          style={{
            width: 36, height: 36,
            background: "linear-gradient(135deg,#3aad6e,#2a6049)",
            border: "none", borderRadius: 9,
            display: "flex", alignItems: "center", justifyContent: "center",
            color: "#fff", cursor: "pointer",
          }}
        >
          <IconSend s={15} />
        </button>
      </div>
    </div>
  );
}




// ─────────────────────────────────────────────────────────────────────────────
// Dashboard home content — fetches live purchase + sales + ALERT counts
// ─────────────────────────────────────────────────────────────────────────────
function DashboardContent({ displayName, alertCount = 0, alertCountLoading = false, onAlertsClick }) {
  const [purchaseCount, setPurchaseCount] = useState(null);
  const [salesCount, setSalesCount] = useState(null);


  useEffect(() => {
    Promise.all([loadTodayPurchaseCount(), loadTodaySalesCount()])
      .then(([purchases, sales]) => {
        setPurchaseCount(purchases);
        setSalesCount(sales);
      })
      .catch(() => {
        setPurchaseCount(0);
        setSalesCount(0);
      });
  }, []);


  const getAlertBadge = () => {
    if (alertCountLoading) return { badge: "Loading…", badgeStyle: { background: "#f0f5f2", color: "var(--muted)" } };
    if (alertCount === 0) return { badge: "All Clear", badgeStyle: { background: "#e8f5e9", color: "#2e7d32" } };
    if (alertCount <= 2) return { badge: "Low", badgeStyle: { background: "#fef6e7", color: "var(--amber)" } };
    return { badge: "Urgent", badgeStyle: { background: "#fdeaea", color: "var(--red)" } };
  };


  const alertInfo = getAlertBadge();
  const alertAccent = alertCount > 0;


  const purchaseVal = purchaseCount === null ? "—" : purchaseCount;
  const salesVal = salesCount === null ? "—" : salesCount;
  // Show "—" while loading alerts
  const alertVal = alertCountLoading ? "—" : alertCount;


  return (
    <div>
      {/* Greeting row */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 24 }}>
        <div>
          <h2 style={{ fontFamily: "'Lora',serif", fontSize: "2rem", color: "var(--text)", lineHeight: 1.2 }}>
            Good <span style={{ color: "var(--muted)", fontWeight: 400 }}>{getGreeting()}</span>,<br />
            <strong>{displayName}</strong>
          </h2>
          <p style={{ fontSize: 13.5, color: "var(--muted)", marginTop: 5 }}>
            Here's what's happening in your pharmacy today.
          </p>
        </div>
        <div style={{
          display: "flex", alignItems: "center", gap: 7,
          padding: "9px 16px", border: "1.5px solid var(--border)",
          borderRadius: 10, background: "var(--card)",
          fontSize: 13, color: "var(--muted)", flexShrink: 0,
        }}>
          <IconCal s={14} /> {todayDate()}
        </div>
      </div>


      {/* Stat cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 16, marginBottom: 20 }}>
        <StatCard
          icon={<IconCart s={18} />}
          label="Purchases"
          value={purchaseVal}
          unit="/Today"
          sub={
            purchaseCount === null ? "Fetching from Firebase…" :
              purchaseCount === 0 ? "No purchases recorded today" :
                `${purchaseCount} medicine line${purchaseCount !== 1 ? "s" : ""} ordered today`
          }
          badge={
            purchaseCount === null ? "Loading" :
              purchaseCount === 0 ? "No data" : "Recorded"
          }
          badgeStyle={
            purchaseCount === null ? { background: "#f0f5f2", color: "var(--muted)" } :
              purchaseCount === 0 ? { background: "#fef6e7", color: "var(--amber)" } :
                { background: "#e8f5e9", color: "#2e7d32" }
          }
          delay={0.05}
        />


        <StatCard
          icon={<IconTrend s={18} />}
          label="Sales"
          value={salesVal}
          unit="/Today"
          sub={
            salesCount === null ? "Fetching from Firebase…" :
              salesCount === 0 ? "No sales recorded today" :
                `${salesCount} transaction${salesCount !== 1 ? "s" : ""} recorded today`
          }
          badge={
            salesCount === null ? "Loading" :
              salesCount === 0 ? "No data" : "Recorded"
          }
          badgeStyle={
            salesCount === null ? { background: "#f0f5f2", color: "var(--muted)" } :
              salesCount === 0 ? { background: "#fef6e7", color: "var(--amber)" } :
                { background: "#e8f5e9", color: "#2e7d32" }
          }
          delay={0.10}
        />


        {/* AI Alerts card — clickable, navigates to AI Alerts page */}
        <StatCard
          icon={<IconWarn s={18} />}
          label="AI Alerts"
          value={alertVal}
          unit="Active"
          sub={
            alertCountLoading ? "Scanning Firebase stock data…" :
              alertCount === 0 ? "All stock levels healthy" :
                `${alertCount} alert${alertCount !== 1 ? "s" : ""} need attention`
          }
          badge={alertInfo.badge}
          badgeStyle={alertInfo.badgeStyle}
          accent={alertAccent}
          delay={0.15}
          onClick={onAlertsClick}
        />
      </div>


      {/* Daily Sales Chart — full width */}
      <DailySalesChart />
    </div>
  );
}




// ─────────────────────────────────────────────────────────────────────────────
// Page placeholder
// ─────────────────────────────────────────────────────────────────────────────
const PAGE_CONFIG = {
  ai: { title: "AI Assistant", icon: <IconAI s={32} />, desc: "Your intelligent pharmacy assistant. Ask questions about drugs, interactions, dosage, or inventory." },
  purchase: { title: "Purchase", icon: <IconCart s={32} />, desc: "Manage inventory purchases, supplier orders, and stock updates here." },
  sales: { title: "Sales", icon: <IconTrend s={32} />, desc: "View and record daily sales transactions, invoices, and revenue analytics." },
  customers: { title: "Customer History", icon: <IconUsers s={32} />, desc: "Browse customer purchase history, prescriptions, and loyalty information." },
};




function PagePlaceholder({ section }) {
  const cfg = PAGE_CONFIG[section] || { title: section, icon: <IconGrid s={32} />, desc: "This section is under development." };
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "65vh", gap: 16, textAlign: "center" }}>
      <div style={{ width: 72, height: 72, borderRadius: 20, background: "var(--accent-light)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--accent)" }}>
        {cfg.icon}
      </div>
      <div>
        <h2 style={{ fontFamily: "'Lora',serif", fontSize: "1.5rem", color: "var(--text)", marginBottom: 8 }}>{cfg.title}</h2>
        <p style={{ fontSize: 14, color: "var(--muted)", maxWidth: 380, lineHeight: 1.65 }}>{cfg.desc}</p>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 24px", background: "var(--accent-light)", border: "1.5px solid var(--border)", borderRadius: 10, fontSize: 13, color: "var(--accent)", fontWeight: 500 }}>
        <IconTools s={16} /> Coming Soon
      </div>
    </div>
  );
}




// ─────────────────────────────────────────────────────────────────────────────
// Alerts Page (static demo — replaced by AIAlertsPage for live data)
// ─────────────────────────────────────────────────────────────────────────────
const ALERTS_DATA = [
  { id: 1, icon: <IconWarn s={20} />, iconBg: "#fdeaea", title: "Low stock: Paracetamol 500mg", titleColor: "var(--red)", sub: "Only 12 strips remaining — reorder threshold is 50 · 2 hours ago", delay: 0.05 },
  { id: 2, icon: <IconCal s={20} />, iconBg: "#fef6e7", title: "Expiry alert: Amoxicillin 250mg", titleColor: "var(--amber)", sub: "Batch #A4821 expires in 14 days · 5 hours ago", delay: 0.10 },
  { id: 3, icon: <IconShield s={20} />, iconBg: "var(--accent-light)", title: "Drug interaction detected", titleColor: "var(--accent)", sub: "Warfarin + Aspirin prescribed to Patient #0091 — review recommended · 1 day ago", delay: 0.15 },
];




function AlertsPage() {
  const [alerts, setAlerts] = useState(ALERTS_DATA);
  const [dismissing, setDismissing] = useState(null);


  const dismiss = (id) => {
    setDismissing(id);
    setTimeout(() => {
      setAlerts(a => a.filter(x => x.id !== id));
      setDismissing(null);
    }, 300);
  };


  return (
    <div>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 20 }}>
        <div>
          <h2 style={{ fontFamily: "'Lora',serif", fontSize: "1.6rem", color: "var(--text)", lineHeight: 1.2 }}>
            AI <span style={{ color: "var(--muted)", fontWeight: 400 }}>Alerts</span>
          </h2>
          <p style={{ fontSize: 13.5, color: "var(--muted)", marginTop: 5 }}>{alerts.length} alerts need your attention</p>
        </div>
      </div>


      {alerts.map(alert => (
        <div
          key={alert.id}
          style={{
            background: "var(--card)", border: "1px solid var(--border)",
            borderRadius: 14, padding: "18px 20px",
            display: "flex", alignItems: "center", gap: 14,
            marginBottom: 10,
            animation: `fadeUp 0.3s ${alert.delay}s ease both`,
            opacity: dismissing === alert.id ? 0 : 1,
            transform: dismissing === alert.id ? "translateX(20px)" : "none",
            transition: "opacity .3s, transform .3s",
          }}
        >
          <div style={{ width: 42, height: 42, borderRadius: 12, background: alert.iconBg, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text)", flexShrink: 0 }}>
            {alert.icon}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: alert.titleColor, marginBottom: 3 }}>{alert.title}</div>
            <div style={{ fontSize: 12.5, color: "var(--muted)" }}>{alert.sub}</div>
          </div>
          <button
            onClick={() => dismiss(alert.id)}
            style={{
              marginLeft: "auto", flexShrink: 0,
              background: "none", border: "1.5px solid var(--border)",
              borderRadius: 8, padding: "6px 12px",
              fontSize: 12, fontWeight: 500, color: "var(--muted)",
              cursor: "pointer", fontFamily: "'Outfit',sans-serif",
            }}
          >
            Dismiss
          </button>
        </div>
      ))}


      {alerts.length === 0 && (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "64px 0", gap: 12, textAlign: "center" }}>
          <div style={{ width: 56, height: 56, borderRadius: 16, background: "var(--accent-light)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--accent)" }}>
            <IconBell s={24} />
          </div>
          <div style={{ fontSize: 15, fontWeight: 600, color: "var(--text)" }}>All clear!</div>
          <div style={{ fontSize: 13, color: "var(--muted)" }}>No active alerts right now.</div>
        </div>
      )}
    </div>
  );
}




// ─────────────────────────────────────────────────────────────────────────────
// ROOT DASHBOARD COMPONENT
// Alert count is fetched ONCE here at the root level and threaded down to:
//   • Sidebar  → live badge number on "AI Alerts" nav item
//   • Topbar   → bell icon count bubble (clickable → navigates to alerts)
//   • DashboardContent → "AI Alerts" stat card value
// ─────────────────────────────────────────────────────────────────────────────
export default function Dashboard() {
  const { displayName } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [section, setSection] = useState("dashboard");

  // ── Live alert count state ──
  const [alertCount, setAlertCount] = useState(0);
  const [alertCountLoading, setAlertCountLoading] = useState(true);

  // ── Global Agent Activity ──
  const [agentActivity, setAgentActivity] = useState("");

  // Fetch alert count on mount (and expose a refresh fn)
  const refreshAlertCount = async () => {
    setAlertCountLoading(true);
    const count = await loadLiveAlertCount();
    setAlertCount(count);
    setAlertCountLoading(false);
  };

  useEffect(() => {
    refreshAlertCount();
  }, []);

  React.useEffect(() => {
    if (location.pathname === "/billing") setSection("sales");
    if (location.pathname === "/customer-history") setSection("customers");
    if (location.pathname === "/product-mastery") setSection("product-mastery");
    if (location.pathname === "/stock-ledger") setSection("stock-ledger");
    if (location.pathname === "/reorder") setSection("purchase");
    if (location.pathname === "/ai-alerts") setSection("alerts");
    // Refresh count whenever user navigates back to dashboard
    // (e.g. after confirming a disposal that zeros stock)
    if (location.pathname === "/") refreshAlertCount();
  }, [location.pathname]);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  // Navigate to AI Alerts page (used by topbar bell and alert stat card)
  const handleAlertsClick = () => {
    navigate("/ai-alerts");
    setSection("alerts");
  };

  const renderPage = () => {
    if (section === "dashboard" || location.pathname === "/")
      return (
        <DashboardContent
          displayName={displayName || "User"}
          alertCount={alertCount}
          alertCountLoading={alertCountLoading}
          onAlertsClick={handleAlertsClick}
        />
      );
    if (section === "sales" || location.pathname === "/billing") return <BillingPage />;
    if (section === "customers" || location.pathname === "/customer-history") return <CustomerHistory />;
    if (section === "product-mastery" || location.pathname === "/product-mastery") return <ProductMastery />;
    if (section === "stock-ledger" || location.pathname === "/stock-ledger") return <StockLedger />;
    if (section === "purchase" || location.pathname === "/reorder") return <Reorder />;
    if (section === "ai") return (
      <div>
        <div style={{ marginBottom: 24 }}>
          <h2 style={{ fontFamily: "'Lora',serif", fontSize: "1.6rem", color: "var(--text)", lineHeight: 1.2 }}>
            AI <span style={{ color: "var(--muted)", fontWeight: 400 }}>Assistant</span>
          </h2>
          <p style={{ fontSize: 13.5, color: "var(--muted)", marginTop: 5 }}>
            Your intelligent pharmacy assistant for sales and inventory management.
          </p>
        </div>
        <AIPanel setAgentActivity={setAgentActivity} />
      </div>
    );
    if (section === "alerts") return <AIAlertsPage />;
    return <PagePlaceholder section={section} />;
  };


  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "var(--bg)" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Lora:wght@400;600;700&family=Outfit:wght@300;400;500;600;700&display=swap');
        @keyframes fadeUp   { from{opacity:0;transform:translateY(12px)} to{opacity:1;transform:translateY(0)} }
        @keyframes orbPulse { 0%,100%{box-shadow:0 0 30px rgba(77,217,172,.25),0 0 60px rgba(42,96,73,.2)} 50%{box-shadow:0 0 50px rgba(77,217,172,.4),0 0 90px rgba(42,96,73,.3)} }
        @keyframes blink    { 0%,100%{opacity:.2} 50%{opacity:1} }
        ::-webkit-scrollbar{width:5px} ::-webkit-scrollbar-track{background:transparent} ::-webkit-scrollbar-thumb{background:rgba(42,96,73,.2);border-radius:3px}
      `}</style>


      {/* Sidebar gets live alertCount → drives the dynamic badge number */}
      <Sidebar
        active={section}
        onNavigate={setSection}
        onLogout={handleLogout}
        alertCount={alertCount}
      />


      <div style={{ marginLeft: 72, flex: 1, display: "flex", flexDirection: "column", height: "100vh", overflow: "hidden" }}>
        {/* Topbar gets alertCount → drives the bell bubble + click handler */}
        <Topbar
          displayName={displayName}
          onLogout={handleLogout}
          alertCount={alertCount}
          onAlertClick={handleAlertsClick}
        />
        <div style={{ flex: 1, overflowY: "auto", padding: 28 }}>
          {renderPage()}
          {/* Global Agent Activity Indicator */}
          {agentActivity && (
            <div style={{
              position: 'fixed', bottom: 30, left: '50%', transform: 'translateX(-50%)',
              background: '#1a2e25', color: '#fff', padding: '10px 20px', borderRadius: 40,
              boxShadow: '0 8px 30px rgba(26,46,37,0.4)', zIndex: 9999, display: 'flex', alignItems: 'center', gap: 12,
              fontFamily: "'Inter', sans-serif", fontSize: 13, fontWeight: 500, letterSpacing: '0.3px',
              animation: 'fadeUp 0.3s ease-out forwards'
            }}>
              <style>{`@keyframes pulseDot { 0%,100%{transform:scale(1);opacity:1} 50%{transform:scale(1.3);opacity:0.6} }`}</style>
              <div style={{ width: 8, height: 8, background: '#4dd9ac', borderRadius: '50%', animation: 'pulseDot 1.5s infinite' }} />
              <div>
                <span style={{ color: '#4dd9ac', fontWeight: 700, marginRight: 6 }}>AI STATUS:</span>
                {agentActivity}
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}




/*
──────────────────────────────────────────────────────────────
  Add these CSS variables to your global index.css or App.css:
  Also run: npm install recharts
──────────────────────────────────────────────────────────────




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
    --amber-light:  #fdf4e7;
    --section-bg:   #f0f5f2;
  }




  * { margin: 0; padding: 0; box-sizing: border-box; }




  body {
    font-family: 'Outfit', sans-serif;
    background: var(--bg);
    color: var(--text);
    min-height: 100vh;
    overflow-x: hidden;
  }
──────────────────────────────────────────────────────────────
*/




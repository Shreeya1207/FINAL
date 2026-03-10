import { useState, useEffect } from "react";

const API = "http://localhost:3001/api";

/* ─── DESIGN TOKENS ─── */
const T = {
  bg: "#f5f7f5",
  card: "#ffffff",
  border: "#e4ece7",
  text: "#1a2e25",
  muted: "#7a9688",
  accent: "#2a6049",
  accentDark: "#1c4232",
  accentLight: "#eaf2ed",
  sectionBg: "#f0f5f2",
  red: "#e05c5c",
  redLight: "#fdf0f0",
  redBorder: "#f5c6c6",
  amber: "#c97c2a",
  amberLight: "#fdf4e7",
  amberBorder: "#f0d9b5",
  blue: "#3b6fc4",
  blueLight: "#eef2fb",
  blueBorder: "#c9d9f0",
};

/* ─── SVG ICONS ─── */
const Icon = {
  search: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  ),
  close: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  ),
  user: (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" /><circle cx="12" cy="7" r="4" />
    </svg>
  ),
  phone: (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 9.8a19.79 19.79 0 01-3.07-8.67A2 2 0 012 1h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L6.91 8.38a16 16 0 006.29 6.29l1.46-1.26a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 15.67v1.25z" />
    </svg>
  ),
  calendar: (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  ),
  pill: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10.5 20H4a2 2 0 01-2-2V6a2 2 0 012-2h16a2 2 0 012 2v7" /><path d="M16 19h6" /><path d="M19 16v6" />
    </svg>
  ),
  chevronRight: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 18 15 12 9 6" />
    </svg>
  ),
  refresh: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="23 4 23 10 17 10" /><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
    </svg>
  ),
};

/* ─── DETAIL PANEL ─── */
function DetailPanel({ customer, orders, onClose }) {
  const custOrders = orders.filter(
    o => o.customer_id === customer.id || o.customer_name?.toLowerCase() === customer.name?.toLowerCase()
  );

  // Group by order_date to create "visits"
  const visitMap = {};
  custOrders.forEach(o => {
    const date = o.order_date || "Unknown";
    if (!visitMap[date]) visitMap[date] = [];
    visitMap[date].push(o);
  });
  const visits = Object.entries(visitMap)
    .sort(([a], [b]) => new Date(b) - new Date(a))
    .map(([date, meds]) => ({
      date,
      medicines: meds,
      total: meds.reduce((s, m) => s + parseFloat(m.total_price || 0), 0),
    }));

  const totalSpent = visits.reduce((s, v) => s + v.total, 0);
  const totalMeds = custOrders.length;

  return (
    <>
      <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(26,46,37,.38)", zIndex: 200, backdropFilter: "blur(3px)" }} />
      <div style={{ position: "fixed", top: 0, right: 0, bottom: 0, width: 620, background: T.card, zIndex: 201, display: "flex", flexDirection: "column", boxShadow: "-12px 0 48px rgba(26,46,37,.14)", fontFamily: "'Outfit',sans-serif", animation: "slideIn .28s cubic-bezier(.22,1,.36,1)" }}>

        {/* Header */}
        <div style={{ background: "linear-gradient(135deg," + T.accentDark + "," + T.accent + ")", padding: "24px 24px 20px", flexShrink: 0, position: "relative", overflow: "hidden" }}>
          <div style={{ position: "absolute", right: -24, top: -24, width: 140, height: 140, background: "rgba(255,255,255,.06)", borderRadius: "50%" }} />
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", position: "relative", zIndex: 1 }}>
            <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
              <div style={{ width: 52, height: 52, borderRadius: "50%", background: "rgba(255,255,255,.18)", border: "2px solid rgba(255,255,255,.3)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, fontWeight: 800, color: "#fff", flexShrink: 0 }}>
                {customer.name?.charAt(0)}
              </div>
              <div>
                <div style={{ color: "#fff", fontWeight: 800, fontSize: 18, marginBottom: 5 }}>{customer.name}</div>
                <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
                  {customer.age && <span style={{ color: "rgba(255,255,255,.75)", fontSize: 12 }}>{customer.age} yrs · {customer.gender}</span>}
                  {customer.phone && <span style={{ color: "rgba(255,255,255,.75)", fontSize: 12, display: "flex", alignItems: "center", gap: 4 }}>{Icon.phone} {customer.phone}</span>}
                </div>
              </div>
            </div>
            <button onClick={onClose} style={{ background: "rgba(255,255,255,.15)", border: "1px solid rgba(255,255,255,.25)", borderRadius: 8, padding: 8, cursor: "pointer", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}>{Icon.close}</button>
          </div>

          {/* Quick stats */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 10, marginTop: 18, position: "relative", zIndex: 1 }}>
            {[
              { label: "Visits", value: visits.length },
              { label: "Total Spent", value: "₹" + totalSpent.toFixed(2) },
              { label: "Rx Visits", value: visits.length },
              { label: "Medicines", value: totalMeds },
            ].map(({ label, value }) => (
              <div key={label} style={{ background: "rgba(255,255,255,.12)", border: "1px solid rgba(255,255,255,.18)", borderRadius: 10, padding: "10px 12px", textAlign: "center" }}>
                <div style={{ color: "#fff", fontWeight: 800, fontSize: 15, letterSpacing: -.3 }}>{value}</div>
                <div style={{ color: "rgba(255,255,255,.6)", fontSize: 10, textTransform: "uppercase", letterSpacing: 1, marginTop: 3 }}>{label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Tabs bar (Purchase History only for now) */}
        <div style={{ display: "flex", borderBottom: "1px solid " + T.border, background: T.card, flexShrink: 0 }}>
          <button style={{ flex: 1, padding: "13px 8px", border: "none", background: "transparent", cursor: "pointer", fontFamily: "'Outfit',sans-serif", fontSize: 13, fontWeight: 700, color: T.accent, borderBottom: "2px solid " + T.accent }}>
            Purchase History
          </button>
        </div>

        {/* Visit list */}
        <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px" }}>
          <div style={{ fontSize: 10, color: T.muted, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 16, fontFamily: "monospace" }}>
            {visits.length} Visit{visits.length !== 1 ? "s" : ""} &nbsp;·&nbsp; {totalMeds} Medicines Total
          </div>

          {visits.length === 0 ? (
            <div style={{ textAlign: "center", color: T.muted, padding: "44px 0", fontSize: 13 }}>No purchase records found.</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {visits.map((visit, vi) => (
                <div key={vi} style={{ border: "1px solid " + T.border, borderRadius: 14, overflow: "hidden" }}>
                  {/* Visit date header */}
                  <div style={{ background: T.sectionBg, padding: "11px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid " + T.border }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ color: T.accent, display: "flex" }}>{Icon.calendar}</span>
                      <span style={{ fontWeight: 700, fontSize: 13, color: T.text }}>{visit.date}</span>
                      <span style={{ fontSize: 11, color: T.muted }}>&nbsp;·&nbsp; {visit.medicines.length} medicine{visit.medicines.length !== 1 ? "s" : ""}</span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ fontWeight: 800, fontSize: 13, color: T.accentDark, fontFamily: "monospace" }}>₹{visit.total.toFixed(2)}</span>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 4, background: T.accentLight, color: T.accent, fontSize: 10, fontWeight: 700, padding: "3px 9px", borderRadius: 20, border: "1px solid " + T.border }}>✓ Rx</span>
                    </div>
                  </div>

                  {/* Medicine rows */}
                  <div style={{ background: T.card }}>
                    {visit.medicines.map((med, mi) => (
                      <div key={med.id || mi} style={{ display: "flex", alignItems: "center", padding: "11px 16px", borderTop: mi === 0 ? "none" : "1px solid " + T.sectionBg }}>
                        <div style={{ width: 22, height: 22, borderRadius: "50%", background: T.accentLight, color: T.accent, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 800, flexShrink: 0, marginRight: 12, fontFamily: "monospace" }}>{mi + 1}</div>
                        <div style={{ flex: 1 }}>
                          <span style={{ fontWeight: 600, fontSize: 13, color: T.text }}>{med.medicine_name}</span>
                          <span style={{ marginLeft: 8, background: T.sectionBg, color: T.muted, fontSize: 10, fontWeight: 600, padding: "2px 8px", borderRadius: 20, border: "1px solid " + T.border }}>Tablet</span>
                        </div>
                        <span style={{ fontSize: 11, color: T.muted, marginRight: 18 }}>Qty: {med.quantity}</span>
                        <span style={{ fontWeight: 700, fontSize: 13, color: T.accentDark, fontFamily: "monospace", minWidth: 70, textAlign: "right" }}>₹{parseFloat(med.total_price || 0).toFixed(2)}</span>
                      </div>
                    ))}

                    {/* Visit subtotal */}
                    <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", padding: "9px 16px", background: T.sectionBg, borderTop: "1px solid " + T.border }}>
                      <span style={{ fontSize: 11, color: T.muted, marginRight: 10 }}>Visit Total</span>
                      <span style={{ fontWeight: 800, fontSize: 14, color: T.accentDark, fontFamily: "monospace" }}>₹{visit.total.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              ))}

              {/* All-time grand total */}
              <div style={{ background: T.accentLight, border: "1px solid " + T.border, borderRadius: 12, padding: "14px 18px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: T.accent }}>All-time Total Spent</span>
                <span style={{ fontSize: 20, fontWeight: 800, color: T.accentDark, fontFamily: "monospace" }}>₹{totalSpent.toFixed(2)}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

/* ─── MAIN PAGE ─── */

/* ─── MAIN PAGE ─── */
export default function CustomerHistory() {
  const [customers, setCustomers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [gender, setGender] = useState("All");
  const [selected, setSelected] = useState(null);

  const load = async () => {
    setLoading(true); setError(null);
    try {
      const [custRes, ordRes] = await Promise.all([
        fetch(`${API}/customers`),
        fetch(`${API}/purchase-history`),
      ]);
      const [custData, ordData] = await Promise.all([custRes.json(), ordRes.json()]);
      setCustomers(Array.isArray(custData) ? custData : []);
      setOrders(Array.isArray(ordData) ? ordData : []);
    } catch (err) {
      setError("Could not connect to backend. Make sure the server is running on port 3001.");
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
    const interval = setInterval(load, 15000); // auto-refresh every 15 seconds
    return () => clearInterval(interval);
  }, []);


  const filtered = customers
    .filter(c => gender === "All" || (c.gender || "").toLowerCase() === gender.toLowerCase())
    .filter(c =>
      (c.name || "").toLowerCase().includes(search.toLowerCase()) ||
      (c.phone || "").includes(search)
    );

  const totalVisits = customers.reduce((s, c) => {
    return s + orders.filter(o => o.customer_id === c.id || o.customer_name?.toLowerCase() === c.name?.toLowerCase()).length;
  }, 0);

  const STATS = [
    { label: "Total Patients", value: customers.length, color: T.blue, bg: T.blueLight, border: T.blueBorder },
    { label: "Total Orders", value: orders.length, color: T.accent, bg: T.accentLight, border: T.border },
    { label: "Total Visits", value: totalVisits, color: T.amber, bg: T.amberLight, border: T.amberBorder },
    { label: "Showing", value: filtered.length, color: T.red, bg: T.redLight, border: T.redBorder },
  ];

  return (
    <div style={{ minHeight: "100vh", background: T.bg, fontFamily: "'Outfit',sans-serif", color: T.text, padding: "28px 28px 60px" }}>
      {selected && <DetailPanel customer={selected} orders={orders} onClose={() => setSelected(null)} />}

      {/* Header */}
      <div style={{ marginBottom: 24, paddingBottom: 22, borderBottom: "1px solid " + T.border, display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
        <div>
          <div style={{ display: "inline-block", fontSize: 11, fontFamily: "monospace", color: T.accent, letterSpacing: 2.5, textTransform: "uppercase", background: T.accentLight, padding: "3px 10px", borderRadius: 20, border: "1px solid " + T.border, marginBottom: 8 }}>HackFusionRx · Patients</div>
          <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800, color: T.text, letterSpacing: -.3 }}>Customer History</h1>
          <p style={{ margin: "5px 0 0", fontSize: 13, color: T.muted }}>Live patient and purchase records from Firebase</p>
        </div>
        <button onClick={load} style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 16px", background: T.accentLight, border: "1px solid " + T.border, borderRadius: 10, color: T.accent, fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "'Outfit',sans-serif" }}>
          {Icon.refresh} Refresh
        </button>
      </div>

      {/* Stat Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14, marginBottom: 22 }}>
        {STATS.map(s => (
          <div key={s.label} style={{ background: T.card, border: "1px solid " + T.border, borderRadius: 14, padding: "18px 22px", borderTop: "3px solid " + s.color }}>
            <div style={{ fontSize: 26, fontWeight: 800, color: s.color, fontFamily: "monospace", letterSpacing: -.5, marginBottom: 4 }}>{s.value}</div>
            <div style={{ fontSize: 12, color: T.muted, fontWeight: 500 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div style={{ background: T.card, border: "1px solid " + T.border, borderRadius: 14, padding: "12px 16px", marginBottom: 16, display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{ position: "relative", flex: 1, maxWidth: 320 }}>
          <span style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: T.muted, display: "flex", pointerEvents: "none" }}>{Icon.search}</span>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name or phone..."
            style={{ width: "100%", padding: "8px 12px 8px 32px", border: "1px solid " + T.border, borderRadius: 9, fontSize: 13, fontFamily: "'Outfit',sans-serif", background: T.sectionBg, color: T.text }} />
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          {["All", "Male", "Female"].map(g => (
            <button key={g} onClick={() => setGender(g)} style={{ padding: "6px 16px", borderRadius: 8, fontSize: 12, fontWeight: gender === g ? 700 : 500, cursor: "pointer", border: "1px solid " + (gender === g ? T.accent : T.border), background: gender === g ? T.accentLight : T.card, color: gender === g ? T.accentDark : T.muted, fontFamily: "'Outfit',sans-serif" }}>{g}</button>
          ))}
        </div>
        <div style={{ marginLeft: "auto", fontSize: 12, color: T.muted, fontFamily: "monospace" }}>{filtered.length} patient{filtered.length !== 1 ? "s" : ""}</div>
      </div>

      {/* Loading / Error */}
      {loading && (
        <div style={{ textAlign: "center", padding: "60px 0", color: T.muted, fontSize: 14 }}>
          <div style={{ width: 24, height: 24, border: "2px solid " + T.border, borderTopColor: T.accent, borderRadius: "50%", animation: "spin 0.8s linear infinite", margin: "0 auto 12px" }} />
          Loading from Firebase…
        </div>
      )}
      {error && (
        <div style={{ background: T.redLight, border: "1px solid " + T.redBorder, borderRadius: 12, padding: "16px 20px", color: T.red, fontSize: 13, marginBottom: 16 }}>⚠️ {error}</div>
      )}

      {/* Table */}
      {!loading && !error && (
        <div style={{ background: T.card, border: "1px solid " + T.border, borderRadius: 16, overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr>
                {["#", "Patient", "Phone", "Email", "Gender", "Last Visit", "Orders", "Action"].map(h => (
                  <th key={h} style={{ padding: "11px 16px", textAlign: "left", fontSize: 10, color: T.muted, textTransform: "uppercase", letterSpacing: 1.5, fontWeight: 700, background: T.sectionBg, borderBottom: "1px solid " + T.border, whiteSpace: "nowrap", fontFamily: "monospace" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((c, idx) => {
                const custOrders = orders.filter(o => o.customer_id === c.id || o.customer_name?.toLowerCase() === c.name?.toLowerCase());
                return (
                  <tr key={c.id} style={{ borderBottom: "1px solid " + T.border, cursor: "default" }}>
                    <td style={{ padding: "13px 16px", color: T.muted, fontFamily: "monospace", fontSize: 12 }}>{idx + 1}</td>
                    <td style={{ padding: "13px 16px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div style={{ width: 34, height: 34, borderRadius: "50%", background: T.accentLight, color: T.accent, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 14, flexShrink: 0 }}>{c.name?.charAt(0)}</div>
                        <div style={{ fontWeight: 700, fontSize: 13, color: T.text }}>{c.name}</div>
                      </div>
                    </td>
                    <td style={{ padding: "13px 16px", fontSize: 12, fontFamily: "monospace" }}>{c.phone || "—"}</td>
                    <td style={{ padding: "13px 16px", fontSize: 12, color: T.muted }}>{c.email || "—"}</td>
                    <td style={{ padding: "13px 16px" }}>
                      {c.gender ? (
                        <span style={{ borderRadius: 20, padding: "3px 10px", fontSize: 11, fontWeight: 700, background: c.gender === "Female" ? "#fdf0f5" : T.blueLight, color: c.gender === "Female" ? "#b03060" : T.blue, border: "1px solid " + (c.gender === "Female" ? "#f5c6d8" : T.blueBorder) }}>{c.gender}</span>
                      ) : <span style={{ fontSize: 11, color: T.muted }}>—</span>}
                    </td>
                    <td style={{ padding: "13px 16px", fontSize: 12, color: T.muted }}>{c.last_visit || "—"}</td>
                    <td style={{ padding: "13px 16px", textAlign: "center" }}>
                      <span style={{ fontWeight: 700, fontSize: 14, color: T.accentDark, fontFamily: "monospace" }}>{custOrders.length}</span>
                    </td>
                    <td style={{ padding: "13px 16px", textAlign: "center" }}>
                      <button onClick={() => setSelected(c)} style={{ display: "inline-flex", alignItems: "center", gap: 4, background: T.accentLight, color: T.accent, border: "1px solid " + T.border, borderRadius: 8, padding: "6px 14px", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "'Outfit',sans-serif" }}>
                        View &nbsp;{Icon.chevronRight}
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && !loading && (
                <tr>
                  <td colSpan={8} style={{ padding: "48px 16px", textAlign: "center", color: T.muted, fontSize: 13 }}>
                    {customers.length === 0 ? "No patients registered yet." : "No patients match your search."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&display=swap');
        *, *::before, *::after { box-sizing:border-box; }
        body { margin:0; background:${T.bg}; font-family:'Outfit',sans-serif; color:${T.text}; }
        input:focus { outline:none; border-color:${T.accent} !important; }
        @keyframes rowIn   { from{opacity:0;transform:translateY(5px)} to{opacity:1;transform:none} }
        @keyframes slideIn { from{opacity:0;transform:translateX(32px)} to{opacity:1;transform:none} }
        @keyframes spin    { to{transform:rotate(360deg)} }
      `}</style>
    </div>
  );
}
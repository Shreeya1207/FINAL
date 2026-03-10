import { useState, useEffect, useRef } from "react";
import { addTransaction, markBillSent, rtdb } from "./firebase";
import { ref, onValue } from "firebase/database";

/* ─────────────────── DESIGN TOKENS ────────────────────────── */
const T = {
  bg: "#f5f7f5",
  card: "#ffffff",
  border: "#e4ece7",
  text: "#1a2e25",
  muted: "#7a9688",
  accent: "#2a6049",
  accentDark: "#1c4232",
  accentLight: "#eaf2ed",
  red: "#e05c5c",
  amber: "#c97c2a",
  sectionBg: "#f0f5f2",
  amberLight: "#fdf4e7",
};

/* ─────────────────── DOWNLOAD HELPER ──────────────────────── */
function downloadBillHTML(t) {
  const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<title>Bill – ${t.patientName}</title>
<style>
  body{font-family:'Segoe UI',sans-serif;background:#f5f7f5;margin:0;padding:40px}
  .wrap{background:#fff;border-radius:16px;max-width:540px;margin:0 auto;padding:40px;box-shadow:0 4px 24px rgba(0,0,0,.08);border:1px solid #e4ece7}
  .top{background:linear-gradient(135deg,#2a6049,#3a8060);color:#fff;border-radius:10px;padding:22px 26px;margin-bottom:28px}
  .top h2{margin:0 0 4px;font-size:20px}.top p{margin:0;font-size:12px;opacity:.8}
  .lbl{font-size:10px;text-transform:uppercase;letter-spacing:1.5px;color:#7a9688;font-family:monospace}
  .grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:26px}
  .f p{margin:3px 0 0;font-size:14px;color:#1a2e25;font-weight:600}
  table{width:100%;border-collapse:collapse;margin-bottom:18px}
  th{background:#eaf2ed;color:#2a6049;font-size:11px;text-transform:uppercase;letter-spacing:1px;padding:9px 12px;text-align:left}
  td{padding:11px 12px;border-bottom:1px solid #f0f5f2;font-size:13px;color:#3a4a5e}
  .tot{display:flex;justify-content:space-between;padding:14px 0 0;border-top:2px solid #eaf2ed;font-weight:700;font-size:16px}
  .amt{color:#2a6049}
  .foot{text-align:center;margin-top:26px;font-size:11px;color:#7a9688}
</style></head><body>
<div class="wrap">
  <div class="top"><h2>HackFusionRx Pharmacy</h2><p>Invoice / Purchase Bill</p></div>
  <div class="lbl" style="margin-bottom:12px">Purchase Summary</div>
  <div class="grid">
    <div class="f"><div class="lbl">Patient</div><p>${t.patientName} — ${t.age}y ${t.gender}</p></div>
    <div class="f"><div class="lbl">Phone</div><p>${t.phone}</p></div>
    <div class="f"><div class="lbl">Email</div><p>${t.email}</p></div>
    <div class="f"><div class="lbl">Date</div><p>${t.date}</p></div>
    <div class="f"><div class="lbl">Bill Type</div><p>${t.type}</p></div>
  </div>
  <table>
    <thead><tr><th>Medicine</th><th>Dosage</th><th>Qty</th><th>Unit Price</th><th>Total</th></tr></thead>
    <tbody><tr>
      <td>${t.medicine}</td><td>${t.dosage}</td><td>${t.quantity} units</td>
      <td>Rs. ${parseFloat(t.unitPrice).toFixed(2)}</td><td><strong>Rs. ${parseFloat(t.total).toFixed(2)}</strong></td>
    </tr></tbody>
  </table>
  <div class="tot"><span>Total Amount</span><span class="amt">Rs. ${parseFloat(t.total).toFixed(2)}</span></div>
  <div class="foot">Thank you for choosing HackFusionRx · Stay healthy!</div>
</div></body></html>`;
  const blob = new Blob([html], { type: "text/html" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "Bill_" + t.patientName.replace(/ /g, "_") + "_" + t.date + ".html";
  a.click();
  URL.revokeObjectURL(url);
}

/* ─────────────────── SEND-BILL MODAL ──────────────────────── */
const API = 'http://localhost:3001/api';

// 3 team pharmacist emails hardcoded as fallback (also stored in Firebase)
const TEAM_EMAILS = [
  { name: 'Shreya', email: 'shreeyakale1207@gmail.com' },
  { name: 'Ishita', email: 'ishitadzope1906@gmail.com' },
  { name: 'Vrushab', email: 'vrushabhjain9172@gmail.com' },
];

function SendBillModal({ t, onClose, onSent }) {
  const [emailTo, setEmailTo] = useState(t.email || '');
  const [status, setStatus] = useState('idle'); // idle | sending | done | error
  const [errMsg, setErrMsg] = useState('');
  const [teamContacts, setTeamContacts] = useState(TEAM_EMAILS);

  // Try to load fresh contacts from backend
  useEffect(() => {
    fetch(`${API}/team-contacts`)
      .then(r => r.json())
      .then(data => { if (Array.isArray(data) && data.length) setTeamContacts(data); })
      .catch(() => { }); // fallback to hardcoded
  }, []);

  async function handleSend() {
    if (status !== 'idle') return;
    if (!emailTo || !emailTo.includes('@')) { setErrMsg('Please enter a valid email'); return; }
    setStatus('sending'); setErrMsg('');
    try {
      const res = await fetch(`${API}/send-bill`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: emailTo, transaction: t })
      });
      const data = await res.json();
      if (data.success) {
        await markBillSent(t.id);
        setStatus('done');
        onSent(t.id);
        setTimeout(onClose, 1800);
      } else {
        setErrMsg(data.error || 'Failed to send');
        setStatus('error');
        setTimeout(() => setStatus('idle'), 3000);
      }
    } catch (err) {
      setErrMsg(err.message);
      setStatus('error');
      setTimeout(() => setStatus('idle'), 3000);
    }
  }

  const btnLabel = status === 'done' ? '✓ Sent!' : status === 'sending' ? 'Sending…' : status === 'error' ? '✗ Failed' : '📧 Send Bill Now';
  const btnBg = status === 'done' ? T.accent : status === 'error' ? T.red : T.accentDark;

  return (
    <div style={m.overlay} onClick={onClose}>
      <div style={m.modal} onClick={e => e.stopPropagation()}>
        <div style={m.head}>
          <div>
            <div style={m.headTitle}>Send Bill</div>
            <div style={m.headSub}>to {t.patientName}</div>
          </div>
          <button style={m.xBtn} onClick={onClose}>✕</button>
        </div>

        <div style={m.body}>
          <div style={m.secLabel}>PURCHASE SUMMARY</div>
          <div style={m.summCard}>
            {[
              ['Patient', `${t.patientName} — ${t.age || '?'}y ${t.gender || ''}`],
              ['Medicine', `${t.medicine} (${t.dosage})`],
              ['Quantity', `${t.quantity} units`],
              ['Unit Price', `₹${parseFloat(t.unitPrice).toFixed(2)}`],
              ['Date', t.date],
            ].map(([k, v]) => (
              <div key={k} style={m.summRow}>
                <span style={m.summKey}>{k}</span>
                <span style={m.summVal}>{v}</span>
              </div>
            ))}
            <div style={m.divider} />
            <div style={m.summRow}>
              <span style={m.summKey}>Total</span>
              <span style={{ ...m.summVal, fontSize: 18, fontWeight: 800, color: T.accent, fontFamily: 'monospace' }}>
                ₹{parseFloat(t.total).toFixed(2)}
              </span>
            </div>
          </div>

          {/* Quick-select team emails */}
          <div style={{ marginTop: 18, marginBottom: 8 }}>
            <div style={{ ...m.secLabel, marginBottom: 8 }}>QUICK SEND TO TEAM</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {teamContacts.map(c => (
                <button key={c.email} onClick={() => setEmailTo(c.email)}
                  style={{ padding: '6px 14px', borderRadius: 20, fontSize: 12, fontWeight: 700, cursor: 'pointer', border: '1.5px solid ' + (emailTo === c.email ? T.accent : T.border), background: emailTo === c.email ? T.accentLight : '#fff', color: emailTo === c.email ? T.accent : T.muted, transition: 'all .15s' }}>
                  {c.name || c.email.split('@')[0]}
                </button>
              ))}
            </div>
          </div>

          {/* Custom email input */}
          <div style={{ marginTop: 14 }}>
            <div style={{ ...m.secLabel, marginBottom: 6 }}>SEND TO EMAIL</div>
            <input
              type="email"
              value={emailTo}
              onChange={e => { setEmailTo(e.target.value); setErrMsg(''); }}
              placeholder="patient@email.com or team email"
              style={{ width: '100%', padding: '10px 14px', border: '1.5px solid ' + (errMsg ? T.red : T.border), borderRadius: 10, fontSize: 14, outline: 'none', boxSizing: 'border-box' }}
            />
            {errMsg && <div style={{ color: T.red, fontSize: 12, marginTop: 4 }}>{errMsg}</div>}
          </div>
        </div>

        <div style={m.foot}>
          <button onClick={onClose} style={{ ...m.cancelBtn }}>Cancel</button>
          <button onClick={handleSend} disabled={status === 'sending'}
            style={{ ...m.sendNowBtn, background: btnBg, cursor: status === 'sending' ? 'default' : 'pointer', opacity: status === 'sending' ? .7 : 1 }}>
            {btnLabel}
          </button>
        </div>
      </div>
    </div>
  );
}


/* ─────────────────── VIEW-BILL MODAL ───────────────────────── */

function ViewBillModal({ t, onClose, openSend }) {
  return (
    <div style={m.overlay} onClick={onClose}>
      <div style={{ ...m.modal, maxWidth: 500 }} onClick={e => e.stopPropagation()}>
        <div style={m.head}>
          <div>
            <div style={{ fontSize: 10, color: "#a8d5be", letterSpacing: 2.5, textTransform: "uppercase", fontFamily: "monospace", marginBottom: 4 }}>HackFusionRx Pharmacy</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: "#fff" }}>Invoice / Bill</div>
          </div>
          <button style={m.xBtn} onClick={onClose}>✕</button>
        </div>
        <div style={m.body}>
          <div style={m.secLabel}>PURCHASE SUMMARY</div>
          <div style={m.summCard}>
            {[
              ["Patient", `${t.patientName} — ${t.age}y ${t.gender}`],
              ["Phone", t.phone],
              ["Email", t.email],
              ["Medicine", `${t.medicine} (${t.dosage})`],
              ["Quantity", `${t.quantity} units`],
              ["Unit Price", `Rs. ${parseFloat(t.unitPrice).toFixed(2)}`],
              ["Date", t.date],
              ["Type", t.type],
            ].map(([k, v]) => (
              <div key={k} style={m.summRow}>
                <span style={m.summKey}>{k}</span>
                <span style={m.summVal}>{v}</span>
              </div>
            ))}
            <div style={m.divider} />
            <div style={m.summRow}>
              <span style={m.totalKey}>Total Amount</span>
              <span style={m.totalAmt}>Rs. {parseFloat(t.total).toFixed(2)}</span>
            </div>
          </div>
          <div style={m.actRow}>
            <button style={m.dlBtn} onClick={onClose}>Close</button>
            <button style={m.sendNowBtn} onClick={() => { onClose(); openSend(t); }}>Send Bill</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────── TOAST ─────────────────────────────────── */
function Toast({ msg }) {
  return (
    <div style={{
      position: "fixed", bottom: 28, right: 28, zIndex: 400,
      background: T.accentLight, border: "1px solid " + T.border,
      color: T.accentDark, borderRadius: 10, padding: "12px 20px",
      fontSize: 13, fontWeight: 600, boxShadow: "0 4px 20px rgba(0,0,0,.1)",
    }}>{msg}</div>
  );
}

/* ─────────────────── NEW SALE FORM COMPONENT ───────────────── */
function NewSaleForm({ onSuccess }) {
  const [formData, setFormData] = useState({
    patientName: '',
    age: '',
    gender: 'Male',
    phone: '',
    email: '',
    date: new Date().toISOString().split('T')[0],
    type: 'OTC'
  });
  const [medicines, setMedicines] = useState([
    { name: '', quantity: '', dosage: '', unitPrice: '' }
  ]);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);

  // Rx Detection State
  const [dbMedicines, setDbMedicines] = useState([]);
  const [showRxWarning, setShowRxWarning] = useState(false);
  const [rxWarnMedicineName, setRxWarnMedicineName] = useState("");
  const warnedMeds = useRef(new Set());

  // Fetch product master on mount to cross-reference Rx status
  useEffect(() => {
    fetch("https://agentic-ai-499ab-default-rtdb.firebaseio.com/medicines.json")
      .then(res => res.json())
      .then(data => {
        if (data) {
          setDbMedicines(Object.values(data));
        }
      })
      .catch(err => console.error("Failed to load product mastery:", err));
  }, []);

  // Watch entered medicines for Rx requirement
  useEffect(() => {
    if (!showForm) return;
    for (const med of medicines) {
      if (!med.name.trim()) continue;
      const lowerName = med.name.trim().toLowerCase();
      const match = dbMedicines.find(d =>
        (d.productName && d.productName.toLowerCase() === lowerName) ||
        (d.genericName && d.genericName.toLowerCase() === lowerName)
      );
      if (match && match.prescriptionRequired) {
        if (!warnedMeds.current.has(lowerName)) {
          warnedMeds.current.add(lowerName);
          setRxWarnMedicineName(match.productName);
          setShowRxWarning(true);
        }
      }
    }
  }, [medicines, dbMedicines, showForm]);

  const updateMedicine = (index, field, value) => {
    const updated = [...medicines];
    updated[index] = { ...updated[index], [field]: value };
    setMedicines(updated);
  };

  const addMedicine = () => {
    setMedicines([...medicines, { name: '', quantity: '', dosage: '', unitPrice: '' }]);
  };

  const removeMedicine = (index) => {
    if (medicines.length > 1) {
      const updated = medicines.filter((_, i) => i !== index);
      setMedicines(updated);
    }
  };

  const calculateTotal = () => {
    return medicines.reduce((sum, med) => {
      const qty = parseFloat(med.quantity) || 0;
      const price = parseFloat(med.unitPrice) || 0;
      return sum + (qty * price);
    }, 0);
  };

  const handleSubmit = async () => {
    if (!formData.patientName || !formData.phone || !formData.date) {
      alert('Please fill in all required patient details');
      return;
    }

    const validMedicines = medicines.filter(m => m.name && m.quantity && m.unitPrice);
    if (validMedicines.length === 0) {
      alert('Please add at least one medicine');
      return;
    }

    setSaving(true);
    try {
      const API = 'http://localhost:3001/api';

      for (const med of validMedicines) {
        const lineTotal = (parseFloat(med.quantity) * parseFloat(med.unitPrice)).toFixed(2);

        // 1. Write to RTDB transactions (for billing page display)
        const transaction = {
          ...formData,
          medicine: med.name,
          quantity: med.quantity,
          dosage: med.dosage || 'N/A',
          unitPrice: med.unitPrice,
          total: lineTotal,
          sent: false,
          createdAt: new Date().toISOString()
        };
        await addTransaction(transaction);

        // 2. Also call backend create-order to update Firestore + RTDB stock + customer history
        try {
          await fetch(`${API}/create-order`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              customer_name: formData.patientName,
              medicine_name: med.name,
              dosage: med.dosage || '',
              quantity: parseFloat(med.quantity),
              price_per_unit: parseFloat(med.unitPrice),
              notes: `Dashboard billing — ${formData.type || 'OTC'}`
            })
          });
        } catch (apiErr) {
          console.warn('Backend sync failed (billing):', apiErr.message);
          // non-blocking — bill is still saved to RTDB
        }
      }

      setFormData({
        patientName: '',
        age: '',
        gender: 'Male',
        phone: '',
        email: '',
        date: new Date().toISOString().split('T')[0],
        type: 'OTC'
      });
      setMedicines([{ name: '', quantity: '', dosage: '', unitPrice: '' }]);
      setShowForm(false);
      onSuccess();
    } catch (error) {
      console.error('Error saving transaction:', error);
      alert('Error saving transaction');
    } finally {
      setSaving(false);
    }
  };


  const inputStyle = {
    width: '100%',
    padding: '10px 14px',
    border: '1px solid ' + T.border,
    borderRadius: 8,
    fontSize: 13,
    fontFamily: "'Outfit',sans-serif",
    color: T.text,
    background: T.sectionBg,
  };

  if (!showForm) {
    return (
      <button
        onClick={() => setShowForm(true)}
        style={{
          background: 'linear-gradient(135deg,' + T.accentDark + ',' + T.accent + ')',
          color: '#fff',
          border: 'none',
          borderRadius: 10,
          padding: '12px 24px',
          fontSize: 14,
          fontWeight: 700,
          cursor: 'pointer',
          fontFamily: "'Outfit',sans-serif",
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          boxShadow: '0 4px 12px rgba(42, 96, 73, 0.3)',
        }}
      >
        + New Sale
      </button>
    );
  }

  return (
    <div style={{
      background: T.card,
      border: '1px solid ' + T.border,
      borderRadius: 16,
      padding: 24,
      marginBottom: 28,
      boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
    }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
        paddingBottom: 16,
        borderBottom: '1px solid ' + T.border,
      }}>
        <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: T.text }}>
          New Sale
        </h3>
        <button
          onClick={() => setShowForm(false)}
          style={{
            background: 'none',
            border: 'none',
            fontSize: 20,
            cursor: 'pointer',
            color: T.muted,
            padding: 4,
          }}
        >
          ✕
        </button>
      </div>

      <div style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: T.muted, marginBottom: 10, letterSpacing: 1.5, textTransform: 'uppercase' }}>
          Patient Details
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
          <input type="text" placeholder="Patient Name *" value={formData.patientName} onChange={e => setFormData({ ...formData, patientName: e.target.value })} style={inputStyle} />
          <input type="number" placeholder="Age" value={formData.age} onChange={e => setFormData({ ...formData, age: e.target.value })} style={inputStyle} />
          <select value={formData.gender} onChange={e => setFormData({ ...formData, gender: e.target.value })} style={inputStyle}>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Other">Other</option>
          </select>
          <input type="tel" placeholder="Phone *" value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} style={inputStyle} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginTop: 12 }}>
          <input type="email" placeholder="Email" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} style={inputStyle} />
          <input type="date" value={formData.date} onChange={e => setFormData({ ...formData, date: e.target.value })} style={inputStyle} />
          <select value={formData.type} onChange={e => setFormData({ ...formData, type: e.target.value })} style={inputStyle}>
            <option value="OTC">OTC</option>
            <option value="Rx">Rx</option>
          </select>
        </div>
      </div>

      <div style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: T.muted, letterSpacing: 1.5, textTransform: 'uppercase' }}>Medicines</div>
          <button onClick={addMedicine} style={{ background: T.accentLight, border: '1px solid ' + T.border, borderRadius: 6, padding: '6px 12px', fontSize: 12, fontWeight: 600, color: T.accent, cursor: 'pointer', fontFamily: "'Outfit',sans-serif" }}>+ Add Medicine</button>
        </div>

        {medicines.map((med, index) => (
          <div key={index} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr auto', gap: 10, marginBottom: 10, alignItems: 'center' }}>
            <input type="text" placeholder="Medicine Name *" value={med.name} onChange={e => updateMedicine(index, 'name', e.target.value)} style={inputStyle} />
            <input type="number" placeholder="Qty *" value={med.quantity} onChange={e => updateMedicine(index, 'quantity', e.target.value)} style={inputStyle} />
            <input type="text" placeholder="Dosage" value={med.dosage} onChange={e => updateMedicine(index, 'dosage', e.target.value)} style={inputStyle} />
            <input type="number" placeholder="Unit Price *" value={med.unitPrice} onChange={e => updateMedicine(index, 'unitPrice', e.target.value)} style={inputStyle} />
            <button onClick={() => removeMedicine(index)} style={{ background: 'none', border: 'none', color: T.red, fontSize: 18, cursor: 'pointer', padding: 8 }}>✕</button>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 16, borderTop: '1px solid ' + T.border }}>
        <div style={{ fontSize: 14, color: T.muted }}>Total: <span style={{ fontSize: 20, fontWeight: 800, color: T.accent, marginLeft: 8 }}>₹{calculateTotal().toFixed(2)}</span></div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={() => setShowForm(false)} style={{ background: T.card, border: '1px solid ' + T.border, borderRadius: 8, padding: '10px 20px', fontSize: 13, fontWeight: 600, color: T.muted, cursor: 'pointer', fontFamily: "'Outfit',sans-serif" }}>Cancel</button>
          <button onClick={handleSubmit} disabled={saving} style={{ background: saving ? T.muted : 'linear-gradient(135deg,' + T.accentDark + ',' + T.accent + ')', border: 'none', borderRadius: 8, padding: '10px 24px', fontSize: 14, fontWeight: 700, color: '#fff', cursor: saving ? 'default' : 'pointer', fontFamily: "'Outfit',sans-serif" }}>{saving ? 'Saving...' : 'Save Sale'}</button>
        </div>
      </div>

      {/* Rx Warning Modal */}
      {showRxWarning && (
        <div style={{
          position: "fixed", inset: 0, background: "rgba(26,46,37,.45)",
          backdropFilter: "blur(6px)", zIndex: 999,
          display: "flex", alignItems: "center", justifyContent: "center", padding: 20
        }}>
          <div style={{
            background: "#fff", borderRadius: 16, width: "100%", maxWidth: 360,
            boxShadow: "0 24px 60px rgba(26,46,37,.18)", overflow: "hidden",
            fontFamily: "'Outfit',sans-serif", border: "1px solid var(--border)",
            textAlign: "center"
          }}>
            <div style={{ background: "#fdf3e8", padding: "24px 20px" }}>
              <div style={{ width: 50, height: 50, borderRadius: "50%", background: "#fdeae8", color: "#e05c5c", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, margin: "0 auto 16px" }}>
                ⚠️
              </div>
              <h3 style={{ margin: "0 0 8px", fontSize: 18, color: "var(--text)", fontWeight: 700 }}>Prescription Required</h3>
              <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", lineHeight: 1.5 }}>
                You have added <strong style={{ color: "#e05c5c" }}>{rxWarnMedicineName}</strong> which requires a valid prescription to be sold.
              </p>
            </div>
            <div style={{ padding: "16px 20px", display: "flex", justifyContent: "center" }}>
              <button
                onClick={() => setShowRxWarning(false)}
                style={{
                  background: "linear-gradient(135deg, #e05c5c, #c95050)",
                  color: "#fff", border: "none", borderRadius: 8, padding: "10px 24px",
                  fontSize: 14, fontWeight: 600, cursor: "pointer", fontFamily: "'Outfit',sans-serif",
                  boxShadow: "0 4px 12px rgba(224,92,92,0.2)"
                }}
              >
                Acknowledge
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─────────────────── MAIN PAGE ──────────────────────────────── */
export default function BillingPage() {
  const [filter, setFilter] = useState("ALL");
  const [viewModal, setViewModal] = useState(null);
  const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState([]);


  // ── Persistent real-time listener on RTDB transactions ───────────────────
  useEffect(() => {
    const txRef = ref(rtdb, 'transactions');
    const unsub = onValue(txRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const processed = Object.keys(data).map(key => {
          const t = data[key];
          return {
            id: key,
            ...t,
            total: t.total || (parseFloat(t.quantity) * parseFloat(t.unitPrice)).toFixed(2)
          };
        });
        // Sort newest first
        processed.sort((a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date));
        setTransactions(processed);
      } else {
        setTransactions([]);
      }
      setLoading(false);
    }, (err) => {
      console.error('RTDB transactions error:', err);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const rows = transactions.filter(t => filter === "ALL" || t.type === filter);
  const totalRevenue = transactions.reduce((s, t) => s + parseFloat(t.total || 0), 0);
  const unitsSold = transactions.reduce((s, t) => s + parseInt(t.quantity || 0), 0);

  function markSent(id) {
    setSent(p => [...p, id]);
    const t = transactions.find(x => x.id === id);
    setToast("Bill sent to " + t?.email);
    setTimeout(() => setToast(null), 3000);
  }

  const STATS = [
    { label: "Total Transactions", value: transactions.length, color: T.accent, bg: T.accentLight },
    { label: "Total Revenue", value: "₹" + totalRevenue.toLocaleString("en-IN", { minimumFractionDigits: 2 }), color: T.amber, bg: T.amberLight },
    { label: "Units Sold", value: unitsSold, color: "#5b6abf", bg: "#eef0fb" },
  ];

  return (
    <div style={pg.root}>
      {toast && <Toast msg={toast} />}
      {viewModal && <ViewBillModal t={viewModal} onClose={() => setViewModal(null)} openSend={() => { }} />}


      {/* Page header */}
      <div style={pg.header}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div style={pg.chip}>HackFusionRx</div>
            <h1 style={pg.title}>Billing &amp; Transactions</h1>
            <p style={pg.sub}>Real-time billing records from Firebase</p>
          </div>
          <NewSaleForm onSuccess={() => setRefreshKey(k => k + 1)} />
        </div>
      </div>

      {/* Stat cards */}
      <div style={pg.statsRow}>
        {STATS.map(st => (
          <div key={st.label} style={{ ...pg.statCard, borderTop: "3px solid " + st.color }}>
            <div style={{ ...pg.statVal, color: st.color }}>{loading ? "..." : st.value}</div>
            <div style={pg.statLbl}>{st.label}</div>
          </div>
        ))}
      </div>

      {/* ── Recent Sales ── */}
      {!loading && transactions.length > 0 && (() => {
        const recent = [...transactions]
          .sort((a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date))
          .slice(0, 5);
        return (
          <div style={{ marginBottom: 22 }}>
            <div style={{ fontSize: 11, fontFamily: 'monospace', fontWeight: 700, color: T.muted, textTransform: 'uppercase', letterSpacing: 2, marginBottom: 12 }}>
              ⚡ Recent Sales
            </div>
            <div style={{ display: 'flex', gap: 12, overflowX: 'auto', paddingBottom: 4 }}>
              {recent.map((t, i) => {
                const initials = (t.patientName || 'W').split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
                const timeStr = t.createdAt ? new Date(t.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : t.date;
                return (
                  <div key={t.id || i} style={{
                    minWidth: 190, background: T.card, border: '1px solid ' + T.border,
                    borderRadius: 14, padding: '14px 16px', flexShrink: 0,
                    boxShadow: '0 2px 8px rgba(26,46,37,.05)', position: 'relative', overflow: 'hidden'
                  }}>
                    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: 'linear-gradient(90deg,#2a6049,#3a8060)' }} />
                    <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 10 }}>
                      <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'linear-gradient(135deg,#2a6049,#1c4232)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 800, fontSize: 12, flexShrink: 0 }}>
                        {initials}
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 13, color: T.text, lineHeight: 1.2 }}>{t.patientName || 'Walk-in'}</div>
                        <div style={{ fontSize: 10, color: T.muted }}>{t.phone || '—'}</div>
                      </div>
                    </div>
                    <div style={{ fontSize: 12, color: T.text, fontWeight: 600, marginBottom: 3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      💊 {t.medicine}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
                      <span style={{ fontSize: 15, fontWeight: 800, color: T.accent, fontFamily: 'monospace' }}>₹{parseFloat(t.total || 0).toFixed(2)}</span>
                      <span style={{ fontSize: 10, color: T.muted }}>{timeStr}</span>
                    </div>
                    <div style={{ marginTop: 6 }}>
                      <span style={{ fontSize: 10, padding: '2px 8px', borderRadius: 20, fontWeight: 700, background: t.type === 'Rx' ? '#fdf0f5' : T.accentLight, color: t.type === 'Rx' ? '#b03060' : T.accent, border: '1px solid ' + T.border }}>
                        {t.type || 'OTC'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* Table card */}
      <div style={pg.card}>
        {/* Tabs */}
        <div style={pg.tabRow}>
          <div style={pg.tabs}>
            {["ALL", "OTC", "Rx"].map(tab => {
              const count = tab === "ALL" ? transactions.length : transactions.filter(t => t.type === tab).length;
              return (
                <button key={tab} onClick={() => setFilter(tab)}
                  style={{ ...pg.tab, ...(filter === tab ? pg.tabOn : {}) }}>
                  {tab === "ALL" ? "All Bills" : tab + " Only"}
                  <span style={{ ...pg.badge, ...(filter === tab ? pg.badgeOn : {}) }}>{loading ? "..." : count}</span>
                </button>
              );
            })}
          </div>
          <div style={pg.recCount}>{loading ? "Loading..." : rows.length + " records"}</div>
        </div>

        {/* Table */}
        {loading ? (
          <div style={{ padding: "60px", textAlign: "center", color: T.muted }}>
            Loading transactions from Firebase...
          </div>
        ) : transactions.length === 0 ? (
          <div style={{ padding: "60px", textAlign: "center", color: T.muted }}>
            No transactions found. Add a transaction to get started.
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={pg.table}>
              <thead>
                <tr>
                  {["Patient", "Age / Gender", "Contact", "Date", "Medicine", "Dosage", "Qty", "Unit Price", "Total", "Type", "Actions"].map(h => (
                    <th key={h} style={pg.th}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((t, i) => (
                  <tr key={t.id} className="brow" style={{ animationDelay: i * 0.04 + "s" }}>
                    <td style={pg.td}><div style={pg.pname}>{t.patientName}</div><div style={pg.pemail}>{t.email}</div></td>
                    <td style={pg.td}><div style={pg.cell}>{t.age}</div><div style={pg.csub}>{t.gender}</div></td>
                    <td style={pg.td}><div style={pg.cell}>{t.phone}</div></td>
                    <td style={pg.td}><div style={pg.cell}>{t.date}</div></td>
                    <td style={pg.td}><div style={pg.med}>{t.medicine}</div></td>
                    <td style={pg.td}><span style={pg.pill}>{t.dosage}</span></td>
                    <td style={pg.td}><div style={pg.cell}>{t.quantity}</div></td>
                    <td style={pg.td}><div style={pg.cell}>₹{parseFloat(t.unitPrice).toFixed(2)}</div></td>
                    <td style={pg.td}><div style={pg.tot}>₹{parseFloat(t.total).toFixed(2)}</div></td>
                    <td style={pg.td}>
                      <span style={{ ...pg.typeBadge, ...(t.type === "Rx" ? pg.badgeRx : pg.badgeOtc) }}>{t.type}</span>
                    </td>
                    <td style={pg.td}>
                      <button style={{ ...pg.btn, ...pg.btnView }} onClick={() => setViewModal(t)}>
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&display=swap');
        * { box-sizing: border-box; }
        body { margin:0; background:${T.bg}; font-family:'Outfit',sans-serif; color:${T.text}; }
        input:focus { outline:none; }
        .brow { animation: rowIn .3s ease both; border-bottom: 1px solid ${T.border}; transition: background .12s; }
        .brow:hover td { background: ${T.sectionBg} !important; }
        @keyframes rowIn { from{opacity:0;transform:translateX(-6px)} to{opacity:1;transform:none} }
        @keyframes modalPop { from{opacity:0;transform:scale(.94) translateY(12px)} to{opacity:1;transform:none} }
        button:hover { border-color: ${T.accent}; }
      `}</style>
    </div>
  );
}

/* ─────────────────── MODAL STYLES ──────────────────────────── */
const m = {
  overlay: {
    position: "fixed", inset: 0, background: "rgba(26,46,37,.45)",
    backdropFilter: "blur(6px)", zIndex: 300,
    display: "flex", alignItems: "center", justifyContent: "center", padding: 20,
  },
  modal: {
    background: T.card, borderRadius: 20, width: "100%", maxWidth: 420,
    boxShadow: "0 24px 60px rgba(26,46,37,.18)", overflow: "hidden",
    animation: "modalPop .28s cubic-bezier(.34,1.56,.64,1)",
    fontFamily: "'Outfit',sans-serif", border: "1px solid " + T.border,
  },
  head: {
    background: "linear-gradient(135deg," + T.accentDark + "," + T.accent + ")",
    padding: "20px 22px 18px",
    display: "flex", justifyContent: "space-between", alignItems: "flex-start",
  },
  headTitle: { fontSize: 18, fontWeight: 700, color: "#fff" },
  headSub: { fontSize: 12, color: "#a8d5be", marginTop: 3 },
  xBtn: {
    background: "rgba(255,255,255,.15)", border: "1px solid rgba(255,255,255,.25)",
    color: "#fff", borderRadius: 8, width: 30, height: 30, cursor: "pointer",
    fontSize: 13, display: "flex", alignItems: "center", justifyContent: "center",
  },
  body: { padding: "22px 22px 24px" },

  secLabel: {
    fontSize: 10, letterSpacing: 2, textTransform: "uppercase",
    color: T.muted, marginBottom: 11, fontFamily: "monospace",
  },
  summCard: {
    background: T.sectionBg, borderRadius: 12, padding: "14px 18px",
    border: "1px solid " + T.border,
  },
  summRow: {
    display: "flex", justifyContent: "space-between", alignItems: "center",
    padding: "5px 0", fontSize: 13,
  },
  summKey: { color: T.muted },
  summVal: { color: T.text, fontWeight: 600, textAlign: "right", maxWidth: "62%" },
  divider: { height: 1, background: T.border, margin: "9px 0" },
  totalKey: { color: T.accent, fontWeight: 700, fontSize: 14 },
  totalAmt: { color: T.accent, fontWeight: 800, fontSize: 17, fontFamily: "monospace" },

  viaRow: { display: "flex", gap: 10, marginBottom: 13 },
  viaBtn: {
    flex: 1, padding: "10px 6px", borderRadius: 10,
    border: "1.5px solid " + T.border, background: T.card, color: T.muted,
    cursor: "pointer", fontSize: 12, fontWeight: 600,
    display: "flex", flexDirection: "column", alignItems: "center", gap: 4,
    fontFamily: "'Outfit',sans-serif", transition: "all .15s",
  },
  viaBtnOn: {
    border: "2px solid " + T.accent, background: T.accentLight, color: T.accentDark,
  },

  contactBox: {
    display: "flex", alignItems: "center", gap: 10, marginBottom: 4,
    background: T.sectionBg, borderRadius: 9, padding: "10px 14px",
    border: "1px solid " + T.border,
  },
  contactInput: {
    flex: 1, border: "none", background: "transparent",
    fontSize: 13, color: T.text, fontWeight: 500,
    fontFamily: "'Outfit',sans-serif",
  },

  actRow: { display: "flex", gap: 10, marginTop: 18 },
  dlBtn: {
    flex: 1, padding: "11px 0", borderRadius: 10,
    border: "1.5px solid " + T.border, background: T.card, color: T.muted,
    cursor: "pointer", fontSize: 13, fontWeight: 600,
    display: "flex", alignItems: "center", justifyContent: "center", gap: 5,
    fontFamily: "'Outfit',sans-serif",
  },
  sendNowBtn: {
    flex: 2, padding: "11px 0", borderRadius: 10, border: "none",
    background: "linear-gradient(135deg," + T.accentDark + "," + T.accent + ")",
    color: "#fff", cursor: "pointer", fontSize: 14, fontWeight: 700,
    fontFamily: "'Outfit',sans-serif", transition: "all .2s",
  },
};

/* ─────────────────── PAGE STYLES ───────────────────────────── */
const pg = {
  root: {
    minHeight: "100vh", background: T.bg,
    fontFamily: "'Outfit',sans-serif", color: T.text,
    padding: "32px 28px 60px",
  },
  header: {
    marginBottom: 32, paddingBottom: 24,
    borderBottom: "1px solid " + T.border,
  },
  chip: {
    display: "inline-block", fontSize: 11, fontFamily: "monospace",
    color: T.accent, letterSpacing: 3, textTransform: "uppercase",
    background: T.accentLight, padding: "3px 10px", borderRadius: 20,
    border: "1px solid " + T.border, marginBottom: 10,
  },
  title: { margin: 0, fontSize: 26, fontWeight: 700, color: T.text, letterSpacing: -.3 },
  sub: { margin: "5px 0 0", fontSize: 13, color: T.muted },

  statsRow: { display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 18, marginBottom: 28 },
  statCard: {
    background: T.card, border: "1px solid " + T.border, borderRadius: 14,
    padding: "22px 24px 20px", boxShadow: "0 1px 4px rgba(0,0,0,.05)",
  },
  statVal: { fontSize: 26, fontWeight: 800, fontFamily: "monospace", marginBottom: 4, letterSpacing: -1 },
  statLbl: { fontSize: 12, color: T.muted, textTransform: "uppercase", letterSpacing: 1.5, fontWeight: 500 },

  card: {
    background: T.card, border: "1px solid " + T.border,
    borderRadius: 16, overflow: "hidden", boxShadow: "0 1px 4px rgba(0,0,0,.05)",
  },
  tabRow: {
    display: "flex", alignItems: "center", justifyContent: "space-between",
    padding: "16px 20px", borderBottom: "1px solid " + T.border,
    background: T.sectionBg,
  },
  tabs: { display: "flex", gap: 6 },
  tab: {
    background: T.card, border: "1px solid " + T.border, color: T.muted,
    borderRadius: 8, padding: "7px 16px", fontSize: 13, cursor: "pointer",
    display: "flex", alignItems: "center", gap: 8,
    fontFamily: "'Outfit',sans-serif", fontWeight: 500,
  },
  tabOn: {
    background: T.accentLight, border: "1px solid " + T.accent,
    color: T.accentDark, fontWeight: 600,
  },
  badge: {
    borderRadius: 20, padding: "1px 8px", fontSize: 11, fontWeight: 700,
    background: T.sectionBg, color: T.muted, fontFamily: "monospace",
  },
  badgeOn: { background: T.accent + "22", color: T.accent },
  recCount: { fontSize: 12, color: T.muted, fontFamily: "monospace" },

  table: { width: "100%", borderCollapse: "collapse", fontSize: 13 },
  th: {
    textAlign: "left", padding: "11px 16px", fontSize: 10, color: T.muted,
    textTransform: "uppercase", letterSpacing: 1.5, fontWeight: 700,
    background: T.sectionBg, borderBottom: "1px solid " + T.border,
    whiteSpace: "nowrap", fontFamily: "monospace",
  },
  td: {
    padding: "13px 16px", verticalAlign: "middle",
    background: T.card, whiteSpace: "nowrap",
  },
  pname: { fontWeight: 600, color: T.text, fontSize: 13 },
  pemail: { fontSize: 11, color: T.muted, marginTop: 2 },
  cell: { color: "#3a5040", fontSize: 13 },
  csub: { fontSize: 11, color: T.muted, marginTop: 2 },
  med: { color: T.text, fontWeight: 500 },
  pill: {
    background: T.accentLight, border: "1px solid " + T.border, borderRadius: 20,
    padding: "2px 10px", fontSize: 11, color: T.accent, fontFamily: "monospace", fontWeight: 600,
  },
  tot: { color: T.text, fontWeight: 700, fontFamily: "monospace", fontSize: 13 },

  typeBadge: { borderRadius: 20, padding: "3px 11px", fontSize: 11, fontWeight: 700, fontFamily: "monospace", letterSpacing: .5 },
  badgeRx: { background: "#eef0fb", border: "1px solid #c9cdf0", color: "#5b6abf" },
  badgeOtc: { background: T.amberLight, border: "1px solid #f0d9b5", color: T.amber },

  btn: {
    border: "none", borderRadius: 8, padding: "6px 14px", fontSize: 12,
    cursor: "pointer", fontFamily: "'Outfit',sans-serif", fontWeight: 600, transition: "all .2s",
  },
  btnSend: {
    background: T.accentLight, border: "1px solid " + T.border,
    color: T.accent,
  },
  btnSent: {
    background: "#f0f5f2", border: "1px solid " + T.border,
    color: T.muted, cursor: "default",
  },
  btnView: {
    background: T.sectionBg, border: "1px solid " + T.border, color: T.muted,
  },
};

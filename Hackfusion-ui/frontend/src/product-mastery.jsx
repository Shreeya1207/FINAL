import { useState, useEffect, useRef } from "react";

// ── Firebase Config ───────────────────────────────────────────────────────────
const FIREBASE_URL = "https://agentic-ai-499ab-default-rtdb.firebaseio.com";

const db = {
  async getAll() {
    const r = await fetch(`${FIREBASE_URL}/medicines.json`);
    const data = await r.json();
    if (!data) return [];
    return Object.entries(data).map(([key, val]) => ({ ...val, _key: key }));
  },
  async add(medicine) {
    const r = await fetch(`${FIREBASE_URL}/medicines.json`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(medicine),
    });
    const data = await r.json();
    return data.name;
  },
  async update(key, medicine) {
    await fetch(`${FIREBASE_URL}/medicines/${key}.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(medicine),
    });
  },
  async remove(key) {
    await fetch(`${FIREBASE_URL}/medicines/${key}.json`, { method: "DELETE" });
  },
};

// ── Constants ─────────────────────────────────────────────────────────────────
const CATEGORIES = ["Tablet", "Capsule", "Syrup", "Injection", "Ointment", "Spray", "Drops", "Sachet"];
const THERAPEUTICS = ["Analgesic", "Antibiotic", "Antacid / PPI", "Antihistamine", "Antihypertensive", "Antidiabetic", "Antiplatelet", "Antifungal", "Antiviral", "Antidepressant", "Anticoagulant", "Bronchodilator", "Corticosteroid", "Diuretic", "Immunosuppressant", "Laxative", "Muscle Relaxant", "Vitamin / Supplement", "Other"];
const SCHEDULES = ["OTC", "H", "H1", "X"];

const EMPTY_FORM = {
  productName: "", genericName: "", category: "Tablet", therapeuticClass: "",
  scheduleType: "OTC", manufacturer: "", marketingCompany: "",
  supplierName: "", supplierContact: "", mrp: "", purchasePrice: "", sellingPrice: "",
  prescriptionRequired: false,
};

// ── Helpers ───────────────────────────────────────────────────────────────────
const scheduleStyle = (s) => {
  if (s === "X") return { bg: "#fde8e8", color: "#e05c5c", border: "#e05c5c" };
  if (s === "H1") return { bg: "#fdf3e8", color: "#c97c2a", border: "#c97c2a" };
  if (s === "H") return { bg: "#eaf2ed", color: "#2a6049", border: "#2a6049" };
  return { bg: "#f0f5f2", color: "#7a9688", border: "#7a9688" };
};

const margin = (mrp, purchase) => {
  if (!mrp || !purchase || +mrp === 0) return null;
  return (((+mrp - +purchase) / +mrp) * 100).toFixed(1);
};

// ── SVG Icons ─────────────────────────────────────────────────────────────────
const Icon = {
  plus: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>,
  search: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>,
  edit: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>,
  trash: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14H6L5 6" /><path d="M10 11v6M14 11v6" /><path d="M9 6V4h6v2" /></svg>,
  close: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>,
  check: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12" /></svg>,
  spin: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M21 12a9 9 0 11-6.219-8.56" /></svg>,
  leaf: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z" /><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" /></svg>,
  pkg: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="16.5" y1="9.4" x2="7.5" y2="4.21" /><path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 002 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z" /><polyline points="3.27 6.96 12 12.01 20.73 6.96" /><line x1="12" y1="22.08" x2="12" y2="12" /></svg>,
};

// ── CSS Styles as a string ───────────────────────────────────────────────────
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
    --section-bg:   #f0f5f2;
  }

  * { box-sizing: border-box; margin: 0; padding: 0; }

  .pm-root {
    font-family: 'Inter', sans-serif;
    background: var(--bg);
    min-height: 100vh;
    color: var(--text);
  }

  /* Brand badge */
  .pm-brand-badge {
    display: inline-block;
    font-size: 0.68rem;
    font-weight: 600;
    letter-spacing: 0.8px;
    color: var(--accent);
    background: var(--accent-light);
    border: 1px solid var(--border);
    border-radius: 20px;
    padding: 3px 10px;
    margin-bottom: 10px;
  }

  /* Main body */
  .pm-body {
    padding: 28px 32px;
    max-width: 1400px;
    margin: 0 auto;
  }

  /* Page title row */
  .pm-page-top {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    margin-bottom: 24px;
  }
  .pm-page-title {
    font-family: 'Inter', sans-serif;
    font-size: 1.75rem;
    font-weight: 800;
    color: var(--text);
    line-height: 1.2;
  }
  .pm-page-sub {
    font-size: 0.82rem;
    color: var(--muted);
    margin-top: 5px;
  }

  /* Add button */
  .pm-btn-add {
    display: flex;
    align-items: center;
    gap: 8px;
    background: var(--accent);
    color: #fff;
    border: none;
    border-radius: 10px;
    padding: 11px 22px;
    font-weight: 700;
    font-size: 0.86rem;
    cursor: pointer;
    font-family: inherit;
    transition: background 0.15s, transform 0.1s;
    box-shadow: 0 3px 10px rgba(42,96,73,0.25);
  }
  .pm-btn-add:hover { background: var(--accent-dark); transform: translateY(-1px); }
  .pm-btn-add:active { transform: translateY(0); }

  /* Stats cards */
  .pm-stats {
    display: grid;
    grid-template-columns: repeat(4,1fr);
    gap: 14px;
    margin-bottom: 22px;
  }
  .pm-stat-card {
    background: var(--card);
    border: 1px solid var(--border);
    border-radius: 14px;
    padding: 18px 20px;
    display: flex;
    align-items: center;
    gap: 14px;
    box-shadow: 0 1px 3px rgba(0,0,0,0.04);
  }
  .pm-stat-icon {
    width: 44px; height: 44px;
    border-radius: 12px;
    display: flex; align-items: center; justify-content: center;
    font-weight: 800;
    font-size: 1.2rem;
    flex-shrink: 0;
  }
  .pm-stat-label {
    font-size: 0.73rem;
    color: var(--muted);
    font-weight: 500;
    line-height: 1.4;
  }

  /* Filters bar */
  .pm-filters {
    background: var(--card);
    border: 1px solid var(--border);
    border-radius: 14px;
    padding: 13px 18px;
    margin-bottom: 18px;
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
    box-shadow: 0 1px 3px rgba(0,0,0,0.04);
  }
  .pm-search-wrap {
    position: relative;
    flex: 1;
    min-width: 200px;
    max-width: 340px;
  }
  .pm-search-icon {
    position: absolute;
    left: 11px;
    top: 50%;
    transform: translateY(-50%);
    color: var(--muted);
    display: flex;
  }
  .pm-search-input {
    width: 100%;
    padding: 9px 12px 9px 34px;
    border: 1px solid var(--border);
    border-radius: 9px;
    font-size: 0.84rem;
    outline: none;
    font-family: inherit;
    background: var(--bg);
    color: var(--text);
    transition: border-color 0.15s;
  }
  .pm-search-input:focus { border-color: var(--accent); background: #fff; }
  .pm-search-input::placeholder { color: var(--muted); }

  .pm-filter-label {
    font-size: 0.7rem;
    color: var(--muted);
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.4px;
    white-space: nowrap;
  }
  .pm-chip {
    padding: 5px 12px;
    border-radius: 8px;
    font-size: 0.74rem;
    font-weight: 600;
    cursor: pointer;
    border: 1px solid var(--border);
    background: var(--bg);
    color: var(--muted);
    font-family: inherit;
    transition: all 0.13s;
    white-space: nowrap;
  }
  .pm-chip:hover { border-color: var(--accent); color: var(--accent); }
  .pm-chip.active { background: var(--accent); color: #fff; border-color: var(--accent); }

  .pm-count {
    margin-left: auto;
    font-size: 0.78rem;
    color: var(--muted);
    white-space: nowrap;
  }
  .pm-count strong { color: var(--accent); }

  /* Table */
  .pm-table-wrap {
    background: var(--card);
    border-radius: 16px;
    border: 1px solid var(--border);
    overflow: hidden;
    box-shadow: 0 1px 4px rgba(0,0,0,0.04);
  }
  .pm-table {
    width: 100%;
    border-collapse: collapse;
  }
  .pm-table thead tr {
    background: var(--section-bg);
    border-bottom: 1.5px solid var(--border);
  }
  .pm-table th {
    padding: 12px 14px;
    font-size: 0.68rem;
    font-weight: 700;
    color: var(--muted);
    text-transform: uppercase;
    letter-spacing: 0.6px;
    white-space: nowrap;
    text-align: left;
  }
  .pm-table th.center { text-align: center; }
  .pm-table td {
    padding: 14px 14px;
    border-bottom: 1px solid #f5f7f5;
    vertical-align: middle;
  }
  .pm-table tbody tr {
    transition: background 0.1s;
  }
  .pm-table tbody tr:hover { background: var(--accent-light); }
  .pm-table tbody tr:last-child td { border-bottom: none; }

  .pm-prod-name { font-weight: 700; font-size: 0.87rem; color: var(--text); }
  .pm-prod-generic { font-size: 0.72rem; color: var(--muted); margin-top: 2px; }

  .pm-badge {
    display: inline-block;
    padding: 3px 10px;
    border-radius: 20px;
    font-size: 0.7rem;
    font-weight: 700;
    border: 1px solid transparent;
  }
  .pm-cat-badge { background: var(--accent-light); color: var(--accent); }

  .pm-price { text-align: center; font-weight: 700; font-size: 0.86rem; }
  .pm-price-mrp { color: var(--text); }
  .pm-price-buy { color: var(--red); }
  .pm-price-sell { color: var(--accent); }

  .pm-actions { display: flex; gap: 7px; justify-content: center; }
  .pm-btn-edit, .pm-btn-del {
    display: flex; align-items: center; gap: 5px;
    padding: 6px 11px; border-radius: 7px;
    font-size: 0.74rem; font-weight: 600;
    cursor: pointer; border: none; font-family: inherit;
    transition: opacity 0.12s, transform 0.1s;
  }
  .pm-btn-edit { background: var(--accent-light); color: var(--accent); }
  .pm-btn-del  { background: #fde8e8; color: var(--red); }
  .pm-btn-edit:hover, .pm-btn-del:hover { opacity: 0.8; transform: translateY(-1px); }

  /* Loading / empty */
  .pm-state {
    padding: 60px 16px;
    text-align: center;
    color: var(--muted);
  }
  .pm-state-icon { font-size: 2.5rem; margin-bottom: 10px; }
  .pm-state p { font-size: 0.88rem; margin-bottom: 14px; }

  @keyframes spin { to { transform: rotate(360deg); } }
  .spin { animation: spin 0.7s linear infinite; display: inline-flex; }

  /* Modal overlay */
  .pm-overlay {
    position: fixed; inset: 0;
    background: rgba(0,0,0,0.38);
    backdrop-filter: blur(4px);
    z-index: 200;
  }
  .pm-modal-wrap {
    position: fixed; inset: 0; z-index: 201;
    display: flex; align-items: center; justify-content: center;
    padding: 20px;
  }
  .pm-modal {
    background: var(--card);
    border-radius: 20px;
    width: 100%;
    max-width: 740px;
    max-height: 93vh;
    overflow: auto;
    box-shadow: 0 28px 70px rgba(0,0,0,0.18);
    border: 1px solid var(--border);
  }
  .pm-modal-head {
    background: linear-gradient(135deg, var(--accent-dark) 0%, var(--accent) 100%);
    padding: 22px 28px;
    border-radius: 19px 19px 0 0;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .pm-modal-head h2 {
    font-family: 'Inter', sans-serif;
    font-size: 1.1rem;
    font-weight: 700;
    color: #fff;
    margin: 0;
  }
  .pm-modal-head p {
    font-size: 0.76rem;
    color: rgba(255,255,255,0.6);
    margin: 4px 0 0;
  }
  .pm-modal-close {
    background: rgba(255,255,255,0.15);
    border: none;
    border-radius: 8px;
    padding: 8px;
    cursor: pointer;
    color: #fff;
    display: flex;
    transition: background 0.15s;
  }
  .pm-modal-close:hover { background: rgba(255,255,255,0.25); }
  .pm-modal-body { padding: 24px 28px 10px; }
  .pm-modal-footer {
    padding: 16px 28px 22px;
    display: flex;
    justify-content: flex-end;
    gap: 10px;
    border-top: 1px solid var(--border);
  }

  /* Form section */
  .pm-section-label {
    font-size: 0.7rem;
    font-weight: 700;
    color: var(--accent);
    text-transform: uppercase;
    letter-spacing: 0.6px;
    margin-bottom: 14px;
    display: flex;
    align-items: center;
    gap: 7px;
  }
  .pm-section-bar {
    width: 3px; height: 14px;
    background: var(--accent);
    border-radius: 2px;
    flex-shrink: 0;
  }
  .pm-form-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
  .pm-form-grid-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 14px; }

  .pm-field label {
    display: block;
    font-size: 0.72rem;
    font-weight: 600;
    color: #424242;
    text-transform: uppercase;
    letter-spacing: 0.3px;
    margin-bottom: 5px;
  }
  .pm-field label span { color: var(--red); margin-left: 2px; }
  .pm-field input, .pm-field select {
    width: 100%;
    padding: 9px 12px;
    border: 1px solid var(--border);
    border-radius: 9px;
    font-size: 0.84rem;
    outline: none;
    font-family: inherit;
    color: var(--text);
    background: #fff;
    transition: border-color 0.15s;
    box-sizing: border-box;
  }
  .pm-field input:focus, .pm-field select:focus { border-color: var(--accent); }
  .pm-field.error input, .pm-field.error select { border-color: var(--red); background: #fff8f8; }
  .pm-field-err { font-size: 0.69rem; color: var(--red); margin-top: 3px; }

  /* Margin preview */
  .pm-margin-preview {
    margin-top: 14px;
    background: var(--section-bg);
    border-radius: 11px;
    padding: 12px 16px;
    display: flex;
    gap: 28px;
    align-items: center;
    border: 1px solid var(--border);
  }
  .pm-margin-item .lbl { font-size: 0.67rem; color: var(--muted); text-transform: uppercase; letter-spacing: 0.4px; }
  .pm-margin-item .val { font-size: 1rem; font-weight: 800; margin-top: 2px; }

  /* Modal buttons */
  .pm-btn-cancel {
    padding: 9px 20px;
    border: 1px solid var(--border);
    border-radius: 9px;
    background: var(--bg);
    color: var(--muted);
    font-weight: 600;
    font-size: 0.84rem;
    cursor: pointer;
    font-family: inherit;
    transition: border-color 0.13s;
  }
  .pm-btn-cancel:hover { border-color: var(--accent); color: var(--accent); }
  .pm-btn-save {
    padding: 9px 24px;
    border: none;
    border-radius: 9px;
    background: var(--accent);
    color: #fff;
    font-weight: 700;
    font-size: 0.84rem;
    cursor: pointer;
    font-family: inherit;
    display: flex;
    align-items: center;
    gap: 7px;
    transition: background 0.13s;
  }
  .pm-btn-save:hover { background: var(--accent-dark); }
  .pm-btn-save:disabled { opacity: 0.6; cursor: not-allowed; }

  /* Delete dialog */
  .pm-del-modal {
    background: var(--card);
    border-radius: 16px;
    padding: 34px 28px;
    width: 400px;
    text-align: center;
    box-shadow: 0 20px 60px rgba(0,0,0,0.18);
  }
  .pm-del-icon {
    width: 54px; height: 54px;
    border-radius: 50%;
    background: #fde8e8;
    display: flex; align-items: center; justify-content: center;
    margin: 0 auto 16px;
    color: var(--red);
  }
  .pm-del-title { font-size: 1rem; font-weight: 800; color: var(--text); margin-bottom: 8px; }
  .pm-del-body  { font-size: 0.84rem; color: var(--muted); margin-bottom: 24px; line-height: 1.5; }
  .pm-del-body strong { color: var(--accent); }
  .pm-btn-del-confirm {
    padding: 9px 22px; border: none; border-radius: 9px;
    background: var(--red); color: #fff;
    font-weight: 700; font-size: 0.84rem; cursor: pointer; font-family: inherit;
  }
  .pm-btn-del-confirm:hover { opacity: 0.88; }

  /* Toast */
  .pm-toast {
    position: fixed;
    bottom: 28px;
    right: 28px;
    background: var(--accent);
    color: #fff;
    padding: 12px 20px;
    border-radius: 10px;
    font-size: 0.84rem;
    font-weight: 600;
    z-index: 300;
    display: flex;
    align-items: center;
    gap: 8px;
    box-shadow: 0 6px 20px rgba(42,96,73,0.3);
    animation: slideIn 0.25s ease;
  }
  @keyframes slideIn { from { opacity:0; transform: translateY(10px); } to { opacity:1; transform: translateY(0); } }
  .pm-toast.err { background: var(--red); }

  .pm-section-gap { margin-bottom: 22px; }

  @media (max-width: 900px) {
    .pm-body { padding: 20px 16px; }
    .pm-stats { grid-template-columns: repeat(2,1fr); }
    .pm-form-grid-2, .pm-form-grid-3 { grid-template-columns: 1fr; }
    .pm-table { font-size: 0.8rem; }
  }
`;

// ── Field Components ──────────────────────────────────────────────────────────
function Field({ label, k, type = "text", placeholder = "", required = false, form, setForm, errors, setErrors }) {
  return (
    <div className={`pm-field${errors[k] ? " error" : ""}`}>
      <label>{label}{required && <span>*</span>}</label>
      <input
        type={type}
        value={form[k]}
        placeholder={placeholder}
        onChange={e => {
          setForm(f => ({ ...f, [k]: e.target.value }));
          if (errors[k]) setErrors(er => ({ ...er, [k]: null }));
        }}
      />
      {errors[k] && <div className="pm-field-err">{errors[k]}</div>}
    </div>
  );
}

function SelectField({ label, k, options, required = false, form, setForm, errors, setErrors, placeholder = "" }) {
  return (
    <div className={`pm-field${errors && errors[k] ? " error" : ""}`}>
      <label>{label}{required && <span>*</span>}</label>
      <select
        value={form[k]}
        onChange={e => {
          setForm(f => ({ ...f, [k]: e.target.value }));
          if (errors && errors[k]) setErrors(er => ({ ...er, [k]: null }));
        }}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
      {errors && errors[k] && <div className="pm-field-err">{errors[k]}</div>}
    </div>
  );
}

// ── Medicine Modal ────────────────────────────────────────────────────────────
function MedicineModal({ initial, onSave, onClose }) {
  const [form, setForm] = useState(initial ? { ...initial } : { ...EMPTY_FORM });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const validate = () => {
    const e = {};
    if (!form.productName?.trim()) e.productName = "Required";
    if (!form.genericName?.trim()) e.genericName = "Required";
    if (!form.therapeuticClass?.trim()) e.therapeuticClass = "Required";
    if (!form.manufacturer?.trim()) e.manufacturer = "Required";
    if (!form.supplierName?.trim()) e.supplierName = "Required";
    if (!form.mrp || isNaN(form.mrp)) e.mrp = "Required";
    if (!form.purchasePrice || isNaN(form.purchasePrice)) e.purchasePrice = "Required";
    if (!form.sellingPrice || isNaN(form.sellingPrice)) e.sellingPrice = "Required";
    return e;
  };

  const handleSave = async () => {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setSaving(true);
    await onSave({
      ...form,
      mrp: +form.mrp,
      purchasePrice: +form.purchasePrice,
      sellingPrice: +form.sellingPrice,
    });
    setSaving(false);
  };

  const isEdit = !!initial;
  const mg = margin(form.mrp, form.purchasePrice);
  const fp = { form, setForm, errors, setErrors };

  return (
    <>
      <div className="pm-overlay" onClick={onClose} />
      <div className="pm-modal-wrap">
        <div className="pm-modal">
          <div className="pm-modal-head">
            <div>
              <h2>{isEdit ? "Edit Medicine" : "Add New Medicine"}</h2>
              <p>{isEdit ? "Update product details in the master" : "Register a new product to the catalogue"}</p>
            </div>
            <button className="pm-modal-close" onClick={onClose}>{Icon.close}</button>
          </div>

          <div className="pm-modal-body">
            {/* Product Info */}
            <div className="pm-section-gap">
              <div className="pm-section-label"><span className="pm-section-bar" />Product Information</div>
              <div className="pm-form-grid-2">
                <Field label="Product Name (Brand)" k="productName" placeholder="e.g. Crocin Advance" required {...fp} />
                <Field label="Generic Name (Salt)" k="genericName" placeholder="e.g. Paracetamol 500mg" required {...fp} />
                <SelectField label="Medicine Category" k="category" options={CATEGORIES} required {...fp} />
                <div className={`pm-field${errors.therapeuticClass ? " error" : ""}`}>
                  <label>Therapeutic Class<span style={{ color: "var(--red)", marginLeft: 2 }}>*</span></label>
                  <select value={form.therapeuticClass} onChange={e => { setForm(f => ({ ...f, therapeuticClass: e.target.value })); if (errors.therapeuticClass) setErrors(er => ({ ...er, therapeuticClass: null })) }}>
                    <option value="">Select class…</option>
                    {THERAPEUTICS.map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                  {errors.therapeuticClass && <div className="pm-field-err">{errors.therapeuticClass}</div>}
                </div>
                <SelectField label="Schedule Type" k="scheduleType" options={SCHEDULES} required {...fp} />
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 14 }}>
                  <input
                    type="checkbox"
                    id="rx-checkbox"
                    checked={form.prescriptionRequired || false}
                    onChange={e => setForm(f => ({ ...f, prescriptionRequired: e.target.checked }))}
                    style={{ width: 16, height: 16, accentColor: "var(--accent)", cursor: "pointer" }}
                  />
                  <label htmlFor="rx-checkbox" style={{ fontSize: "0.76rem", fontWeight: 600, color: "var(--text)", cursor: "pointer", textTransform: "none", letterSpacing: "normal" }}>
                    Prescription Required (Rx)
                  </label>
                </div>
              </div>
            </div>

            {/* Manufacturer */}
            <div className="pm-section-gap">
              <div className="pm-section-label"><span className="pm-section-bar" />Manufacturer & Supplier</div>
              <div className="pm-form-grid-2">
                <Field label="Manufacturer Name" k="manufacturer" placeholder="e.g. Sun Pharma" required {...fp} />
                <Field label="Marketing Company" k="marketingCompany" placeholder="e.g. Sun Pharmaceutical" {...fp} />
                <Field label="Supplier Name" k="supplierName" placeholder="e.g. MedCore Pharma" required {...fp} />
                <Field label="Supplier Contact" k="supplierContact" type="tel" placeholder="e.g. 9800001111" {...fp} />
              </div>
            </div>

            {/* Pricing */}
            <div className="pm-section-gap">
              <div className="pm-section-label"><span className="pm-section-bar" />Pricing (₹)</div>
              <div className="pm-form-grid-3">
                <Field label="MRP" k="mrp" type="number" placeholder="0.00" required {...fp} />
                <Field label="Purchase Price" k="purchasePrice" type="number" placeholder="0.00" required {...fp} />
                <Field label="Selling Price" k="sellingPrice" type="number" placeholder="0.00" required {...fp} />
              </div>

              {form.mrp && form.purchasePrice && +form.mrp > 0 && +form.purchasePrice > 0 && (
                <div className="pm-margin-preview">
                  <div className="pm-margin-item">
                    <div className="lbl">Gross Margin</div>
                    <div className="val" style={{ color: "var(--accent-dark)" }}>{mg}%</div>
                  </div>
                  <div className="pm-margin-item">
                    <div className="lbl">Profit / Unit</div>
                    <div className="val" style={{ color: "var(--accent)" }}>₹{(+form.mrp - +form.purchasePrice).toFixed(2)}</div>
                  </div>
                  {form.sellingPrice && +form.sellingPrice > 0 && (
                    <div className="pm-margin-item">
                      <div className="lbl">Sell Margin</div>
                      <div className="val" style={{ color: "var(--amber)" }}>{margin(form.sellingPrice, form.purchasePrice)}%</div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="pm-modal-footer">
            <button className="pm-btn-cancel" onClick={onClose}>Cancel</button>
            <button className="pm-btn-save" onClick={handleSave} disabled={saving}>
              {saving ? <span className="spin">{Icon.spin}</span> : Icon.check}
              {saving ? "Saving…" : isEdit ? "Update Medicine" : "Save Medicine"}
            </button>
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
      <div className="pm-overlay" onClick={onCancel} />
      <div className="pm-modal-wrap">
        <div className="pm-del-modal">
          <div className="pm-del-icon">{Icon.trash}</div>
          <div className="pm-del-title">Delete Medicine?</div>
          <div className="pm-del-body">
            <strong>{name}</strong> will be permanently removed from the product master and Firebase database.
          </div>
          <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
            <button className="pm-btn-cancel" onClick={onCancel}>Cancel</button>
            <button className="pm-btn-del-confirm" onClick={onConfirm} disabled={loading}>
              {loading ? "Deleting…" : "Delete"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

// ── Toast ────────────────────────────────────────────────────────────────────
function Toast({ msg, type }) {
  return (
    <div className={`pm-toast${type === "err" ? " err" : ""}`}>
      {type === "err" ? "✗" : "✓"} {msg}
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function ProductMaster() {
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [catFilter, setCat] = useState("All");
  const [schFilter, setSch] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [delLoading, setDelLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  const showToast = (msg, type = "ok") => {
    clearTimeout(toastTimer.current);
    setToast({ msg, type });
    toastTimer.current = setTimeout(() => setToast(null), 3000);
  };

  // Load data from Firebase
  useEffect(() => {
    (async () => {
      try {
        const data = await db.getAll();
        setMedicines(data);
      } catch (err) {
        showToast("Failed to load data from Firebase", "err");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Filtered list
  const filtered = medicines
    .filter(m => catFilter === "All" || m.category === catFilter)
    .filter(m => schFilter === "All" || m.scheduleType === schFilter)
    .filter(m => {
      const q = search.toLowerCase();
      return (
        m.productName?.toLowerCase().includes(q) ||
        m.genericName?.toLowerCase().includes(q) ||
        m.therapeuticClass?.toLowerCase().includes(q) ||
        m.supplierName?.toLowerCase().includes(q)
      );
    });

  // CRUD handlers
  const handleSave = async (form) => {
    try {
      if (editItem) {
        await db.update(editItem._key, form);
        setMedicines(prev => prev.map(m => m._key === editItem._key ? { ...form, _key: editItem._key } : m));
        showToast(`${form.productName} updated successfully`);
      } else {
        const key = await db.add(form);
        setMedicines(prev => [...prev, { ...form, _key: key }]);
        showToast(`${form.productName} added to database`);
      }
      setShowModal(false);
      setEditItem(null);
    } catch {
      showToast("Firebase error — please try again", "err");
    }
  };

  const handleDelete = async () => {
    setDelLoading(true);
    try {
      await db.remove(deleteTarget._key);
      setMedicines(prev => prev.filter(m => m._key !== deleteTarget._key));
      showToast(`${deleteTarget.productName} deleted`);
    } catch {
      showToast("Delete failed — please try again", "err");
    } finally {
      setDelLoading(false);
      setDeleteTarget(null);
    }
  };

  const openEdit = (m) => { setEditItem(m); setShowModal(true); };
  const openAdd = () => { setEditItem(null); setShowModal(true); };

  const totalH = medicines.filter(m => m.scheduleType === "H" || m.scheduleType === "H1").length;
  const totalX = medicines.filter(m => m.scheduleType === "X").length;
  const totalOTC = medicines.filter(m => m.scheduleType === "OTC").length;

  return (
    <>
      <style>{styles}</style>
      <div className="pm-root">

        {/* Modals */}
        {showModal && (
          <MedicineModal initial={editItem} onSave={handleSave} onClose={() => { setShowModal(false); setEditItem(null); }} />
        )}
        {deleteTarget && (
          <DeleteConfirm name={deleteTarget.productName} onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} loading={delLoading} />
        )}
        {toast && <Toast msg={toast.msg} type={toast.type} />}

        {/* Header */}

        <div className="pm-body">

          {/* Page top */}
          <div className="pm-page-top">
            <div>
              <div className="pm-brand-badge">HACKFUSIONRX</div>
              <h1 className="pm-page-title">Product Master</h1>
              <p className="pm-page-sub">Manage your complete medicine catalogue — pricing, classifications & suppliers</p>
            </div>
            <button className="pm-btn-add" onClick={openAdd}>
              {Icon.plus} New Medicine
            </button>
          </div>

          {/* Stats */}
          <div className="pm-stats">
            {[
              { label: "Total Products", val: medicines.length, color: "var(--accent)", bg: "var(--accent-light)" },
              { label: "Schedule H / H1", val: totalH, color: "var(--amber)", bg: "#fdf3e8" },
              { label: "Schedule X", val: totalX, color: "var(--red)", bg: "#fde8e8" },
              { label: "OTC Medicines", val: totalOTC, color: "var(--muted)", bg: "var(--section-bg)" },
            ].map(({ label, val, color, bg }) => (
              <div key={label} className="pm-stat-card">
                <div className="pm-stat-icon" style={{ background: bg, color }}>
                  {loading ? <span className="spin" style={{ color }}>{Icon.spin}</span> : val}
                </div>
                <div className="pm-stat-label">{label}</div>
              </div>
            ))}
          </div>

          {/* Filters */}
          <div className="pm-filters">
            <div className="pm-search-wrap">
              <span className="pm-search-icon">{Icon.search}</span>
              <input
                className="pm-search-input"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search product, generic, supplier…"
              />
            </div>

            <span className="pm-filter-label">Category</span>
            {["All", "Tablet", "Capsule", "Syrup", "Injection", "Ointment"].map(c => (
              <button key={c} className={`pm-chip${catFilter === c ? " active" : ""}`} onClick={() => setCat(c)}>{c}</button>
            ))}

            <span className="pm-filter-label" style={{ marginLeft: "auto" }}>Schedule</span>
            {["All", "OTC", "H", "H1", "X"].map(s => (
              <button key={s} className={`pm-chip${schFilter === s ? " active" : ""}`} onClick={() => setSch(s)}>{s}</button>
            ))}

            <span className="pm-count"><strong>{filtered.length}</strong> products</span>
          </div>

          {/* Table */}
          <div className="pm-table-wrap">
            <table className="pm-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Product Name</th>
                  <th>Category</th>
                  <th>Therapeutic Class</th>
                  <th>Schedule</th>
                  <th>Supplier</th>
                  <th className="center">MRP</th>
                  <th className="center">Purchase</th>
                  <th className="center">Selling</th>
                  <th className="center">Margin</th>
                  <th className="center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={11}>
                      <div className="pm-state">
                        <div style={{ display: "flex", justifyContent: "center", marginBottom: 12 }}>
                          <span className="spin" style={{ color: "var(--accent)" }}>{Icon.spin}</span>
                        </div>
                        <p>Loading from Firebase…</p>
                      </div>
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={11}>
                      <div className="pm-state">
                        <div className="pm-state-icon">💊</div>
                        <p>{medicines.length === 0 ? "No medicines yet. Add your first product." : "No medicines match your filters."}</p>
                        <button className="pm-btn-add" onClick={openAdd} style={{ margin: "0 auto" }}>
                          {Icon.plus} Add Medicine
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filtered.map((m, idx) => {
                    const sc = scheduleStyle(m.scheduleType);
                    const mg = margin(m.mrp, m.purchasePrice);
                    const mgNum = mg !== null ? +mg : 0;
                    const mgColor = mgNum >= 30 ? "var(--accent)" : mgNum >= 15 ? "var(--amber)" : "var(--red)";
                    const mgBg = mgNum >= 30 ? "var(--accent-light)" : mgNum >= 15 ? "#fdf3e8" : "#fde8e8";

                    return (
                      <tr key={m._key || idx}>
                        <td style={{ fontSize: "0.78rem", color: "var(--muted)", fontWeight: 500 }}>{idx + 1}</td>
                        <td>
                          <div className="pm-prod-name">
                            {m.productName}
                            {m.prescriptionRequired && (
                              <span style={{ marginLeft: 6, fontSize: "0.65rem", padding: "2px 6px", borderRadius: 12, background: "#eef0fb", color: "#5b6abf", border: "1px solid #c9cdf0", fontWeight: 700, fontFamily: "monospace", letterSpacing: 0.5 }}>
                                Rx
                              </span>
                            )}
                          </div>
                          <div className="pm-prod-generic">{m.genericName}</div>
                        </td>
                        <td>
                          <span className="pm-badge pm-cat-badge">{m.category}</span>
                        </td>
                        <td style={{ fontSize: "0.82rem", color: "var(--text)" }}>{m.therapeuticClass}</td>
                        <td>
                          <span className="pm-badge" style={{ background: sc.bg, color: sc.color, borderColor: sc.border }}>{m.scheduleType}</span>
                        </td>
                        <td>
                          <div style={{ fontSize: "0.82rem", fontWeight: 500, color: "var(--text)" }}>{m.supplierName}</div>
                          {m.supplierContact && <div style={{ fontSize: "0.7rem", color: "var(--muted)", fontFamily: "monospace" }}>{m.supplierContact}</div>}
                        </td>
                        <td className="pm-price pm-price-mrp">₹{m.mrp}</td>
                        <td className="pm-price pm-price-buy">₹{m.purchasePrice}</td>
                        <td className="pm-price pm-price-sell">₹{m.sellingPrice}</td>
                        <td style={{ textAlign: "center" }}>
                          {mg !== null ? (
                            <span className="pm-badge" style={{ background: mgBg, color: mgColor }}>{mg}%</span>
                          ) : "—"}
                        </td>
                        <td>
                          <div className="pm-actions">
                            <button className="pm-btn-edit" onClick={() => openEdit(m)}>{Icon.edit} Edit</button>
                            <button className="pm-btn-del" onClick={() => setDeleteTarget(m)}>{Icon.trash}</button>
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
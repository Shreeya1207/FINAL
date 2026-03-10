// SignupPage.jsx
import { useState } from "react";
import { registerPharmacist } from "./firebase"; // linked firebase.js

// ── CSS ──────────────────────────────────────────────────────────────────────
const css = `
  @import url('https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,400;0,600;1,400&family=Outfit:wght@300;400;500;600&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --bg:           #eff1ef;
    --card:         #ffffff;
    --border:       #dde2dd;
    --accent:       #2a6049;
    --accent-dark:  #1c4232;
    --accent-light: #eaf2ed;
    --text:         #1a2e25;
    --muted:        #6b7f74;
    --error:        #b84040;
    --input-bg:     #f8faf8;
    --section-bg:   #f4f7f5;
  }

  body {
    font-family: 'Outfit', sans-serif;
    background: var(--bg);
    min-height: 100vh;
    display: flex;
    align-items: flex-start;
    justify-content: center;
    padding: 2rem 1.5rem;
    overflow-y: auto;
  }

  body::before {
    content: '';
    position: fixed; inset: 0;
    background:
      radial-gradient(ellipse 60% 50% at 10% 10%, rgba(42,96,73,0.07) 0%, transparent 70%),
      radial-gradient(ellipse 50% 60% at 90% 90%, rgba(42,96,73,0.05) 0%, transparent 70%);
    pointer-events: none; z-index: 0;
  }

  .card {
    background: var(--card);
    border-radius: 20px;
    box-shadow: 0 8px 48px rgba(42,96,73,0.12);
    border: 1px solid var(--border);
    width: 100%; max-width: 640px;
    overflow: visible;
    position: relative; z-index: 1;
    animation: slideUp 0.5s cubic-bezier(.22,.68,0,1.2) both;
    margin-bottom: 2rem;
  }

  @keyframes slideUp {
    from { opacity: 0; transform: translateY(28px); }
    to   { opacity: 1; transform: translateY(0); }
  }

  /* ── Header ── */
  .card-header {
    background: linear-gradient(135deg, var(--accent) 0%, var(--accent-dark) 100%);
    padding: 2rem 2.5rem 1.8rem;
    position: relative; overflow: hidden;
  }
  .card-header::before {
    content: ''; position: absolute; right: -40px; top: -40px;
    width: 160px; height: 160px; border-radius: 50%;
    background: rgba(255,255,255,0.05);
  }
  .card-header::after {
    content: ''; position: absolute; right: 40px; bottom: -35px;
    width: 100px; height: 100px; border-radius: 50%;
    background: rgba(255,255,255,0.04);
  }
  .header-badge {
    display: inline-flex; align-items: center; gap: 7px;
    background: rgba(255,255,255,0.14);
    border: 1px solid rgba(255,255,255,0.22);
    border-radius: 100px; padding: 4px 14px;
    font-size: 11px; font-weight: 500; letter-spacing: 0.07em;
    color: rgba(255,255,255,0.9); text-transform: uppercase; margin-bottom: 1rem;
  }
  .header-dot {
    width: 7px; height: 7px; border-radius: 50%; background: #6ee7b7;
    animation: blink 2s infinite;
  }
  @keyframes blink { 0%,100%{opacity:1} 50%{opacity:.4} }
  .header-title { font-family:'Lora',serif; font-size:1.75rem; font-weight:600; color:#fff; margin-bottom:4px; }
  .header-sub { font-size:13px; font-weight:300; color:rgba(255,255,255,0.65); }

  /* ── Steps indicator ── */
  .steps {
    display: flex; align-items: center; justify-content: center;
    gap: 0; padding: 1.5rem 2.5rem 0;
  }
  .step {
    display: flex; flex-direction: column; align-items: center; gap: 5px;
    flex: 1; position: relative;
  }
  .step:not(:last-child)::after {
    content: ''; position: absolute;
    top: 14px; left: calc(50% + 18px);
    width: calc(100% - 36px); height: 1.5px;
    background: var(--border); z-index: 0;
  }
  .step.done:not(:last-child)::after { background: var(--accent); }
  .step-circle {
    width: 28px; height: 28px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    font-size: 12px; font-weight: 600; z-index: 1;
    border: 2px solid var(--border); background: #fff; color: var(--muted);
    transition: all 0.3s;
  }
  .step.active .step-circle {
    border-color: var(--accent); background: var(--accent); color: #fff;
    box-shadow: 0 0 0 3px rgba(42,96,73,0.15);
  }
  .step.done .step-circle {
    border-color: var(--accent); background: var(--accent); color: #fff;
  }
  .step-label { font-size: 10.5px; font-weight: 500; color: var(--muted); letter-spacing: 0.03em; text-align:center; }
  .step.active .step-label { color: var(--accent); font-weight: 600; }

  /* ── Body ── */
  .card-body { padding: 1.8rem 2.5rem 2.4rem; }

  /* ── Section ── */
  .section {
    background: var(--section-bg);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 1.4rem 1.5rem;
    margin-bottom: 1.2rem;
  }
  .section-title {
    font-size: 11.5px; font-weight: 600; color: var(--accent);
    letter-spacing: 0.08em; text-transform: uppercase;
    margin-bottom: 1.1rem; display: flex; align-items: center; gap: 7px;
  }
  .section-title svg { opacity: 0.8; }

  /* ── Grid ── */
  .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 0.9rem; }
  .grid-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 0.9rem; }
  .col-span-2 { grid-column: span 2; }

  @media (max-width: 520px) {
    .grid-2, .grid-3 { grid-template-columns: 1fr; }
    .col-span-2 { grid-column: span 1; }
    .card-body { padding: 1.4rem 1.2rem 2rem; }
    .card-header { padding: 1.6rem 1.5rem 1.4rem; }
  }

  /* ── Fields ── */
  .field { display: flex; flex-direction: column; }
  label {
    font-size: 11.5px; font-weight: 600; color: var(--text);
    letter-spacing: 0.05em; text-transform: uppercase; margin-bottom: 6px;
  }
  label .optional { font-weight: 400; color: var(--muted); text-transform: none; font-size: 11px; letter-spacing:0; }

  .input-wrap { position: relative; }
  .input-icon {
    position: absolute; left: 12px; top: 50%;
    transform: translateY(-50%); color: var(--muted);
    pointer-events: none; display: flex; align-items: center;
  }

  input[type="text"], input[type="email"], input[type="password"],
  input[type="tel"], input[type="number"], select, textarea {
    width: 100%;
    background: #fff;
    border: 1.5px solid var(--border);
    border-radius: 9px;
    padding: 10px 12px 10px 38px;
    font-family: 'Outfit', sans-serif;
    font-size: 13.5px; color: var(--text);
    outline: none;
    transition: border-color 0.2s, box-shadow 0.2s;
  }
  input.no-icon, select.no-icon, textarea.no-icon { padding-left: 12px; }
  input::placeholder { color: #aab8b0; }
  input:focus, select:focus, textarea:focus {
    border-color: var(--accent); background: #fff;
    box-shadow: 0 0 0 3px rgba(42,96,73,0.09);
  }
  input.err { border-color: var(--error) !important; box-shadow: 0 0 0 3px rgba(184,64,64,0.08) !important; }
  .field-error { font-size: 11.5px; color: var(--error); margin-top: 4px; }

  select { appearance: none; cursor: pointer; }
  .select-wrap { position: relative; }
  .select-wrap::after {
    content: '';
    position: absolute; right: 12px; top: 50%;
    transform: translateY(-50%);
    width: 0; height: 0;
    border-left: 4px solid transparent;
    border-right: 4px solid transparent;
    border-top: 5px solid var(--muted);
    pointer-events: none;
  }

  .eye-btn {
    position: absolute; right: 11px; top: 50%; transform: translateY(-50%);
    background: none; border: none; color: var(--muted);
    cursor: pointer; padding: 3px; display: flex; align-items: center;
    transition: color 0.15s;
  }
  .eye-btn:hover { color: var(--accent); }

  /* ── Password strength ── */
  .pw-strength { margin-top: 6px; }
  .pw-bar { height: 3px; border-radius: 2px; background: var(--border); overflow: hidden; margin-bottom: 3px; }
  .pw-fill { height: 100%; border-radius: 2px; transition: width 0.3s, background 0.3s; }
  .pw-label { font-size: 11px; color: var(--muted); }

  /* ── Checkboxes ── */
  .check-field {
    display: flex; align-items: flex-start; gap: 10px;
    padding: 10px 12px; border-radius: 9px;
    border: 1.5px solid var(--border); background: #fff;
    cursor: pointer; transition: border-color 0.2s, background 0.2s;
    margin-bottom: 8px;
  }
  .check-field:hover { border-color: var(--accent); background: var(--accent-light); }
  .check-field input[type="checkbox"] {
    width: 16px; height: 16px; min-width: 16px;
    margin-top: 1px; padding: 0; accent-color: var(--accent);
    cursor: pointer; border: none;
  }
  .check-text { font-size: 13px; color: var(--text); line-height: 1.45; }
  .check-text a { color: var(--accent); text-decoration: underline; }

  /* ── Error banner ── */
  .error-banner {
    background: #fff5f5; border: 1px solid #f5c6c6;
    border-radius: 10px; padding: 11px 14px; font-size: 13px; color: var(--error);
    display: flex; align-items: flex-start; gap: 8px; margin-bottom: 1.2rem;
  }
  .error-banner svg { flex-shrink: 0; margin-top: 1px; }

  /* ── Nav buttons ── */
  .btn-row { display: flex; gap: 10px; margin-top: 0.5rem; }
  .btn-back {
    flex: 1; background: #fff; color: var(--text);
    border: 1.5px solid var(--border); border-radius: 10px;
    padding: 12px 20px; font-family: 'Outfit', sans-serif;
    font-size: 14.5px; font-weight: 500; cursor: pointer;
    transition: border-color 0.2s, background 0.2s;
    display: flex; align-items: center; justify-content: center; gap: 6px;
  }
  .btn-back:hover { border-color: var(--accent); background: var(--accent-light); }

  .btn-next, .btn-submit {
    flex: 2; background: linear-gradient(135deg, var(--accent) 0%, var(--accent-dark) 100%);
    color: #fff; border: none; border-radius: 10px;
    padding: 12px 20px; font-family: 'Outfit', sans-serif;
    font-size: 14.5px; font-weight: 600; cursor: pointer;
    box-shadow: 0 4px 18px rgba(42,96,73,0.26);
    transition: transform 0.15s, box-shadow 0.15s, opacity 0.15s;
    display: flex; align-items: center; justify-content: center; gap: 7px;
  }
  .btn-next:hover, .btn-submit:hover { transform: translateY(-1px); box-shadow: 0 6px 24px rgba(42,96,73,0.34); }
  .btn-next:disabled, .btn-submit:disabled { opacity: 0.7; cursor: not-allowed; transform: none; }

  .spinner {
    width: 15px; height: 15px;
    border: 2.5px solid rgba(255,255,255,0.3);
    border-top-color: #fff; border-radius: 50%;
    animation: spin 0.7s linear infinite; display: inline-block;
  }
  @keyframes spin { to { transform: rotate(360deg); } }

  /* ── Footer ── */
  .card-footer {
    border-top: 1px solid var(--border); padding: 1rem 2.5rem;
    display: flex; align-items: center; justify-content: center;
    gap: 6px; font-size: 12px; color: var(--muted);
  }

  /* ── Success ── */
  .success-wrap {
    padding: 3.5rem 2.5rem; text-align: center;
    animation: slideUp 0.4s ease both;
  }
  .success-icon {
    width: 72px; height: 72px; border-radius: 50%;
    background: var(--accent-light);
    display: flex; align-items: center; justify-content: center;
    margin: 0 auto 1.3rem; color: var(--accent);
  }
  .success-title { font-family:'Lora',serif; font-size:1.5rem; color:var(--text); margin-bottom:0.5rem; }
  .success-sub { font-size:13.5px; color:var(--muted); line-height:1.6; max-width:340px; margin:0 auto; }
  .login-link {
    display: inline-flex; align-items: center; gap: 6px;
    margin-top: 1.5rem; padding: 10px 24px;
    background: linear-gradient(135deg, var(--accent), var(--accent-dark));
    color: #fff; border-radius: 8px; font-size: 14px; font-weight: 600;
    text-decoration: none; transition: transform 0.15s;
  }
  .login-link:hover { transform: translateY(-1px); }
`;

// ── Indian States ────────────────────────────────────────────────────────────
const STATES = [
  "Andhra Pradesh","Arunachal Pradesh","Assam","Bihar","Chhattisgarh","Goa","Gujarat",
  "Haryana","Himachal Pradesh","Jharkhand","Karnataka","Kerala","Madhya Pradesh",
  "Maharashtra","Manipur","Meghalaya","Mizoram","Nagaland","Odisha","Punjab",
  "Rajasthan","Sikkim","Tamil Nadu","Telangana","Tripura","Uttar Pradesh","Uttarakhand",
  "West Bengal","Andaman and Nicobar Islands","Chandigarh","Dadra and Nagar Haveli and Daman and Diu",
  "Delhi","Jammu & Kashmir","Ladakh","Lakshadweep","Puducherry",
];

// ── Password strength ────────────────────────────────────────────────────────
const getStrength = (pw) => {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Z]/.test(pw)) s++;
  if (/[0-9]/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return s;
};
const strengthLabel = ["", "Weak", "Fair", "Good", "Strong"];
const strengthColor = ["", "#e05c5c", "#e0a035", "#4caf50", "#2a6049"];

// ── Firebase error map ───────────────────────────────────────────────────────
const friendlyError = (code) => ({
  "auth/email-already-in-use": "This email is already registered. Please log in.",
  "auth/invalid-email":        "Please enter a valid email address.",
  "auth/weak-password":        "Password must be at least 6 characters.",
  "auth/network-request-failed": "Network error. Please check your connection.",
}[code] || "Registration failed. Please try again.");

// ── SVG Icons ────────────────────────────────────────────────────────────────
const I = {
  user:    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>,
  email:   <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="4" width="20" height="16" rx="3"/><polyline points="2,4 12,13 22,4"/></svg>,
  phone:   <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12 19.79 19.79 0 0 1 1.61 3.38 2 2 0 0 1 3.59 1h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 8.91a16 16 0 0 0 5.61 5.61l.77-.77a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>,
  lock:    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="3"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>,
  id:      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>,
  store:   <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l1-6h16l1 6"/><path d="M3 9a2 2 0 0 0 4 0 2 2 0 0 0 4 0 2 2 0 0 0 4 0 2 2 0 0 0 4 0"/><rect x="5" y="13" width="4" height="6"/><rect x="13" y="13" width="6" height="6"/><line x1="3" y1="19" x2="21" y2="19"/></svg>,
  map:     <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>,
  shield:  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>,
  alert:   <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{flexShrink:0,marginTop:1}}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>,
  check:   <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>,
  eye:     <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>,
  eyeOff:  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>,
  arrow:   <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>,
  back:    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>,
};

// ── Field component ──────────────────────────────────────────────────────────
const Field = ({ label, optional, error, icon, children }) => (
  <div className="field">
    <label>{label} {optional && <span className="optional">(Optional)</span>}</label>
    <div className={icon ? "input-wrap" : ""}>
      {icon && <span className="input-icon">{icon}</span>}
      {children}
    </div>
    {error && <div className="field-error">{error}</div>}
  </div>
);

// ── Main Component ───────────────────────────────────────────────────────────
export default function SignupPage() {
  const [step, setStep]       = useState(0); // 0=personal, 1=pharmacy, 2=address, 3=legal
  const [loading, setLoading] = useState(false);
  const [globalError, setGlobalError] = useState("");
  const [success, setSuccess] = useState(false);
  const [showPw, setShowPw]   = useState(false);
  const [showCp, setShowCp]   = useState(false);

  const [form, setForm] = useState({
    fullName: "", email: "", mobile: "", password: "", confirmPassword: "",
    registrationNumber: "", pharmacyName: "", drugLicenseNumber: "", gstNumber: "",
    address: "", city: "", state: "", pinCode: "",
    checkPharmacist: false, checkTerms: false, checkPrivacy: false,
  });
  const [errors, setErrors] = useState({});

  const set = (k, v) => {
    setForm(f => ({ ...f, [k]: v }));
    setErrors(e => ({ ...e, [k]: "" }));
    setGlobalError("");
  };

  // ── Validation per step ──
  const validate = () => {
    const e = {};
    if (step === 0) {
      if (!form.fullName.trim())          e.fullName = "Full name is required.";
      if (!form.email.trim())             e.email = "Email address is required.";
      else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = "Enter a valid email.";
      if (!form.mobile.trim())            e.mobile = "Mobile number is required.";
      else if (!/^[6-9]\d{9}$/.test(form.mobile)) e.mobile = "Enter a valid 10-digit Indian mobile number.";
      if (!form.password)                 e.password = "Password is required.";
      else if (form.password.length < 8) e.password = "Minimum 8 characters.";
      if (!form.confirmPassword)          e.confirmPassword = "Please confirm your password.";
      else if (form.password !== form.confirmPassword) e.confirmPassword = "Passwords do not match.";
    }
    if (step === 1) {
      if (!form.registrationNumber.trim()) e.registrationNumber = "Registration number is required.";
      if (!form.pharmacyName.trim())       e.pharmacyName = "Pharmacy name is required.";
      if (!form.drugLicenseNumber.trim())  e.drugLicenseNumber = "Drug license number is required.";
    }
    if (step === 2) {
      if (!form.address.trim()) e.address = "Store address is required.";
      if (!form.city.trim())    e.city = "City is required.";
      if (!form.state)          e.state = "Please select a state.";
      if (!form.pinCode.trim()) e.pinCode = "PIN code is required.";
      else if (!/^\d{6}$/.test(form.pinCode)) e.pinCode = "Enter a valid 6-digit PIN.";
    }
    if (step === 3) {
      if (!form.checkPharmacist) e.checkPharmacist = "You must confirm your pharmacist registration.";
      if (!form.checkTerms)      e.checkTerms = "Please accept the Terms & Conditions.";
      if (!form.checkPrivacy)    e.checkPrivacy = "Please accept the Privacy Policy.";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const next = () => { if (validate()) setStep(s => s + 1); };
  const back = () => { setStep(s => s - 1); setGlobalError(""); };

  const handleSubmit = async () => {
    if (!validate()) return;
    setLoading(true);
    setGlobalError("");
    try {
      await registerPharmacist({
        fullName:           form.fullName,
        email:              form.email,
        password:           form.password,
        mobile:             form.mobile,
        registrationNumber: form.registrationNumber,
        pharmacyName:       form.pharmacyName,
        drugLicenseNumber:  form.drugLicenseNumber,
        gstNumber:          form.gstNumber,
        address:            form.address,
        city:               form.city,
        state:              form.state,
        pinCode:            form.pinCode,
      });
      setSuccess(true);
    } catch (err) {
      setGlobalError(friendlyError(err.code));
    } finally {
      setLoading(false);
    }
  };

  const strength = getStrength(form.password);

  const STEPS = ["Personal", "Pharmacy", "Address", "Legal"];

  if (success) return (
    <>
      <style>{css}</style>
      <div className="card">
        <div className="success-wrap">
          <div className="success-icon">{I.check}</div>
          <div className="success-title">Registration Successful!</div>
          <div className="success-sub">
            Your account has been created. Our team will verify your details within 24–48 hours. You'll receive a confirmation email at <strong>{form.email}</strong>.
          </div>
          <a className="login-link" href="/login">{I.arrow} Go to Login</a>
        </div>
        <div className="card-footer">{I.shield} Secured with Firebase Authentication</div>
      </div>
    </>
  );

  return (
    <>
      <style>{css}</style>
      <div className="card">
        {/* Header */}
        <div className="card-header">
          <div className="header-badge"><span className="header-dot"/>New Registration</div>
          <div className="header-title">PharmaAssist</div>
          <div className="header-sub">Pharmacist Registration Portal</div>
        </div>

        {/* Step indicators */}
        <div className="steps">
          {STEPS.map((s, i) => (
            <div key={s} className={`step ${i < step ? "done" : ""} ${i === step ? "active" : ""}`}>
              <div className="step-circle">
                {i < step
                  ? <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                  : i + 1}
              </div>
              <div className="step-label">{s}</div>
            </div>
          ))}
        </div>

        <div className="card-body">
          {/* Global error */}
          {globalError && (
            <div className="error-banner">{I.alert}<span>{globalError}</span></div>
          )}

          {/* ── STEP 0: Personal Info ── */}
          {step === 0 && (
            <>
              <div className="section">
                <div className="section-title">{I.user} Personal Information</div>
                <div style={{display:"flex",flexDirection:"column",gap:"0.9rem"}}>
                  <Field label="Full Name" error={errors.fullName} icon={I.user}>
                    <input type="text" placeholder="As per registration certificate" value={form.fullName} onChange={e=>set("fullName",e.target.value)} className={errors.fullName?"err":""} />
                  </Field>
                  <Field label="Email Address" error={errors.email} icon={I.email}>
                    <input type="email" placeholder="you@hospital.com" value={form.email} onChange={e=>set("email",e.target.value)} className={errors.email?"err":""} />
                  </Field>
                  <Field label="Mobile Number" error={errors.mobile} icon={I.phone}>
                    <input type="tel" placeholder="10-digit mobile number" maxLength={10} value={form.mobile} onChange={e=>set("mobile",e.target.value.replace(/\D/,""))} className={errors.mobile?"err":""} />
                  </Field>
                </div>
              </div>

              <div className="section">
                <div className="section-title">{I.lock} Set Password</div>
                <div style={{display:"flex",flexDirection:"column",gap:"0.9rem"}}>
                  <Field label="Password" error={errors.password} icon={I.lock}>
                    <input type={showPw?"text":"password"} placeholder="Min. 8 characters" value={form.password} onChange={e=>set("password",e.target.value)} className={errors.password?"err":""} style={{paddingRight:"38px"}}/>
                    <button type="button" className="eye-btn" onClick={()=>setShowPw(v=>!v)}>{showPw?I.eyeOff:I.eye}</button>
                  </Field>
                  {form.password && (
                    <div className="pw-strength">
                      <div className="pw-bar"><div className="pw-fill" style={{width:`${strength*25}%`,background:strengthColor[strength]}}/></div>
                      <div className="pw-label" style={{color:strengthColor[strength]}}>{strengthLabel[strength]} password</div>
                    </div>
                  )}
                  <Field label="Confirm Password" error={errors.confirmPassword} icon={I.lock}>
                    <input type={showCp?"text":"password"} placeholder="Re-enter password" value={form.confirmPassword} onChange={e=>set("confirmPassword",e.target.value)} className={errors.confirmPassword?"err":""} style={{paddingRight:"38px"}}/>
                    <button type="button" className="eye-btn" onClick={()=>setShowCp(v=>!v)}>{showCp?I.eyeOff:I.eye}</button>
                  </Field>
                </div>
              </div>
            </>
          )}

          {/* ── STEP 1: Pharmacy Details ── */}
          {step === 1 && (
            <div className="section">
              <div className="section-title">{I.store} Pharmacy & License Details</div>
              <div style={{display:"flex",flexDirection:"column",gap:"0.9rem"}}>
                <Field label="Registration Number (RPh)" error={errors.registrationNumber} icon={I.id}>
                  <input type="text" placeholder="e.g. MH/RPh/12345" value={form.registrationNumber} onChange={e=>set("registrationNumber",e.target.value)} className={errors.registrationNumber?"err":""}/>
                </Field>
                <Field label="Pharmacy Name" error={errors.pharmacyName} icon={I.store}>
                  <input type="text" placeholder="Registered pharmacy name" value={form.pharmacyName} onChange={e=>set("pharmacyName",e.target.value)} className={errors.pharmacyName?"err":""}/>
                </Field>
                <Field label="Drug License Number" error={errors.drugLicenseNumber} icon={I.id}>
                  <input type="text" placeholder="e.g. DL/MH/2024/12345" value={form.drugLicenseNumber} onChange={e=>set("drugLicenseNumber",e.target.value)} className={errors.drugLicenseNumber?"err":""}/>
                </Field>
                <Field label="GST Number" optional error={errors.gstNumber} icon={I.id}>
                  <input type="text" placeholder="e.g. 27AAPFU0939F1ZV" maxLength={15} value={form.gstNumber} onChange={e=>set("gstNumber",e.target.value.toUpperCase())} />
                </Field>
              </div>
            </div>
          )}

          {/* ── STEP 2: Address ── */}
          {step === 2 && (
            <div className="section">
              <div className="section-title">{I.map} Store Address</div>
              <div style={{display:"flex",flexDirection:"column",gap:"0.9rem"}}>
                <Field label="Street Address" error={errors.address} icon={I.map}>
                  <input type="text" placeholder="Building, street, area" value={form.address} onChange={e=>set("address",e.target.value)} className={errors.address?"err":""}/>
                </Field>
                <div className="grid-2">
                  <Field label="City" error={errors.city} icon={I.map}>
                    <input type="text" placeholder="City" value={form.city} onChange={e=>set("city",e.target.value)} className={errors.city?"err":""}/>
                  </Field>
                  <Field label="PIN Code" error={errors.pinCode}>
                    <input type="text" className={`no-icon${errors.pinCode?" err":""}`} placeholder="6-digit PIN" maxLength={6} value={form.pinCode} onChange={e=>set("pinCode",e.target.value.replace(/\D/,""))}/>
                  </Field>
                </div>
                <Field label="State" error={errors.state}>
                  <div className="select-wrap">
                    <select className={`no-icon${errors.state?" err":""}`} value={form.state} onChange={e=>set("state",e.target.value)}>
                      <option value="">Select State / UT</option>
                      {STATES.map(s=><option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </Field>
              </div>
            </div>
          )}

          {/* ── STEP 3: Legal ── */}
          {step === 3 && (
            <div className="section">
              <div className="section-title">{I.shield} Legal & Compliance</div>
              <div>
                <label className="check-field" style={{display:"flex"}}>
                  <input type="checkbox" checked={form.checkPharmacist} onChange={e=>set("checkPharmacist",e.target.checked)}/>
                  <span className="check-text">I confirm that I am a registered pharmacist under the rules of the <strong>Pharmacy Council of India</strong> and that all provided details are accurate.</span>
                </label>
                {errors.checkPharmacist && <div className="field-error" style={{marginBottom:"8px",marginTop:"-4px"}}>{errors.checkPharmacist}</div>}

                <label className="check-field" style={{display:"flex"}}>
                  <input type="checkbox" checked={form.checkTerms} onChange={e=>set("checkTerms",e.target.checked)}/>
                  <span className="check-text">I have read and agree to the <a href="#terms">Terms &amp; Conditions</a> of PharmaAssist.</span>
                </label>
                {errors.checkTerms && <div className="field-error" style={{marginBottom:"8px",marginTop:"-4px"}}>{errors.checkTerms}</div>}

                <label className="check-field" style={{display:"flex"}}>
                  <input type="checkbox" checked={form.checkPrivacy} onChange={e=>set("checkPrivacy",e.target.checked)}/>
                  <span className="check-text">I have read and agree to the <a href="#privacy">Privacy Policy</a> and consent to processing of my professional data.</span>
                </label>
                {errors.checkPrivacy && <div className="field-error" style={{marginTop:"-4px"}}>{errors.checkPrivacy}</div>}
              </div>
            </div>
          )}

          {/* Navigation buttons */}
          <div className="btn-row">
            {step > 0 && (
              <button className="btn-back" onClick={back}>{I.back} Back</button>
            )}
            {step < 3 ? (
              <button className="btn-next" onClick={next} style={step===0?{flex:1}:{}}>
                Continue {I.arrow}
              </button>
            ) : (
              <button className="btn-submit" onClick={handleSubmit} disabled={loading}>
                {loading ? <><span className="spinner"/>Registering…</> : <>Complete Registration {I.arrow}</>}
              </button>
            )}
          </div>

          <div style={{textAlign:"center",marginTop:"1rem",fontSize:"13px",color:"var(--muted)"}}>
            Already registered? <a href="/login" style={{color:"var(--accent)",fontWeight:600}}>Sign In</a>
          </div>
        </div>

        <div className="card-footer">{I.shield} Secured with Firebase Authentication</div>
      </div>
    </>
  );
}

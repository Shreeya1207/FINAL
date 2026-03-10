// LoginPage.jsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { loginWithEmail } from "./firebase"; // <-- linked firebase.js

// ── Inline styles (no Tailwind needed, pure CSS-in-JS) ──────────────────────
const styles = {
  "@import":
    "https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,400;0,600;1,400&family=Outfit:wght@300;400;500;600&display=swap",
};

const css = `
  @import url('https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,400;0,600;1,400&family=Outfit:wght@300;400;500;600&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --bg:           #f0f2f0;
    --card:         #ffffff;
    --border:       #dde2dd;
    --accent:       #2a6049;
    --accent-dark:  #1c4232;
    --accent-light: #eaf2ed;
    --text:         #1a2e25;
    --muted:        #6b7f74;
    --error:        #b84040;
    --input-bg:     #f8faf8;
    --shadow:       0 8px 40px rgba(42,96,73,0.10);
  }

  body {
    font-family: 'Outfit', sans-serif;
    background: var(--bg);
    min-height: 100vh;
    display: flex;
    align-items: flex-start;
    justify-content: center;
    padding: 1.5rem;
    overflow-y: auto;
  }

  body::before {
    content: '';
    position: fixed;
    inset: 0;
    background:
      radial-gradient(ellipse 60% 50% at 10% 10%, rgba(42,96,73,0.07) 0%, transparent 70%),
      radial-gradient(ellipse 50% 60% at 90% 90%, rgba(42,96,73,0.05) 0%, transparent 70%);
    pointer-events: none;
    z-index: -1;
  }

  /* ── Card ── */
  .card {
    background: var(--card);
    border-radius: 20px;
    box-shadow: var(--shadow);
    border: 1px solid var(--border);
    width: 100%;
    max-width: 440px;
    overflow: visible;
    animation: slideUp 0.5s cubic-bezier(.22,.68,0,1.2) both;
    margin: 1.5rem 0;
  }

  @keyframes slideUp {
    from { opacity: 0; transform: translateY(28px); }
    to   { opacity: 1; transform: translateY(0); }
  }

  /* ── Header strip ── */
  .card-header {
    background: linear-gradient(135deg, var(--accent) 0%, var(--accent-dark) 100%);
    padding: 2rem 2.5rem 1.8rem;
    position: relative;
    overflow: hidden;
  }

  .card-header::after {
    content: '';
    position: absolute;
    right: -30px; bottom: -30px;
    width: 120px; height: 120px;
    border-radius: 50%;
    background: rgba(255,255,255,0.06);
  }

  .header-badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    background: rgba(255,255,255,0.15);
    border: 1px solid rgba(255,255,255,0.25);
    border-radius: 100px;
    padding: 4px 14px;
    font-size: 11px;
    font-weight: 500;
    letter-spacing: 0.06em;
    color: rgba(255,255,255,0.9);
    text-transform: uppercase;
    margin-bottom: 1.1rem;
  }

  .header-dot {
    width: 6px; height: 6px;
    border-radius: 50%;
    background: #6ee7b7;
    animation: pulse 2s infinite;
  }

  @keyframes pulse {
    0%, 100% { opacity: 1; transform: scale(1); }
    50%       { opacity: .6; transform: scale(0.85); }
  }

  .header-title {
    font-family: 'Lora', serif;
    font-size: 1.75rem;
    font-weight: 600;
    color: #ffffff;
    line-height: 1.2;
    margin-bottom: 0.3rem;
  }

  .header-sub {
    font-size: 13px;
    font-weight: 300;
    color: rgba(255,255,255,0.7);
    letter-spacing: 0.01em;
  }

  /* ── Body ── */
  .card-body {
    padding: 2.2rem 2.5rem 2.5rem;
  }

  /* ── Form ── */
  .field {
    margin-bottom: 1.25rem;
    animation: fadeIn 0.4s ease both;
  }
  .field:nth-child(1) { animation-delay: 0.1s; }
  .field:nth-child(2) { animation-delay: 0.2s; }

  @keyframes fadeIn {
    from { opacity: 0; transform: translateY(10px); }
    to   { opacity: 1; transform: translateY(0); }
  }

  label {
    display: block;
    font-size: 12.5px;
    font-weight: 500;
    color: var(--text);
    letter-spacing: 0.04em;
    text-transform: uppercase;
    margin-bottom: 7px;
  }

  .input-wrap {
    position: relative;
  }

  .input-icon {
    position: absolute;
    left: 14px;
    top: 50%;
    transform: translateY(-50%);
    color: var(--muted);
    pointer-events: none;
    display: flex;
    align-items: center;
  }

  input {
    width: 100%;
    background: var(--input-bg);
    border: 1.5px solid var(--border);
    border-radius: 10px;
    padding: 12px 14px 12px 42px;
    font-family: 'Outfit', sans-serif;
    font-size: 14.5px;
    font-weight: 400;
    color: var(--text);
    outline: none;
    transition: border-color 0.2s, box-shadow 0.2s, background 0.2s;
  }

  input::placeholder { color: #a8b8b0; }

  input:focus {
    border-color: var(--accent);
    background: #fff;
    box-shadow: 0 0 0 3px rgba(42,96,73,0.10);
  }

  input.error-input {
    border-color: var(--error);
    box-shadow: 0 0 0 3px rgba(184,64,64,0.08);
  }

  .eye-btn {
    position: absolute;
    right: 13px; top: 50%;
    transform: translateY(-50%);
    background: none; border: none;
    color: var(--muted);
    cursor: pointer;
    padding: 4px;
    display: flex;
    align-items: center;
    transition: color 0.15s;
  }
  .eye-btn:hover { color: var(--accent); }

  /* ── Error banner ── */
  .error-banner {
    background: #fff5f5;
    border: 1px solid #f5c6c6;
    border-radius: 10px;
    padding: 11px 14px;
    font-size: 13px;
    color: var(--error);
    display: flex;
    align-items: flex-start;
    gap: 8px;
    margin-bottom: 1.2rem;
    animation: fadeIn 0.3s ease;
  }

  /* ── Submit button ── */
  .btn-login {
    width: 100%;
    background: linear-gradient(135deg, var(--accent) 0%, var(--accent-dark) 100%);
    color: #fff;
    border: none;
    border-radius: 10px;
    padding: 13px 20px;
    font-family: 'Outfit', sans-serif;
    font-size: 15px;
    font-weight: 600;
    letter-spacing: 0.02em;
    cursor: pointer;
    transition: transform 0.15s, box-shadow 0.15s, opacity 0.15s;
    box-shadow: 0 4px 18px rgba(42,96,73,0.28);
    margin-top: 0.5rem;
    animation: fadeIn 0.5s 0.3s ease both;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
  }

  .btn-login:hover:not(:disabled) {
    transform: translateY(-1px);
    box-shadow: 0 6px 24px rgba(42,96,73,0.35);
  }

  .btn-login:active:not(:disabled) { transform: translateY(0); }

  .btn-login:disabled {
    opacity: 0.7;
    cursor: not-allowed;
  }

  /* Spinner */
  .spinner {
    width: 16px; height: 16px;
    border: 2.5px solid rgba(255,255,255,0.3);
    border-top-color: #fff;
    border-radius: 50%;
    animation: spin 0.7s linear infinite;
  }
  @keyframes spin { to { transform: rotate(360deg); } }

  /* ── Footer ── */
  .card-footer {
    border-top: 1px solid var(--border);
    padding: 1.1rem 2.5rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
    font-size: 12px;
    color: var(--muted);
  }

  .card-footer-top {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
  }

  .card-footer-bottom {
    margin-top: 4px;
    font-size: 12px;
    color: var(--muted);
  }

  .signup-link {
    background: none;
    border: none;
    color: var(--accent);
    cursor: pointer;
    font-weight: 600;
    font-size: 12px;
    text-decoration: underline;
    font-family: 'Outfit', sans-serif;
    padding: 0;
    margin-left: 4px;
  }

  .signup-link:hover {
    color: var(--accent-dark);
  }

  .card-footer svg { flex-shrink: 0; }

  /* ── Success screen ── */
  .success-wrap {
    padding: 3rem 2.5rem;
    text-align: center;
    animation: slideUp 0.4s ease both;
  }

  .success-icon {
    width: 64px; height: 64px;
    border-radius: 50%;
    background: var(--accent-light);
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 0 auto 1.2rem;
    color: var(--accent);
  }

  .success-title {
    font-family: 'Lora', serif;
    font-size: 1.35rem;
    color: var(--text);
    margin-bottom: 0.4rem;
  }

  .success-sub {
    font-size: 13.5px;
    color: var(--muted);
  }
`;

// ── SVG Icons (inline, no library dependency) ────────────────────────────────
const IconEmail = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="4" width="20" height="16" rx="3"/>
    <polyline points="2,4 12,13 22,4"/>
  </svg>
);

const IconLock = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="11" width="18" height="11" rx="3"/>
    <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
  </svg>
);

const IconEye = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
    <circle cx="12" cy="12" r="3"/>
  </svg>
);

const IconEyeOff = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
    <line x1="1" y1="1" x2="23" y2="23"/>
  </svg>
);

const IconAlert = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{flexShrink:0, marginTop:1}}>
    <circle cx="12" cy="12" r="10"/>
    <line x1="12" y1="8" x2="12" y2="12"/>
    <line x1="12" y1="16" x2="12.01" y2="16"/>
  </svg>
);

const IconShield = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
  </svg>
);

const IconCheck = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
);

// ── Friendly error messages ───────────────────────────────────────────────────
const friendlyError = (code) => {
  const map = {
    "auth/user-not-found":      "No account found with this email address.",
    "auth/wrong-password":      "Incorrect password. Please try again.",
    "auth/invalid-email":       "Please enter a valid email address.",
    "auth/user-disabled":       "This account has been disabled. Contact your administrator.",
    "auth/too-many-requests":   "Too many failed attempts. Please wait a moment and try again.",
    "auth/invalid-credential":  "Invalid email or password. Please check your credentials.",
    "auth/network-request-failed": "Network error. Please check your connection.",
  };
  return map[code] || "Login failed. Please try again or contact support.";
};

// ── Main Component ────────────────────────────────────────────────────────────
export default function LoginPage() {
  const [email, setEmail]         = useState("");
  const [password, setPassword]   = useState("");
  const [showPw, setShowPw]       = useState(false);
  const [loading, setLoading]     = useState(false);
  const [errorMsg, setErrorMsg]   = useState("");
  const [success, setSuccess]     = useState(false);
  const [userName, setUserName]   = useState("");
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (!email.trim())    { setErrorMsg("Please enter your email address."); return; }
    if (!password)        { setErrorMsg("Please enter your password."); return; }

    setLoading(true);
    try {
      const result = await loginWithEmail(email.trim(), password);
      const displayName = result.user.displayName || result.user.email.split("@")[0];
      setUserName(displayName);
      setSuccess(true);
    } catch (err) {
      setErrorMsg(friendlyError(err.code));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Inject CSS */}
      <style>{css}</style>

      <div className="card">
        {/* ── Header ── */}
        <div className="card-header">
          <div className="header-badge">
            <span className="header-dot" />
            Staff Portal
          </div>
          <div className="header-title">PharmaAssist</div>
          <div className="header-sub">Pharmacy Management System</div>
        </div>

        {success ? (
          /* ── Success screen ── */
          <div className="success-wrap">
            <div className="success-icon"><IconCheck /></div>
            <div className="success-title">Welcome back, {userName}!</div>
            <div className="success-sub">You have been signed in successfully.</div>
          </div>
        ) : (
          /* ── Login form ── */
          <div className="card-body">
            <form onSubmit={handleSubmit} noValidate>
              {/* Error banner */}
              {errorMsg && (
                <div className="error-banner">
                  <IconAlert />
                  {errorMsg}
                </div>
              )}

              {/* Email */}
              <div className="field">
                <label htmlFor="email">Email Address</label>
                <div className="input-wrap">
                  <span className="input-icon"><IconEmail /></span>
                  <input
                    id="email"
                    type="email"
                    placeholder="you@hospital.com"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => { setEmail(e.target.value); setErrorMsg(""); }}
                    className={errorMsg && !email.trim() ? "error-input" : ""}
                    disabled={loading}
                  />
                </div>
              </div>

              {/* Password */}
              <div className="field">
                <label htmlFor="password">Password</label>
                <div className="input-wrap">
                  <span className="input-icon"><IconLock /></span>
                  <input
                    id="password"
                    type={showPw ? "text" : "password"}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); setErrorMsg(""); }}
                    className={errorMsg && !password ? "error-input" : ""}
                    disabled={loading}
                  />
                  <button
                    type="button"
                    className="eye-btn"
                    onClick={() => setShowPw((v) => !v)}
                    aria-label={showPw ? "Hide password" : "Show password"}
                    tabIndex={-1}
                  >
                    {showPw ? <IconEyeOff /> : <IconEye />}
                  </button>
                </div>
              </div>

              {/* Submit */}
              <button className="btn-login" type="submit" disabled={loading}>
                {loading ? (
                  <>
                    <span className="spinner" />
                    Signing in…
                  </>
                ) : (
                  "Sign In"
                )}
              </button>
            </form>
          </div>
        )}

        {/* ── Footer ── */}
        <div className="card-footer">
          <div className="card-footer-top">
            <IconShield />
            Secured with Firebase Authentication
          </div>
          <div className="card-footer-bottom">
            Don't have an account?{' '}
            <button 
              onClick={() => navigate('/signup')}
              className="signup-link"
            >
              Sign Up
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "../../lib/supabase-browser";

export default function Login() {
  const supabase = useMemo(() => { try { return createClient(); } catch { return null; } }, []);
  const [mode, setMode] = useState<"email" | "phone">("email");
  const [action, setAction] = useState<"login" | "register">("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("mode") === "register") setAction("register");
  }, []);

  const fail = (error: unknown) => {
    const text = error && typeof error === "object" && "message" in error
      ? String(error.message)
      : "কাজটি করা যায়নি। আবার চেষ্টা করুন।";
    setMessage(text);
  };

  async function signInWithGoogle() {
    setMessage("");
    if (!supabase) { setMessage("Login service এখন সাময়িকভাবে unavailable। পরে আবার চেষ্টা করুন।"); return; }
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      });
      if (error) throw error;
    } catch (error) {
      fail(error);
      setBusy(false);
    }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setMessage("");
    if (!supabase) { setMessage("Login service এখন সাময়িকভাবে unavailable। পরে আবার চেষ্টা করুন।"); return; }
    setBusy(true);
    try {
      if (mode === "email") {
        if (action === "login") {
          const { error } = await supabase.auth.signInWithPassword({ email, password });
          if (error) throw error;
          window.location.href = "/";
        } else {
          const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: { data: { full_name: fullName.trim() } },
          });
          if (error) throw error;
          if (data.session && data.user) {
            const { error: profileError } = await supabase.from("profiles").update({
              full_name: fullName.trim(),
              phone: phone.trim(),
              updated_at: new Date().toISOString(),
            }).eq("id", data.user.id);
            if (profileError) throw profileError;
            window.location.href = "/";
          } else {
            setMessage("অ্যাকাউন্ট তৈরি করা যাচ্ছে না। Supabase Auth settings আবার পরীক্ষা করুন।");
            setAction("login");
          }
        }
      } else {
        const normalizedPhone = phone.trim().replace(/^0/, "+880");
        if (!sent) {
          const { error } = await supabase.auth.signInWithOtp({ phone: normalizedPhone });
          if (error) throw error;
          setSent(true);
          setMessage("SMS code পাঠানো হয়েছে।");
        } else {
          const { error } = await supabase.auth.verifyOtp({ phone: normalizedPhone, token: code, type: "sms" });
          if (error) throw error;
          window.location.href = "/";
        }
      }
    } catch (error) {
      fail(error);
    } finally {
      setBusy(false);
    }
  }

  function switchMode(next: "email" | "phone") {
    setMode(next);
    setSent(false);
    setCode("");
    setMessage("");
  }

  return (
    <main className="auth-page">
      <section className="auth-brand-panel">
        <Link className="auth-logo" href="/">Quicko <span>BD.com</span></Link>
        <div className="auth-brand-content">
          <div className="auth-kicker">BANGLADESH&apos;S SMART SHOPPING DESTINATION</div>
          <h1>Good things.<br /><em>Better prices.</em></h1>
          <p>আপনার পছন্দের fashion, beauty ও everyday essentials—বিশ্বাসের সঙ্গে, ঘরে বসেই।</p>
          <div className="auth-benefits">
            <span><b>✓</b> Verified products</span>
            <span><b>✓</b> Fast home delivery</span>
            <span><b>✓</b> Cash on delivery</span>
          </div>
        </div>
        <div className="auth-orbit orbit-one" /><div className="auth-orbit orbit-two" />
        <div className="auth-glow" />
        <div className="auth-brand-footer">© 2026 Quicko BD.com · Shop with confidence</div>
      </section>

      <section className="auth-form-panel">
        <div className="auth-form-wrap">
          <Link className="auth-mobile-logo" href="/">Quicko <span>BD.com</span></Link>
          <div className="auth-card-head">
            <div className="auth-card-kicker">WELCOME BACK</div>
            <h2>{action === "login" ? "Welcome back" : "Create your account"}</h2>
            <p>{action === "login" ? "Log in to continue to your account" : "Join Quicko for a better way to shop"}</p>
          </div>

          <div className="auth-tabs">
            <button type="button" className={action === "login" ? "active" : ""} onClick={() => { setAction("login"); setMessage(""); }}>Login</button>
            <button type="button" className={action === "register" ? "active" : ""} onClick={() => { setAction("register"); setMessage(""); }}>Sign Up</button>
          </div>

          <div className="auth-methods">
            <button type="button" className={mode === "email" ? "active" : ""} onClick={() => switchMode("email")}>Email</button>
            <button type="button" className={mode === "phone" ? "active" : ""} onClick={() => switchMode("phone")}>Mobile SMS</button>
          </div>

          {mode === "email" && (
            <button type="button" className="google-button" onClick={signInWithGoogle} disabled={busy}>
              <span className="google-mark">G</span> Continue with Google
            </button>
          )}

          <div className="auth-divider"><span>or continue with {mode === "email" ? "email" : "mobile"}</span></div>

          <form onSubmit={submit} className="auth-form">
            {mode === "email" && action === "register" && (
              <label className="auth-field"><span>Full name</span><input required value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Your full name" /></label>
            )}
            {mode === "email" && action === "register" && (
              <label className="auth-field"><span>Mobile number</span><input required type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="01XXXXXXXXX" /></label>
            )}
            <label className="auth-field"><span>{mode === "email" ? "Email address" : "Mobile number"}</span><input required type={mode === "email" ? "email" : "tel"} value={mode === "email" ? email : phone} onChange={e => mode === "email" ? setEmail(e.target.value) : setPhone(e.target.value)} placeholder={mode === "email" ? "you@example.com" : "01XXXXXXXXX"} /></label>
            {mode === "email" && <label className="auth-field"><span>Password {action === "login" && <button type="button" className="forgot-link">Forgot?</button>}</span><input required minLength={6} type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter your password" /></label>}
            {sent && <label className="auth-field"><span>SMS verification code</span><input required value={code} onChange={e => setCode(e.target.value.replace(/\D/g, "").slice(0, 8))} inputMode="numeric" autoComplete="one-time-code" placeholder="Enter 6-digit code" /></label>}
            <button className="auth-submit" disabled={busy}>{busy ? "Please wait..." : mode === "phone" ? (sent ? "Verify code" : "Send SMS code") : action === "login" ? "Log In" : "Create account"}</button>
          </form>

          {message && <div className="auth-message">{message}</div>}
          <p className="auth-safe-note">{mode === "phone" ? "SMS verification code is required for secure mobile login." : "Your email password is encrypted by Supabase and never shared with Quicko."}</p>
          <Link className="auth-back-link" href="/">← Back to Quicko BD.com</Link>
        </div>
      </section>
    </main>
  );
}

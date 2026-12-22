"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "../../lib/supabase-browser";

export default function Login() {
  const supabase = createClient();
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

  const fail = (error: unknown) => {
    const message = error && typeof error === "object" && "message" in error
      ? String(error.message)
      : "কাজটি করা যায়নি। আবার চেষ্টা করুন।";
    setMessage(message);
  };

  async function signInWithGoogle() {
    setMessage("");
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

          if (data.session) {
            window.location.href = "/";
          } else {
            setMessage("অ্যাকাউন্ট তৈরি হয়েছে। আপনার email inbox থেকে confirmation link খুলে লগইন করুন।");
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
          const { error } = await supabase.auth.verifyOtp({
            phone: normalizedPhone,
            token: code,
            type: "sms",
          });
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
    <>
      <header className="topbar">
        <div className="wrap toprow">
          <Link className="brand" href="/">Quicko<span>.com</span></Link>
          <Link href="/">দোকানে ফিরে যান</Link>
        </div>
      </header>
      <main style={{ minHeight: "calc(100vh - 70px)", background: "linear-gradient(135deg,#eef6ff 0%,#f8fbff 55%,#fff7ed 100%)", padding: "28px 16px 60px" }}>
        <section className="panel" style={{ maxWidth: 520, margin: "0 auto", background: "#ffffff", border: "1px solid #dbe7f5", borderRadius: 20, boxShadow: "0 18px 50px rgba(15,56,99,.12)", padding: 24 }}>
          <h1>{mode === "email" ? "Login / Register" : "Mobile SMS Login"}</h1>
          <p className="muted">নিরাপদে লগইন করুন। আপনার Gmail বা অন্য কোনো email-এর password আমাদের কাছে কখনোই দিতে হবে না।</p>

          <div className="row">
            <button type="button" className={'btn ' + (mode === 'email' ? '' : 'secondary')} onClick={() => switchMode('email')}>Email + Password</button>
            <button type="button" className={'btn ' + (mode === 'phone' ? '' : 'secondary')} onClick={() => switchMode('phone')}>Mobile SMS</button>
          </div>

          {mode === 'email' && (
            <>
              <div className="row" style={{ marginTop: 12 }}>
                <button type="button" className={'btn ' + (action === 'login' ? '' : 'secondary')} onClick={() => { setAction('login'); setMessage(''); }}>Login</button>
                <button type="button" className={'btn ' + (action === 'register' ? '' : 'secondary')} onClick={() => { setAction('register'); setMessage(''); }}>Register</button>
              </div>
              <button type="button" className="btn secondary" style={{ width: "100%", marginTop: 12 }} onClick={signInWithGoogle} disabled={busy}>
                Google দিয়ে চালিয়ে যান
              </button>
            </>
          )}

          <form onSubmit={submit}>
            {mode === 'email' && action === 'register' && (
              <div className="field">
                <label>আপনার নাম</label>
                <input required value={fullName} onChange={e => setFullName(e.target.value)} placeholder="পূর্ণ নাম" />
              </div>
            )}
            <div className="field">
              <label>{mode === 'email' ? 'Email address' : 'মোবাইল নম্বর'}</label>
              <input required type={mode === 'email' ? 'email' : 'tel'} value={mode === 'email' ? email : phone} onChange={e => mode === 'email' ? setEmail(e.target.value) : setPhone(e.target.value)} placeholder={mode === 'email' ? 'you@example.com' : '01XXXXXXXXX'} />
            </div>
            {mode === 'email' && (
              <div className="field">
                <label>Password</label>
                <input required minLength={6} type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="কমপক্ষে ৬ অক্ষর" />
              </div>
            )}
            {sent && (
              <div className="field">
                <label>SMS verification code</label>
                <input required value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 8))} inputMode="numeric" autoComplete="one-time-code" placeholder="৬ অঙ্কের code" />
              </div>
            )}
            <div className="row">
              <button className="btn" disabled={busy}>
                {busy ? 'অপেক্ষা করুন...' : mode === 'phone' ? (sent ? 'Verify SMS code' : 'Send SMS code') : action === 'login' ? 'Login' : 'Create account'}
              </button>
            </div>
          </form>

          {message && <div className="notice">{message}</div>}
          <p className="muted" style={{ marginTop: 16, fontSize: 11 }}>
            Email registration-এ Supabase-এর email confirmation setting চালু থাকলে inbox-এর link verify করতে হবে। Phone login-এ SMS verification code প্রয়োজন।
          </p>
        </section>
      </main>
    </>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "../../lib/supabase-browser";
import MobileNav from "../components/mobile-nav";

type Profile = { full_name: string | null; phone: string | null; role: "customer" | "admin"; created_at: string };
type Order = { id: string; order_number: string; total_bdt: number; payment_method: string; payment_status: string; order_status: string; tracking_number: string | null; courier_name: string | null; created_at: string };
const money = (n: number) => "৳" + Number(n || 0).toLocaleString("en-BD");
const paymentLabel: Record<string, string> = { cod: "Cash on Delivery", bkash: "bKash", nagad: "Nagad", bank: "Bank Account" };

export default function Profile() {
  const supabase = useMemo(() => { try { return createClient(); } catch { return null; } }, []);
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [busy, setBusy] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    (async () => {
      if (!supabase) { setMessage("Profile service এখন সাময়িকভাবে unavailable। পরে আবার চেষ্টা করুন।"); setBusy(false); return; }
      const { data: { user: current } } = await supabase.auth.getUser();
      if (!current) { setBusy(false); return; }
      setUser(current);
      const [p, o] = await Promise.all([
        supabase.from("profiles").select("full_name,phone,role,created_at").eq("id", current.id).maybeSingle(),
        supabase.from("orders").select("id,order_number,total_bdt,payment_method,payment_status,order_status,tracking_number,courier_name,created_at").eq("customer_id", current.id).order("created_at", { ascending: false }),
      ]);
      if (p.error || o.error) setMessage("তথ্য লোড করা যায়নি। আবার চেষ্টা করুন।");
      setProfile(p.data || null); setOrders(o.data || []); setBusy(false);
    })();
  }, [supabase]);

  async function signOut() { if (supabase) await supabase.auth.signOut(); window.location.href = "/"; }
  if (busy) return <main className="profile-page"><div className="profile-shell"><p>Profile লোড হচ্ছে...</p></div></main>;
  if (!user) return <main className="profile-page"><div className="profile-shell"><header className="profile-top"><Link href="/" className="profile-brand"><span>Quicko</span> BD.com</Link><div className="profile-auth-links"><Link href="/login">Login</Link><Link href="/login?mode=register" className="profile-register">New Registration</Link></div></header><section className="profile-guest"><span className="profile-eyebrow">QUICKO BD.COM ACCOUNT</span><h1>আপনার shopping profile তৈরি করুন</h1><p>Order history, payment status এবং delivery tracking এক জায়গায় দেখতে Login করুন অথবা নতুন account খুলুন।</p><div><Link href="/login" className="profile-primary">Login করুন</Link><Link href="/login?mode=register" className="profile-secondary">New Registration</Link></div></section></div><MobileNav active="profile" /></main>;

  return <main className="profile-page">
    <div className="profile-shell">
      <header className="profile-top"><Link href="/" className="profile-brand"><span>Quicko</span> BD.com</Link><div className="profile-top-actions"><span className="profile-current">PROFILE</span>{profile?.role === "admin" && <Link href="/admin" className="profile-admin-link">Admin Panel</Link>}<Link href="/" className="profile-back">← দোকানে ফিরুন</Link></div></header>
      <section className="profile-hero"><div className="profile-avatar">{(profile?.full_name || user.email || "Q").slice(0, 1).toUpperCase()}</div><div><span className="profile-eyebrow">{profile?.role === "admin" ? "ADMIN ACCOUNT" : "MY ACCOUNT"}</span><h1>{profile?.full_name || "Quicko customer"}</h1><p>{user.email || user.phone || "আপনার Quicko account"}</p></div><button className="profile-logout" onClick={signOut}>লগআউট</button></section>
      <section className="profile-shortcuts"><Link href="/chat"><span>◌</span><strong>Help</strong><small>Support center</small></Link><Link href="/wallet"><span>৳</span><strong>Wallet</strong><small>Payment methods</small></Link><Link href="/activity"><span>◷</span><strong>Activity</strong><small>Orders & updates</small></Link></section>
      {message && <div className="profile-message">{message}</div>}
      <div className="profile-grid">
        <section className="profile-card"><div className="profile-card-title"><span>ACCOUNT DETAILS</span><b>আপনার তথ্য</b></div><div className="profile-details"><div><small>নাম</small><strong>{profile?.full_name || "—"}</strong></div><div><small>Email</small><strong>{user.email || "—"}</strong></div><div><small>মোবাইল</small><strong>{profile?.phone || user.phone || "—"}</strong></div><div><small>সদস্য হয়েছেন</small><strong>{profile?.created_at ? new Date(profile.created_at).toLocaleDateString("bn-BD") : "—"}</strong></div></div></section>
        <section className="profile-card help-card"><div className="profile-card-title"><span>QUICK SUPPORT</span><b>সাহায্য দরকার?</b></div><p>Order, delivery বা payment সংক্রান্ত কোনো সমস্যা হলে আমাদের সঙ্গে যোগাযোগ করুন।</p><a href="tel:+8801703398801">☎ 01703398801</a><a href="https://wa.me/8801703398801?text=Hello%20Quicko%20Support" target="_blank" rel="noreferrer">◉ WhatsApp-এ কথা বলুন</a><a href="mailto:1292faysal@gmail.com">✉ 1292faysal@gmail.com</a><small>সাধারণত order number উল্লেখ করলে দ্রুত সাহায্য করা যায়।</small></section>
      </div>
      <section className="profile-card orders-card"><div className="profile-card-title"><span>ORDER HISTORY</span><b>আপনার অর্ডার ({orders.length})</b></div>{orders.length === 0 ? <div className="profile-empty"><strong>এখনো কোনো login account order নেই</strong><p>Guest order-এর confirmation number সংরক্ষণ করে রাখুন।</p><Link href="/">Shopping শুরু করুন →</Link></div> : <div className="profile-orders">{orders.map(o => <article key={o.id} className="profile-order"><div><small>{new Date(o.created_at).toLocaleString("bn-BD")}</small><h3>{o.order_number}</h3><p>{paymentLabel[o.payment_method] || o.payment_method} · {money(o.total_bdt)}</p></div><div className="order-statuses"><span className={`status payment-${o.payment_status}`}>Payment: {o.payment_status}</span><span className={`status order-${o.order_status}`}>Order: {o.order_status}</span>{o.tracking_number && <small>Tracking: {o.tracking_number}{o.courier_name ? ` · ${o.courier_name}` : ""}</small>}</div></article>)}</div>}</section>
      <footer className="profile-footer">Quicko BD.com · Secure account area</footer>
    </div>
    <MobileNav active="profile" />
  </main>;
}

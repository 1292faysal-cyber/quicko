"use client";

import Link from "next/link";
import MobileNav from "../components/mobile-nav";

export default function ChatPage() {
  return <main className="quicko-subpage">
    <div className="quicko-sub-shell">
      <header className="quicko-sub-head"><Link href="/" className="profile-brand"><span>Quicko</span> BD.com</Link><span className="sub-kicker">SUPPORT CENTER</span></header>
      <section className="sub-hero"><span className="profile-eyebrow">QUICKO CARE</span><h1>কীভাবে সাহায্য করতে পারি?</h1><p>Order, delivery, payment বা product নিয়ে আমাদের সঙ্গে সহজে যোগাযোগ করুন।</p></section>
      <section className="quicko-action-grid">
        <a className="quicko-action-card" href="https://wa.me/8801703398801?text=Hello%20Quicko%20Support" target="_blank" rel="noreferrer"><span>◉</span><strong>WhatsApp chat</strong><small>দ্রুত message পাঠান</small></a>
        <a className="quicko-action-card" href="tel:+8801703398801"><span>☎</span><strong>Call support</strong><small>01703398801</small></a>
        <a className="quicko-action-card" href="mailto:1292faysal@gmail.com"><span>✉</span><strong>Email us</strong><small>1292faysal@gmail.com</small></a>
      </section>
      <section className="quicko-faq-card"><span className="profile-eyebrow">QUICK ANSWERS</span><h2>সাধারণ প্রশ্ন</h2><details><summary>Order কোথায় দেখব?</summary><p>Profile থেকে Activity খুললে আপনার account-এর order status ও tracking দেখা যাবে।</p></details><details><summary>Guest order-এর update কীভাবে পাব?</summary><p>Order number এবং checkout-এর mobile number সংরক্ষণ করুন; support-এ জানালে আমরা সাহায্য করব।</p></details><details><summary>Payment status কোথায় দেখা যাবে?</summary><p>Profile-এর Activity section-এ payment status দেখানো হবে।</p></details></section>
    </div>
    <MobileNav active="chat" />
  </main>;
}

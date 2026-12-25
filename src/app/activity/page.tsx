"use client";

import Link from "next/link";
import MobileNav from "../components/mobile-nav";

export default function ActivityPage() {
  return <main className="quicko-subpage">
    <div className="quicko-sub-shell">
      <header className="quicko-sub-head"><Link href="/" className="profile-brand"><span>Quicko</span> BD.com</Link><span className="sub-kicker">YOUR ACTIVITY</span></header>
      <section className="sub-hero"><span className="profile-eyebrow">ORDERS & UPDATES</span><h1>আপনার activity</h1><p>Order, payment এবং delivery-এর সব update এক জায়গায় দেখুন।</p></section>
      <section className="activity-summary"><div><strong>0</strong><small>Active orders</small></div><div><strong>0</strong><small>Completed</small></div><div><strong>৳0</strong><small>Total spent</small></div></section>
      <section className="quicko-faq-card activity-empty"><span className="empty-icon">▣</span><h2>এখনো কোনো activity নেই</h2><p>আপনার প্রথম order করলে এখানেই order status, payment ও tracking দেখা যাবে।</p><Link href="/" className="profile-primary">Shopping শুরু করুন</Link></section>
    </div>
    <MobileNav active="activity" />
  </main>;
}

import Link from "next/link";
import MobileNav from "../components/mobile-nav";

export default function WalletPage() {
  return <main className="quicko-subpage"><div className="quicko-sub-shell"><header className="quicko-sub-head"><Link href="/" className="profile-brand"><span>Quicko</span> BD.com</Link><span className="sub-kicker">PAYMENTS</span></header><section className="sub-hero"><span className="profile-eyebrow">QUICKO WALLET</span><h1>Payment methods</h1><p>আপনার payment preference এখানে দেখা যাবে। Quicko এখনো কোনো card বা payment credential সংরক্ষণ করছে না।</p></section><section className="wallet-list"><div><span>৳</span><strong>Cash on Delivery</strong><small>Available at checkout</small></div><div><span>৳</span><strong>bKash / Nagad</strong><small>Payment confirmation placeholder</small></div><div><span>▤</span><strong>Bank account</strong><small>Payment confirmation placeholder</small></div></section></div><MobileNav active="profile" /></main>;
}

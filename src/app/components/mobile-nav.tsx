"use client";

import Link from "next/link";

export default function MobileNav({ active }: { active: "home" | "activity" | "chat" | "profile" | "search" }) {
  return (
    <nav className="quicko-mobile-nav" aria-label="Quicko main navigation">
      <Link className={active === "home" ? "active" : ""} href="/"><span>⌂</span><small>Home</small></Link>
      <Link className={active === "activity" ? "active" : ""} href="/activity"><span>▣</span><small>Activity</small></Link>
      <Link className={active === "chat" ? "active" : ""} href="/chat"><span>◌</span><small>Chat</small></Link>
      <Link className={active === "profile" ? "active" : ""} href="/profile"><span>♙</span><small>Profile</small></Link>
      <Link className={active === "search" ? "active" : ""} href="/#products"><span>⌕</span><small>Search</small></Link>
    </nav>
  );
}

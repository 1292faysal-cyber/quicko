"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "../lib/supabase-browser";
import MobileNav from "./components/mobile-nav";

type Product = { id: string; name: string; description: string; price_bdt: number; compare_at_price_bdt: number | null; stock_quantity: number; image_urls: string[]; category_id: string | null; sizes?: string[]; size_prices?: Record<string, number> };
type CartItem = { product: Product; quantity: number; size?: string };
const money = (n: number) => "৳" + Number(n || 0).toLocaleString("en-BD");
const fallback = "https://placehold.co/800x800/151916/e9c45b?text=Quicko BD.com";

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState("featured");
  const [settings, setSettings] = useState({ delivery_fee_bdt: 120, free_delivery_threshold_bdt: null as number | null });
  const [busy, setBusy] = useState(true);
  const [message, setMessage] = useState("");
  const [user, setUser] = useState<any>(null);
  const [showCheckout, setShowCheckout] = useState(false);
  const [showCart, setShowCart] = useState(false);
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});
  const itemPrice = (item: CartItem) => Number(item.product.size_prices?.[item.size || ""] || item.product.price_bdt);
  const selectedPrice = (p: Product) => Number(p.size_prices?.[selectedSizes[p.id] || ""] || p.price_bdt);
  const [orderResult, setOrderResult] = useState("");
  const [checkout, setCheckout] = useState({ name: "", phone: "", address: "", district: "Dhaka", postcode: "", note: "", payment: "cod" as "cod" | "bkash" | "nagad" | "bank" });
  const [lang, setLang] = useState<"bn" | "en">("bn");
  const isBn = lang === "bn";
  const catName = (name: string) => isBn ? name : ({ "কাঁচের চুড়ি (Glass Bangles)": "Glass Bangles", "পাথর বা মুক্তার দুল (Pearl or Stone Earrings)": "Pearl or Stone Earrings", "লটকানো দুল বা ঝুমকা (Jhumka & Danglers)": "Jhumka & Danglers", "স্টাড বা ছোট দুল (Studs)": "Stud Earrings", "হুপ বা গোল রিং দুল (Hoops)": "Hoop Earrings", "Fake/Press-on Nails": "Fake/Press-on Nails" } as Record<string, string>)[name] || name;
  const subtotal = useMemo(() => cart.reduce((s, i) => s + itemPrice(i) * i.quantity, 0), [cart]);
  const delivery = settings.free_delivery_threshold_bdt && subtotal >= settings.free_delivery_threshold_bdt ? 0 : settings.delivery_fee_bdt;
  const supabase = useMemo(() => { try { return createClient(); } catch { return null; } }, []);

  useEffect(() => {
    if (!supabase) { setBusy(false); setMessage("প্রথমে .env.local ফাইলে Supabase URL ও public/anon key সেট করুন।"); return; }
    let alive = true;
    (async () => {
      const [p, c, s, u] = await Promise.all([
        supabase.from("products").select("id,name,description,price_bdt,compare_at_price_bdt,stock_quantity,image_urls,category_id,sizes,size_prices").eq("is_active", true).order("created_at", { ascending: false }),
        supabase.from("categories").select("id,name").eq("is_active", true).order("name"),
        supabase.from("store_settings").select("delivery_fee_bdt,free_delivery_threshold_bdt").eq("id", true).maybeSingle(),
        supabase.auth.getUser(),
      ]);
      if (!alive) return;
      if (p.error) {
        // Keep the live shop usable while the optional size migration is pending.
        const legacy = await supabase.from("products").select("id,name,description,price_bdt,compare_at_price_bdt,stock_quantity,image_urls,category_id").eq("is_active", true).order("created_at", { ascending: false });
        if (legacy.error) setMessage("পণ্য লোড করা যায়নি। Supabase schema ও RLS সেটআপ পরীক্ষা করুন।");
        else setProducts((legacy.data || []) as Product[]);
      } else setProducts((p.data || []) as Product[]);
      setCategories(c.data || []); if (s.data) setSettings(s.data as any); setUser(u.data.user || null); setBusy(false);
    })();
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user || null));
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, [supabase]);

  const visible = [...products.filter(p => (category === "all" || p.category_id === category) && (p.name + " " + p.description).toLowerCase().includes(search.toLowerCase()))].sort((a, b) => sort === "price-low" ? a.price_bdt - b.price_bdt : sort === "price-high" ? b.price_bdt - a.price_bdt : sort === "new" ? a.name.localeCompare(b.name) : 0);
  function add(p: Product) { const size = selectedSizes[p.id] || ""; if (p.stock_quantity < 1) { setMessage("এই পণ্যটি এখন স্টকে নেই"); return; } if ((p.sizes?.length || 0) > 0 && !size) { setMessage("কার্টে যোগ করার আগে size নির্বাচন করুন"); return; } setCart(old => { const found = old.find(x => x.product.id === p.id && x.size === size); if (found) return old.map(x => x.product.id === p.id && x.size === size ? { ...x, quantity: Math.min(p.stock_quantity, x.quantity + 1) } : x); return [...old, { product: p, quantity: 1, size: size || undefined }]; }); setMessage("কার্টে যোগ হয়েছে"); setShowCart(true); }
  function quantity(id: string, size: string | undefined, q: number) { setCart(old => old.map(i => i.product.id === id && i.size === size ? { ...i, quantity: Math.max(1, Math.min(i.product.stock_quantity, q)) } : i)); }
  async function submitOrder(e: React.FormEvent) { e.preventDefault(); setMessage(""); if (!supabase) { setMessage("Supabase configure করা নেই।"); return; } const { data, error } = await supabase.rpc("place_order", { p_items: cart.map(i => ({ product_id: i.product.id, quantity: i.quantity, ...(i.size ? { size: i.size } : {}) })), p_customer_name: checkout.name, p_customer_phone: checkout.phone, p_shipping_address: checkout.address, p_shipping_district: checkout.district, p_shipping_postcode: checkout.postcode || null, p_payment_method: checkout.payment, p_customer_note: checkout.note || null }); if (error) { setMessage("অর্ডার করা যায়নি: " + error.message); return; } const result = Array.isArray(data) ? data[0] : data; setOrderResult(result?.order_number || "অর্ডার তৈরি হয়েছে"); setCart([]); setShowCheckout(false); setShowCart(false); setMessage(checkout.payment !== "cod" ? "অর্ডার তৈরি হয়েছে। নির্বাচিত payment method অনুযায়ী confirmation-এর জন্য আমরা যোগাযোগ করব।" : "অর্ডার সফলভাবে তৈরি হয়েছে।"); }

  return <div className="luxury-store">
    <header className="luxury-header">
      <div className="luxury-header-main">
        <Link className="luxury-brand" href="/"><span>Quicko</span> BD.com</Link>
        <div className="luxury-search"><span>⌕</span><input value={search} onChange={e => setSearch(e.target.value)} placeholder={isBn ? "পণ্য, ব্র্যান্ড খুঁজুন..." : "Search products, brands..."} /><button onClick={() => document.getElementById("products")?.scrollIntoView({ behavior: "smooth" })}>{isBn ? "খুঁজুন" : "Search"}</button></div>
        <div className="luxury-actions">
          <div className="language-switch" aria-label="Language selector"><button className={isBn ? "active" : ""} onClick={() => setLang("bn")}>বাংলা</button><button className={!isBn ? "active" : ""} onClick={() => setLang("en")}>EN</button></div>
          <Link href="/profile" className="luxury-account"><span>♙</span><small>{isBn ? "প্রোফাইল" : "Profile"}</small></Link>
          <button className="luxury-cart" onClick={() => setShowCart(true)}><span>▱</span><b>{cart.reduce((s, i) => s + i.quantity, 0)}</b></button>
        </div>
      </div>
      <nav className="luxury-nav"><button className="nav-menu" onClick={() => document.getElementById("products")?.scrollIntoView({ behavior: "smooth" })}>☰ <span>{isBn ? "সব কালেকশন" : "All collections"}</span></button>{categories.slice(0, 6).map(c => <button key={c.id} className={category === c.id ? "active" : ""} onClick={() => { setCategory(c.id); document.getElementById("products")?.scrollIntoView({ behavior: "smooth" }); }}>{catName(c.name)}</button>)}<span className="nav-note">{isBn ? "Curated for Bangladesh" : "Curated for Bangladesh"}</span></nav>
    </header>

    <main>
      <section className="luxury-intro">
        <div><span className="luxury-eyebrow">{isBn ? "নতুন collection · carefully curated" : "NEW COLLECTION · CAREFULLY CURATED"}</span><h1>{isBn ? "আপনার পছন্দের" : "Pieces made for"} <em>{isBn ? "সুন্দর জিনিস" : "your everyday"}</em></h1><p>{isBn ? "Style, beauty ও everyday essentials—আরও সুন্দরভাবে বেছে নিন।" : "Style, beauty and everyday essentials, selected with intention."}</p></div>
        <div className="intro-mark"><span>QB</span><small>Quicko BD.com</small></div>
      </section>
      {message && <div className="luxury-notice">{message}</div>}{orderResult && <div className="luxury-notice success">Order confirmed: <strong>{orderResult}</strong></div>}

      <section className="luxury-categories"><div className="luxury-section-heading"><div><span className="luxury-eyebrow">{isBn ? "আপনার style খুঁজুন" : "FIND YOUR STYLE"}</span><h2>{isBn ? "Shop by collection" : "Shop by collection"}</h2></div><button onClick={() => setCategory("all")}>{isBn ? "সব পণ্য" : "View all"} →</button></div><div className="luxury-category-row"><button className={category === "all" ? "active" : ""} onClick={() => setCategory("all")}><span>✦</span><b>{isBn ? "সবকিছু" : "Everything"}</b><small>{products.length} {isBn ? "পণ্য" : "items"}</small></button>{categories.slice(0, 5).map((c, i) => <button key={c.id} className={category === c.id ? "active" : ""} onClick={() => setCategory(c.id)}><span>{["◌", "◈", "✧", "◇", "⊹"][i]}</span><b>{catName(c.name)}</b><small>{isBn ? "এখন দেখুন" : "Explore now"}</small></button>)}</div></section>

      <section className="luxury-products" id="products"><div className="luxury-section-heading product-heading"><div><span className="luxury-eyebrow">{isBn ? "ভালোবাসা দিয়ে বাছাই করা" : "SELECTED FOR YOU"}</span><h2>{isBn ? "আজকের best picks" : "Today's best picks"}</h2><p>{visible.length} {isBn ? "টি premium product" : "premium products"}</p></div><select value={sort} onChange={e => setSort(e.target.value)}><option value="featured">{isBn ? "সেরা পছন্দ" : "Featured"}</option><option value="new">{isBn ? "নতুন আগে" : "Newest first"}</option><option value="price-low">{isBn ? "দাম কম থেকে বেশি" : "Price: low to high"}</option><option value="price-high">{isBn ? "দাম বেশি থেকে কম" : "Price: high to low"}</option></select></div>{busy ? <div className="luxury-loading">{isBn ? "পণ্য লোড হচ্ছে..." : "Curating your products..."}</div> : <div className="luxury-product-grid">{visible.map((p, index) => <article className="luxury-product-card" key={p.id}><div className="luxury-product-image"><img src={p.image_urls?.[0] || fallback} alt={p.name} />{index < 2 && <span>{index === 0 ? "BESTSELLER" : "TRENDING"}</span>}<button aria-label="Add to favourites">♡</button></div><div className="luxury-product-info"><small>{catName(categories.find(c => c.id === p.category_id)?.name || "Quicko BD.com pick")}</small><h3>{p.name}</h3><div className="luxury-rating">★★★★★ <i>{isBn ? " নতুন পছন্দ" : " New favourite"}</i></div><div className="luxury-price"><strong>{money(selectedPrice(p))}</strong>{p.compare_at_price_bdt && <><del>{money(p.compare_at_price_bdt)}</del><em>-{Math.round((1 - selectedPrice(p) / p.compare_at_price_bdt) * 100)}%</em></>}</div><p className={p.stock_quantity > 0 ? "in-stock" : "out-stock"}>{p.stock_quantity > 0 ? (isBn ? "● স্টকে আছে · ready to ship" : "● In stock · ready to ship") : (isBn ? "স্টক শেষ" : "Out of stock")}</p>{(p.sizes?.length || 0) > 0 && <select className="product-size-select" aria-label="Size নির্বাচন করুন" value={selectedSizes[p.id] || ""} onChange={e => setSelectedSizes(old => ({ ...old, [p.id]: e.target.value }))}><option value="">{isBn ? "Size নির্বাচন করুন" : "Select size"}</option>{p.sizes!.map(size => <option key={size} value={size}>{size}</option>)}</select>}{(p.sizes?.length || 0) > 0 && <small className="size-price-note">{isBn ? "নির্বাচিত size-এর দাম" : "Selected size price"}: {money(selectedPrice(p))}</small>}<button className="luxury-add" disabled={p.stock_quantity < 1 || ((p.sizes?.length || 0) > 0 && !selectedSizes[p.id])} onClick={() => add(p)}>{isBn ? "কার্টে যোগ করুন" : "Add to cart"}<span>+</span></button></div></article>)}</div>}{!busy && products.length === 0 && <div className="luxury-empty">এখনো কোনো পণ্য যোগ করা হয়নি। অ্যাডমিন প্যানেল থেকে পণ্য যোগ করুন।</div>}</section>
    </main>

    {showCart && <div className="drawer-backdrop" onClick={() => setShowCart(false)}><aside className="cart-drawer" onClick={e => e.stopPropagation()}><div className="drawer-head"><div><span className="eyebrow">Your selection</span><h2>আপনার কার্ট <small>({cart.reduce((s, i) => s + i.quantity, 0)})</small></h2></div><button className="close-button" onClick={() => setShowCart(false)}>×</button></div>{cart.length === 0 ? <div className="drawer-empty"><div>▱</div><h3>কার্ট এখনো খালি</h3><p>আপনার পছন্দের পণ্য যোগ করুন।</p></div> : <><div className="drawer-items">{cart.map(i => <div className="drawer-item" key={i.product.id}><img src={i.product.image_urls?.[0] || fallback} alt="" /><div className="drawer-item-main"><strong>{i.product.name}</strong>{i.size && <small className="cart-item-size">Size: {i.size}</small>}<span>{money(itemPrice(i))}</span><div className="quantity-control"><button onClick={() => quantity(i.product.id, i.size, i.quantity - 1)}>-</button><b>{i.quantity}</b><button onClick={() => quantity(i.product.id, i.size, i.quantity + 1)}>+</button><button className="remove" onClick={() => setCart(old => old.filter(x => !(x.product.id === i.product.id && x.size === i.size)))}>Remove</button></div></div></div>)}</div><div className="drawer-summary"><div><span>Subtotal</span><strong>{money(subtotal)}</strong></div><div><span>Delivery</span><strong>{delivery === 0 ? "FREE" : money(delivery)}</strong></div><hr /><div className="total-line"><span>Total</span><strong>{money(subtotal + delivery)}</strong></div><button className="btn btn-primary full" onClick={() => { setShowCheckout(true); setMessage(""); }}>Login ছাড়াই Checkout করুন →</button>{showCheckout && <form className="drawer-form" onSubmit={submitOrder}><p className="checkout-note">অর্ডারের জন্য login লাগবে না। নাম, মোবাইল নম্বর ও পূর্ণ ঠিকানা দিন। <Link href="/login">অথবা আগে লগইন করুন</Link>।</p><input required placeholder="আপনার নাম" value={checkout.name} onChange={e => setCheckout({ ...checkout, name: e.target.value })} /><input required minLength={8} placeholder="মোবাইল নম্বর" value={checkout.phone} onChange={e => setCheckout({ ...checkout, phone: e.target.value })} /><textarea required minLength={5} placeholder="পূর্ণ ঠিকানা" value={checkout.address} onChange={e => setCheckout({ ...checkout, address: e.target.value })} /><input required placeholder="জেলা" value={checkout.district} onChange={e => setCheckout({ ...checkout, district: e.target.value })} /><input placeholder="পোস্টকোড (ঐচ্ছিক)" value={checkout.postcode} onChange={e => setCheckout({ ...checkout, postcode: e.target.value })} /><select value={checkout.payment} onChange={e => setCheckout({ ...checkout, payment: e.target.value as "cod" | "bkash" | "nagad" | "bank" })}><option value="cod">Cash on Delivery (COD)</option><option value="bkash">bKash (payment confirmation call)</option><option value="nagad">Nagad (payment confirmation call)</option><option value="bank">Bank Account (payment confirmation call)</option></select><textarea placeholder="অতিরিক্ত নোট (ঐচ্ছিক)" value={checkout.note} onChange={e => setCheckout({ ...checkout, note: e.target.value })} /><button className="btn btn-primary full" type="submit">Order confirm করুন</button></form>}</div></>}</aside></div>}
    <MobileNav active="home" />
  </div>;
}

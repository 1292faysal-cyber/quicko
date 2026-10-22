 "use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "../lib/supabase-browser";

type Product = {id:string;name:string;description:string;price_bdt:number;compare_at_price_bdt:number|null;stock_quantity:number;image_urls:string[];category_id:string|null};
type CartItem = {product:Product; quantity:number};

const money = (n:number) => "৳" + Number(n || 0).toLocaleString("en-BD");
const fallback = "https://placehold.co/600x400?text=Quicko.com";

export default function Home() {
  const [products,setProducts] = useState<Product[]>([]);
  const [categories,setCategories] = useState<{id:string;name:string}[]>([]);
  const [cart,setCart] = useState<CartItem[]>([]);
  const [search,setSearch] = useState("");
  const [category,setCategory] = useState("all");
  const [settings,setSettings] = useState({delivery_fee_bdt:60,free_delivery_threshold_bdt:null as number|null});
  const [busy,setBusy] = useState(true);
  const [message,setMessage] = useState("");
  const [user,setUser] = useState<any>(null);
  const [checkout,setCheckout] = useState({name:"",phone:"",address:"",district:"Dhaka",postcode:"",note:"",payment:"cod" as "cod"|"online"});
  const [showCheckout,setShowCheckout] = useState(false);
  const [orderResult,setOrderResult] = useState("");
  const subtotal = useMemo(()=>cart.reduce((s,i)=>s+i.product.price_bdt*i.quantity,0),[cart]);
  const delivery = settings.free_delivery_threshold_bdt && subtotal >= settings.free_delivery_threshold_bdt ? 0 : settings.delivery_fee_bdt;
  const supabase = useMemo(()=>{try{return createClient()}catch{return null}},[]);

  useEffect(()=>{
    if(!supabase){setBusy(false);setMessage("প্রথমে .env.local ফাইলে Supabase URL ও public/anon key সেট করুন।");return;}
    let alive=true;
    (async()=>{
      const [p,c,s,u] = await Promise.all([
        supabase.from("products").select("id,name,description,price_bdt,compare_at_price_bdt,stock_quantity,image_urls,category_id").eq("is_active",true).order("created_at",{ascending:false}),
        supabase.from("categories").select("id,name").eq("is_active",true).order("name"),
        supabase.from("store_settings").select("delivery_fee_bdt,free_delivery_threshold_bdt").eq("id",true).maybeSingle(),
        supabase.auth.getUser()
      ]);
      if(!alive)return;
      if(p.error)setMessage("পণ্য লোড করা যায়নি। Supabase schema ও RLS সেটআপ পরীক্ষা করুন।");
      else setProducts((p.data||[]) as Product[]);
      setCategories(c.data||[]);
      if(s.data)setSettings(s.data as any);
      setUser(u.data.user||null);
      setBusy(false);
    })();
    const {data:listener}=supabase.auth.onAuthStateChange((_event,session)=>setUser(session?.user||null));
    return ()=>{alive=false;listener.subscription.unsubscribe()};
  },[supabase]);

  const visible = products.filter(p => (category==="all"||p.category_id===category) && (p.name+" "+p.description).toLowerCase().includes(search.toLowerCase()));
  function add(p:Product){setCart(old=>{const found=old.find(x=>x.product.id===p.id);if(found)return old.map(x=>x.product.id===p.id?{...x,quantity:Math.min(p.stock_quantity, x.quantity+1)}:x);return [...old,{product:p,quantity:1}]});setMessage(p.stock_quantity<1?"এই পণ্যটি স্টকে নেই":"কার্ট আপডেট হয়েছে");}
  function quantity(id:string,q:number){setCart(old=>old.map(i=>i.product.id===id?{...i,quantity:Math.max(1,Math.min(i.product.stock_quantity,q))}:i));}
  async function submitOrder(e:React.FormEvent){
    e.preventDefault();setMessage("");
    if(!supabase){setMessage("Supabase configure করা নেই।");return}
    const {data:{user:current}}=await supabase.auth.getUser();
    if(!current){setMessage("অর্ডার দিতে আগে লগইন করুন।");return}
    const {data,error}=await supabase.rpc("place_order",{p_items:cart.map(i=>({product_id:i.product.id,quantity:i.quantity})),p_customer_name:checkout.name,p_customer_phone:checkout.phone,p_shipping_address:checkout.address,p_shipping_district:checkout.district,p_shipping_postcode:checkout.postcode||null,p_payment_method:checkout.payment,p_customer_note:checkout.note||null});
    if(error){setMessage("অর্ডার করা যায়নি: "+error.message);return}
    const result=Array.isArray(data)?data[0]:data;
    setOrderResult(result?.order_number||"অর্ডার তৈরি হয়েছে");setCart([]);setShowCheckout(false);setMessage("অর্ডার সফলভাবে তৈরি হয়েছে।");
    if(checkout.payment==="online")setMessage("অর্ডার তৈরি হয়েছে, কিন্তু অনলাইন পেমেন্ট এখনো গেটওয়ের সঙ্গে যুক্ত নয়। পেমেন্ট নিশ্চিত হয়নি।");
  }

  return <><header className="topbar"><div className="wrap toprow"><Link className="brand" href="/">Quicko<span>.com</span></Link><nav className="navlinks"><a href="#products">পণ্য</a><a href="#cart">কার্ট ({cart.reduce((s,i)=>s+i.quantity,0)})</a>{user?<><Link href="/admin">অ্যাডমিন</Link><button className="btn secondary" onClick={async()=>{await supabase?.auth.signOut();setUser(null)}}>লগআউট</button></>:<Link className="btn" href="/login">লগইন</Link>}</nav></div></header>
  <main className="wrap"><section className="hero"><h1>আপনার পছন্দের কেনাকাটা, Quicko-তে</h1><p>বাংলাদেশজুড়ে অনলাইন শপিং। দাম বাংলাদেশি টাকায়, অর্ডার ও ডেলিভারির আপডেট এক জায়গায়।</p><div className="row" style={{marginTop:18}}><a className="btn" href="#products">পণ্য দেখুন</a><span className="badge">COD উপলভ্য</span><span className="badge">BDT ৳</span></div></section>
  {message&&<div className="notice">{message}</div>}{orderResult&&<div className="notice success">অর্ডার নম্বর: <strong>{orderResult}</strong></div>}
  <div className="sectionhead" id="products"><h2>সব পণ্য</h2><span className="muted">{visible.length}টি পণ্য</span></div>
  <div className="row"><input className="search" style={{flex:"1 1 230px"}} placeholder="পণ্য খুঁজুন..." value={search} onChange={e=>setSearch(e.target.value)}/><select className="search" style={{width:"auto",minWidth:150}} value={category} onChange={e=>setCategory(e.target.value)}><option value="all">সব ক্যাটাগরি</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
  {busy?<p>পণ্য লোড হচ্ছে...</p>:<div className="grid">{visible.map(p=><article className="product" key={p.id}><img src={p.image_urls?.[0]||fallback} alt={p.name}/><div className="pad"><h3>{p.name}</h3><p className="muted">{p.description}</p><div><span className="price">{money(p.price_bdt)}</span>{p.compare_at_price_bdt&&<span className="oldprice">{money(p.compare_at_price_bdt)}</span>}</div><span className="muted">{p.stock_quantity>0?`স্টকে আছে: ${p.stock_quantity}`:"স্টক শেষ"}</span><button className="btn" disabled={p.stock_quantity<1} onClick={()=>add(p)}>কার্টে যোগ করুন</button></div></article>)}</div>}
  {!busy&&products.length===0&&<div className="panel">এখনো কোনো পণ্য যোগ করা হয়নি। অ্যাডমিন প্যানেল থেকে পণ্য যোগ করুন।</div>}
  <div className="layout"><section className="panel" id="cart"><h2>আপনার কার্ট</h2>{cart.length===0?<p className="muted">কার্ট খালি। পণ্য যোগ করুন।</p>:cart.map(i=><div className="cartitem" key={i.product.id}><img src={i.product.image_urls?.[0]||fallback} alt=""/><div><strong>{i.product.name}</strong><div className="muted">{money(i.product.price_bdt)} × <input aria-label="পরিমাণ" type="number" min="1" max={i.product.stock_quantity} value={i.quantity} style={{width:62,padding:4}} onChange={e=>quantity(i.product.id,Number(e.target.value))}/></div></div><div><strong>{money(i.product.price_bdt*i.quantity)}</strong><button className="btn secondary" style={{display:"block",padding:"5px 8px",marginTop:6}} onClick={()=>setCart(old=>old.filter(x=>x.product.id!==i.product.id))}>সরান</button></div></div>)}</section>
  <aside className="panel"><h2>অর্ডার সারাংশ</h2><div className="row" style={{justifyContent:"space-between"}}><span>পণ্যের দাম</span><strong>{money(subtotal)}</strong></div><div className="row" style={{justifyContent:"space-between",marginTop:10}}><span>ডেলিভারি</span><strong>{money(delivery)}</strong></div><hr/><div className="row" style={{justifyContent:"space-between"}}><strong>মোট</strong><strong className="price">{money(subtotal+delivery)}</strong></div><button className="btn" style={{width:"100%",marginTop:16}} disabled={!cart.length} onClick={()=>{setShowCheckout(!showCheckout);if(!user)setMessage("চেকআউটের আগে লগইন করতে হবে।")}}>চেকআউট করুন</button><p className="small">অনলাইন পেমেন্ট অপশনটি গেটওয়ে যুক্ত না হওয়া পর্যন্ত পেমেন্ট সম্পন্ন করে না।</p></aside></div>
  {showCheckout&&<section className="panel"><h2>ডেলিভারি তথ্য</h2>{!user?<p>অর্ডার দেওয়ার আগে <Link href="/login"><u>লগইন করুন</u></Link>। লগইন করে আবার চেকআউট খুলুন।</p>:<form onSubmit={submitOrder}><div className="field"><label>আপনার নাম</label><input required minLength={2} value={checkout.name} onChange={e=>setCheckout({...checkout,name:e.target.value})}/></div><div className="field"><label>মোবাইল নম্বর</label><input required minLength={8} value={checkout.phone} onChange={e=>setCheckout({...checkout,phone:e.target.value})}/></div><div className="field"><label>পূর্ণ ঠিকানা</label><textarea required minLength={5} value={checkout.address} onChange={e=>setCheckout({...checkout,address:e.target.value})}/></div><div className="field"><label>জেলা</label><input required value={checkout.district} onChange={e=>setCheckout({...checkout,district:e.target.value})}/></div><div className="field"><label>পোস্টকোড (ঐচ্ছিক)</label><input value={checkout.postcode} onChange={e=>setCheckout({...checkout,postcode:e.target.value})}/></div><div className="field"><label>পেমেন্ট পদ্ধতি</label><select value={checkout.payment} onChange={e=>setCheckout({...checkout,payment:e.target.value as "cod"|"online"})}><option value="cod">ক্যাশ অন ডেলিভারি (COD)</option><option value="online">অনলাইন (গেটওয়ে এখনো যুক্ত হয়নি)</option></select></div><div className="field"><label>নোট (ঐচ্ছিক)</label><textarea value={checkout.note} onChange={e=>setCheckout({...checkout,note:e.target.value})}/></div><button className="btn" type="submit">অর্ডার নিশ্চিত করুন</button></form>}</section>}
  <footer className="footer">© {new Date().getFullYear()} Quicko.com · বাংলাদেশ · BDT ৳ · কাস্টমার সহায়তার তথ্য অ্যাডমিন সেটিংসে যোগ করুন।</footer></main></>;
}
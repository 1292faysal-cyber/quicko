"use client";
import {useMemo,useState} from "react";
import Link from "next/link";
import {createClient} from "../../lib/supabase-browser";

function normalizePhone(value:string){
 const raw=value.trim().replace(/[\s()-]/g,"");
 if(/^01\d{9}$/.test(raw)) return `+880${raw.slice(1)}`;
 if(/^8801\d{9}$/.test(raw)) return `+${raw}`;
 return raw;
}
function friendlyAuthError(error:any, mode:"email"|"phone"){
 const text=String(error?.message||"").toLowerCase();
 if(mode==="phone" && (text.includes("unsupported") || text.includes("provider") || text.includes("sms"))) return "Phone SMS provider চালু নেই বা সঠিকভাবে configure করা হয়নি। Supabase → Authentication → Providers → Phone-এ Phone Auth এবং Twilio, Vonage, MessageBird বা supported SMS provider সেট করুন।";
 if(mode==="phone" && text.includes("phone") && (text.includes("invalid") || text.includes("format"))) return "মোবাইল নম্বরটি সঠিক format-এ দিন: 01XXXXXXXXX বা +8801XXXXXXXXX।";
 if(text.includes("rate limit") || text.includes("too many") || text.includes("60 seconds")) return "অনেকবার code চাওয়া হয়েছে। অন্তত ৬০ সেকেন্ড অপেক্ষা করে আবার চেষ্টা করুন।";
 if(text.includes("invalid login credentials")) return "Email বা password ভুল হয়েছে। পুরোনো account হলে Login ব্যবহার করুন; নতুন হলে Register করুন।";
 if(text.includes("already registered") || text.includes("user already registered")) return "এই email দিয়ে account আগে থেকেই আছে। Login option ব্যবহার করুন।";
 if(text.includes("password") && (text.includes("6") || text.includes("length") || text.includes("short"))) return "Password কমপক্ষে ৬ অক্ষরের দিন।";
 if(mode==="email" && (text.includes("email") || text.includes("smtp") || text.includes("provider"))) return "Email provider configure করা হয়নি বা email ঠিক নয়। আবার চেষ্টা করুন।";
 return error?.message||"লগইন করা যায়নি। আবার চেষ্টা করুন।";
}

export default function Login(){
 const supabase=useMemo(()=>{try{return createClient()}catch{return null}},[]);
 const [mode,setMode]=useState<"email"|"phone">("email");
 const [emailAction,setEmailAction]=useState<"login"|"register">("login");
 const [email,setEmail]=useState(""); const [password,setPassword]=useState("");
 const [phone,setPhone]=useState(""); const [otp,setOtp]=useState("");
 const [otpSent,setOtpSent]=useState(false); const [msg,setMsg]=useState(""); const [busy,setBusy]=useState(false);
 function reset(nextMode:"email"|"phone"){setMode(nextMode);setOtp("");setOtpSent(false);setMsg("")}
 async function submit(e:React.FormEvent){e.preventDefault();setMsg("");if(!supabase){setMsg("Supabase URL/key .env.local ফাইলে সেট করুন।");return}setBusy(true);
  try{
   if(mode==="email"){
    if(emailAction==="login"){
     const {error}=await supabase.auth.signInWithPassword({email,password});
     if(error)throw error;
     window.location.href="/";
    }else{
     const {data,error}=await supabase.auth.signUp({email,password,options:{emailRedirectTo:window.location.origin+"/login"}});
     if(error)throw error;
     if(data.session) window.location.href="/";
     else setMsg("Register সফল হয়েছে। Email inbox থেকে confirmation link-এ click করে তারপর Login করুন।");
    }
   }else{
    const normalizedPhone=normalizePhone(phone);
    if(!/^\+8801\d{9}$/.test(normalizedPhone)){setMsg("মোবাইল নম্বরটি সঠিক format-এ দিন: 01XXXXXXXXX বা +8801XXXXXXXXX।");return}
    if(!otpSent){const {error}=await supabase.auth.signInWithOtp({phone:normalizedPhone});if(error)throw error;setPhone(normalizedPhone);setOtpSent(true);setMsg("আপনার phone-এ SMS verification code পাঠানো হয়েছে।")}
    else{const {error}=await supabase.auth.verifyOtp({phone:normalizedPhone,token:otp,type:"sms"});if(error)throw error;window.location.href="/"}
   }
  }catch(err:any){setMsg(friendlyAuthError(err,mode))}finally{setBusy(false)}
 }
 return <><header className="topbar"><div className="wrap toprow"><Link className="brand" href="/">Quicko<span>.com</span></Link><Link href="/">দোকানে ফিরে যান</Link></div></header><main className="wrap" style={{maxWidth:520,paddingTop:28}}><section className="panel"><h1>লগইন / অ্যাকাউন্ট তৈরি</h1><p className="muted">পুরোনো account হলে password দিয়ে সরাসরি Login করুন। নতুন হলে Register করুন।</p><div className="row"><button className={"btn "+(mode==="email"?"":"secondary")} onClick={()=>reset("email")}>Email + Password</button><button className={"btn "+(mode==="phone"?"":"secondary")} onClick={()=>reset("phone")}>Mobile SMS</button></div>{mode==="email"&&<div className="row" style={{marginTop:12}}><button className={"btn "+(emailAction==="login"?"":"secondary")} onClick={()=>{setEmailAction("login");setMsg("")}}>Login</button><button className={"btn "+(emailAction==="register"?"":"secondary")} onClick={()=>{setEmailAction("register");setMsg("")}}>Register</button></div>}<form onSubmit={submit}><div className="field"><label>{mode==="email"?"Email address":"মোবাইল নম্বর (দেশের কোডসহ)"}</label>{mode==="email"?<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/>:<input type="tel" required value={phone} onChange={e=>setPhone(e.target.value)} placeholder="01XXXXXXXXX বা +8801XXXXXXXXX"/>}</div>{mode==="email"&&<div className="field"><label>Password</label><input type="password" required minLength={6} value={password} onChange={e=>setPassword(e.target.value)} placeholder="কমপক্ষে ৬ অক্ষর" autoComplete={emailAction==="login"?"current-password":"new-password"}/></div>}{mode==="phone"&&otpSent&&<div className="field"><label>Verification code</label><input required value={otp} onChange={e=>setOtp(e.target.value.replace(/\D/g,"").slice(0,8))} inputMode="numeric" autoComplete="one-time-code" placeholder="Code লিখুন"/></div>}<div className="row">{mode==="phone"&&<button className="btn secondary" type="button" onClick={()=>{setOtp("");setOtpSent(false);setMsg("")}}>{otpSent?"আবার code পাঠান":"Reset"}</button>}<button className="btn" disabled={busy}>{busy?"অপেক্ষা করুন...":mode==="phone"?(otpSent?"Code verify করুন":"Verification code পাঠান"):(emailAction==="login"?"Login":"Register")}</button></div></form>{msg&&<div className="notice">{msg}</div>}<p className="muted" style={{marginTop:16,fontSize:11}}>Phone SMS login আলাদা OTP flow। Email Login-এ পুরোনো account-এর password সরাসরি যাচাই হবে। Register-এর পরে email confirmation চাইলে inbox-এর link-এ click করে আবার Login করুন।</p></section></main></>;
}

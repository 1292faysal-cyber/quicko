"use client";
import {useMemo,useState} from "react";
import Link from "next/link";
import {createClient} from "../../lib/supabase-browser";

export default function Login(){
 const supabase=useMemo(()=>{try{return createClient()}catch{return null}},[]);
 const [mode,setMode]=useState<"email"|"phone">("email");
 const [email,setEmail]=useState(""); const [phone,setPhone]=useState(""); const [otp,setOtp]=useState("");
 const [otpSent,setOtpSent]=useState(false); const [msg,setMsg]=useState(""); const [busy,setBusy]=useState(false);
 function reset(nextMode: "email"|"phone"){setMode(nextMode);setOtp("");setOtpSent(false);setMsg("")}
 async function submit(e:React.FormEvent){e.preventDefault();setMsg("");if(!supabase){setMsg("Supabase URL/key .env.local ফাইলে সেট করুন।");return}setBusy(true);
  try{
   if(mode==="email"){
    if(!otpSent){const {error}=await supabase.auth.signInWithOtp({email,options:{shouldCreateUser:true}});if(error)throw error;setOtpSent(true);setMsg("আপনার email-এ verification code পাঠানো হয়েছে। Inbox বা spam folder দেখুন।")}
    else{const {error}=await supabase.auth.verifyOtp({email,token:otp,type:"email"});if(error)throw error;window.location.href="/"}
   }else{
    if(!otpSent){const {error}=await supabase.auth.signInWithOtp({phone});if(error)throw error;setOtpSent(true);setMsg("আপনার phone-এ SMS verification code পাঠানো হয়েছে।")}
    else{const {error}=await supabase.auth.verifyOtp({phone,token:otp,type:"sms"});if(error)throw error;window.location.href="/"}
   }
  }catch(err:any){setMsg(err.message||"Verification code পাঠানো যায়নি")}finally{setBusy(false)}
 }
 return <><header className="topbar"><div className="wrap toprow"><Link className="brand" href="/">Quicko<span>.com</span></Link><Link href="/">দোকানে ফিরে যান</Link></div></header><main className="wrap" style={{maxWidth:520,paddingTop:28}}><section className="panel"><h1>লগইন / অ্যাকাউন্ট তৈরি</h1><p className="muted">Email অথবা mobile number দিয়ে verification code নিয়ে নিরাপদে প্রবেশ করুন।</p><div className="row"><button className={"btn "+(mode==="email"?"":"secondary")} onClick={()=>reset("email")}>Email code</button><button className={"btn "+(mode==="phone"?"":"secondary")} onClick={()=>reset("phone")}>Mobile SMS</button></div><form onSubmit={submit}><div className="field"><label>{mode==="email"?"Email address":"মোবাইল নম্বর (দেশের কোডসহ)"}</label>{mode==="email"?<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/>:<input type="tel" required value={phone} onChange={e=>setPhone(e.target.value)} placeholder="+8801XXXXXXXXX"/>}</div>{otpSent&&<div className="field"><label>Verification code</label><input required value={otp} onChange={e=>setOtp(e.target.value.replace(/\D/g,"").slice(0,8))} inputMode="numeric" autoComplete="one-time-code" placeholder="Code লিখুন"/></div>}<div className="row"><button className="btn secondary" type="button" onClick={()=>{setOtp("");setOtpSent(false);setMsg("")}}>{otpSent?"আবার code পাঠান":"Reset"}</button><button className="btn" disabled={busy}>{busy?"অপেক্ষা করুন...":otpSent?"Code verify করুন":"Verification code পাঠান"}</button></div></form>{msg&&<div className="notice">{msg}</div>}<p className="muted" style={{marginTop:16,fontSize:11}}>Phone SMS code পাঠাতে Supabase Auth → Phone provider এবং একটি SMS provider (Twilio বা supported local provider) চালু থাকতে হবে। Email code-এর জন্য email provider/template চালু থাকতে হবে।</p></section></main></>;
}

"use client";
import {useState} from "react";
import Link from "next/link";
import {createClient} from "../../lib/supabase-browser";

export default function Login(){
 const supabase=createClient();
 const [mode,setMode]=useState<"email"|"phone">("email");
 const [action,setAction]=useState<"login"|"register">("login");
 const [email,setEmail]=useState(""); const [password,setPassword]=useState("");
 const [phone,setPhone]=useState(""); const [code,setCode]=useState("");
 const [sent,setSent]=useState(false); const [message,setMessage]=useState(""); const [busy,setBusy]=useState(false);
 const fail=(e:any)=>setMessage(String(e?.message||"কাজটি করা যায়নি। আবার চেষ্টা করুন।"));
 async function submit(e:React.FormEvent){e.preventDefault();setMessage("");setBusy(true);
  try{
   if(mode==="email"){
    if(action==="login"){
     const {error}=await supabase.auth.signInWithPassword({email,password}); if(error)throw error; location.href="/";
    }else if(!sent){
     const {error}=await supabase.auth.signInWithOtp({email,options:{shouldCreateUser:true}}); if(error)throw error;
     setSent(true);setMessage("আপনার email-এ verification code পাঠানো হয়েছে।");
    }else{
     const {error}=await supabase.auth.verifyOtp({email,token:code,type:"email"}); if(error)throw error;
     const {error:passwordError}=await supabase.auth.updateUser({password}); if(passwordError)throw passwordError;
     location.href="/";
    }
   }else{
    const p=phone.trim().replace(/^0/,"+880");
    if(!sent){const {error}=await supabase.auth.signInWithOtp({phone:p});if(error)throw error;setSent(true);setMessage("SMS code পাঠানো হয়েছে।");}
    else{const {error}=await supabase.auth.verifyOtp({phone:p,token:code,type:"sms"});if(error)throw error;location.href="/";}
   }
  }catch(e){fail(e)}finally{setBusy(false)}
 }
 function switchMode(next:"email"|"phone"){setMode(next);setSent(false);setCode("");setMessage("");}
 return <><header className="topbar"><div className="wrap toprow"><Link className="brand" href="/">Quicko<span>.com</span></Link><Link href="/">দোকানে ফিরে যান</Link></div></header><main style={{minHeight:"calc(100vh - 70px)",background:"linear-gradient(135deg,#eef6ff 0%,#f8fbff 55%,#fff7ed 100%)",padding:"28px 16px 60px"}}><section className="panel" style={{maxWidth:520,margin:"0 auto",background:"#ffffff",border:"1px solid #dbe7f5",borderRadius:20,boxShadow:"0 18px 50px rgba(15,56,99,.12)",padding:24}}><h1>{mode==="email"?"Login / Register":"Mobile SMS Login"}</h1><p className="muted">পুরোনো account হলে password দিয়ে Login করুন। নতুন হলে Register করে email code দিন।</p><div className="row"><button className={'btn '+(mode==='email'?'':'secondary')} onClick={()=>switchMode('email')}>Email + Password</button><button className={'btn '+(mode==='phone'?'':'secondary')} onClick={()=>switchMode('phone')}>Mobile SMS</button></div>{mode==='email'&&<div className="row" style={{marginTop:12}}><button className={'btn '+(action==='login'?'':'secondary')} onClick={()=>{setAction('login');setSent(false);setMessage('')}}>Login</button><button className={'btn '+(action==='register'?'':'secondary')} onClick={()=>{setAction('register');setSent(false);setMessage('')}}>Register</button></div>}<form onSubmit={submit}><div className="field"><label>{mode==='email'?'Email address':'মোবাইল নম্বর'}</label><input required type={mode==='email'?'email':'tel'} value={mode==='email'?email:phone} onChange={e=>mode==='email'?setEmail(e.target.value):setPhone(e.target.value)} placeholder={mode==='email'?'you@example.com':'01XXXXXXXXX'}/></div>{mode==='email'&&<div className="field"><label>Password</label><input required minLength={6} type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="কমপক্ষে ৬ অক্ষর"/></div>}{sent&&<div className="field"><label>Email/SMS verification code</label><input required value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,"").slice(0,8))} inputMode="numeric" autoComplete="one-time-code" placeholder="৬ অঙ্কের code"/></div>}<div className="row"><button className="btn" disabled={busy}>{busy?'অপেক্ষা করুন...':mode==='phone'?(sent?'Verify SMS code':'Send SMS code'):action==='login'?'Login':sent?'Verify email code':'Register'}</button></div></form>{message&&<div className="notice">{message}</div>}<p className="muted" style={{marginTop:16,fontSize:11}}>Register করলে email-এ verification code আসবে; code verify হওয়ার পর password সেট হবে।</p></section></main></>;
}

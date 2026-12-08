"use client";

import {useMemo,useState} from "react";

import Link from "next/link";

import {createClient} from "../../lib/supabase-browser";



function normalizePhone(value:string){
 
 const raw=value.trim().replaceAll(" ","").replaceAll("-","").replaceAll("(","").replaceAll(")","");
 
 if(raw.length===11 && raw.startsWith("01")) return `+880${raw.slice(1)}`;
 
 if(raw.length===13 && raw.startsWith("8801")) return `+${raw}`;
 
 return raw;
 
}

function onlyDigits(value:string){return Array.from(value).filter(ch=>ch>="0"&&ch<="9").join("").slice(0,8)}

function friendlyAuthError(error:any, mode:"email"|"phone"){
 
 const text=String(error?.message||"").toLowerCase();
 
 if(mode==="phone" && (text.includes("unsupported") || text.includes("provider") || text.includes("sms"))) return "Phone SMS provider চালু নেই বা সঠিকভাবে configure করা হয়নি। Supabase → Authentication → Providers → Phone-এ Phone Auth এবং Twilio, Vonage, MessageBird বা supported SMS provider সেট করুন।";
 
 if(text.includes("invalid login credentials")) return "Email বা password ভুল হয়েছে। পুরোনো account হলে Login ব্যবহার করুন; নতুন হলে Register করুন।";
 
 if(text.includes("already registered") || text.includes("user already registered")) return "এই email দিয়ে account আগে থেকেই আছে। Login option ব্যবহার করুন।";
 
 if(text.includes("password") || text.includes("short")) return "Password কমপক্ষে ৬ অক্ষরের দিন।";
 
 if(text.includes("rate limit") || text.includes("too many")) return "অনেকবার code চাওয়া হয়েছে। একটু অপেক্ষা করে আবার চেষ্টা করুন।";
 
 return error?.message||"লগইন করা যায়নি। আবার চেষ্টা করুন।";
 
}



export default function Login(){
 
 const supabase=useMemo(()=>{try{return createClient()}catch{return null}},[]);
 
 const [mode,setMode]=useState<"email"|"phone">("email");
 
 const [emailAction,setEmailAction]=useState<"login"|"register">("login");
 
 const [email,setEmail]=useState(""); const [password,setPassword]=useState(""); const [phone,setPhone]=useState(""); const [otp,setOtp]=useState("");
 
 const [otpSent,setOtpSent]=useState(false); const [msg,setMsg]=useState(""); const [busy,setBusy]=useState(false);
 
 function reset(nextMode:"email"|"phone"){setMode(nextMode);setOtp("");setOtpSent(false);setMsg("")}
 
 async function submit(e:React.FormEvent){e.preventDefault();setMsg("");if(!supabase){setMsg("Supabase URL/key .env.local ফাইলে সেট করুন।");return}setBusy(true);
                                          
  try{
   
   if(mode==="email"){
    
    if(emailAction==="login"){
     
     const {error}=await supabase.auth.signInWithPassword({email,password}); if(error)throw error; window.location.href="/";
     
    }else{
     
     const {data,error}=await supabase.auth.signUp({email,password,options:{emailRedirectTo:window.location.origin+"/login"}}); if(error)throw error;
     
     if(data.session) window.location.href="/"; else setMsg("Register সফল হয়েছে। Email confirmation শেষ করে আবার Login করুন।");
     
    }
    
   }else{
    
    const normalizedPhone=normalizePhone(phone);
    
    if(normalizedPhone.length!==14 || !normalizedPhone.startsWith("+8801")){setMsg("মোবাইল নম্বরটি দিন: 01XXXXXXXXX বা +8801XXXXXXXXX।");return}
    
    if(!otpSent){const {error}=await supabase.auth.signInWithOtp({phone:normalizedPhone});if(error)throw error;setPhone(normalizedPhone);setOtpSent(true);setMsg("আপনার phone-এ SMS verification code পাঠানো হয়েছে।")}
    
    else{const {error}=await supabase.auth.verifyOtp({phone:normalizedPhone,token:otp,type:"sms"});if(error)throw error;window.location.href="/"}
    
   }
   
  }catch(err:any){setMsg(friendlyAuthError(err,mode))}finally{setBusy(false)}
                                          
                                         }
 
 return <><header className="topbar"><div className="wrap toprow"><Link className="brand" href="/">Quicko<span>.com</span>span</>





































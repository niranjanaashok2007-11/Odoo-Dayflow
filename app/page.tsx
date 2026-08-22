"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

type Role = "Employee" | "Admin";
type View = "Overview" | "Employees" | "Attendance" | "Leave" | "Payroll" | "Profile";

const staff = [
  ["AM", "Arjun Mehta", "Product Designer", "Design", "Active", "EMP-2041"],
  ["MI", "Maya Iyer", "Frontend Engineer", "Engineering", "Active", "EMP-2038"],
  ["RK", "Rohan Kapoor", "QA Engineer", "Engineering", "On leave", "EMP-2027"],
  ["PS", "Priya Shah", "HR Executive", "People", "Active", "EMP-2019"],
  ["KS", "Kabir Singh", "Marketing Lead", "Marketing", "Active", "EMP-2014"],
];
const week = [
  ["Mon, 17 Aug", "09:18", "18:04", "8h 46m", "Present"],
  ["Tue, 18 Aug", "09:08", "17:52", "8h 44m", "Present"],
  ["Wed, 19 Aug", "09:42", "14:02", "4h 20m", "Half-day"],
  ["Thu, 20 Aug", "—", "—", "—", "Leave"],
  ["Fri, 21 Aug", "09:12", "18:15", "9h 03m", "Present"],
];
const initialLeaves = [
  { initials:"MI", name:"Maya Iyer", type:"Paid leave", dates:"27–28 Aug", reason:"Family event", status:"Pending" },
  { initials:"RK", name:"Rohan Kapoor", type:"Sick leave", dates:"20–21 Aug", reason:"Medical recovery", status:"Approved" },
  { initials:"KS", name:"Kabir Singh", type:"Unpaid leave", dates:"1 Sep", reason:"Personal work", status:"Pending" },
];
const icons: Record<View,string> = {Overview:"⌂",Employees:"♙",Attendance:"◷",Leave:"□",Payroll:"₹",Profile:"○"};

export default function Home(){
  const [signedIn,setSignedIn]=useState(false);
  const [authReady,setAuthReady]=useState(false);
  const [userId,setUserId]=useState("");
  const [userName,setUserName]=useState("Arjun Mehta");
  const [userEmail,setUserEmail]=useState("");
  const [role,setRole]=useState<Role>("Admin");
  const [view,setView]=useState<View>("Overview");
  const [clocked,setClocked]=useState(false);
  const [toast,setToast]=useState("");
  const [leaves,setLeaves]=useState(initialLeaves);
  const [applying,setApplying]=useState(false);
  const [query,setQuery]=useState("");
  const nav:View[]=role==="Admin"?["Overview","Employees","Attendance","Leave","Payroll"]:["Overview","Attendance","Leave","Payroll","Profile"];
  const notify=(message:string)=>{setToast(message);setTimeout(()=>setToast(""),2400)};
  const switchRole=(next:Role)=>{setRole(next);setView("Overview")};
  const loadAccount=async(id:string,email?:string)=>{
    const {data,error}=await supabase.from("profiles").select("full_name,role").eq("id",id).single();
    if(!error&&data){setRole(data.role==="admin"?"Admin":"Employee");setUserName(data.full_name)}
    else if(email){setUserName(email.split("@")[0])}
    setUserEmail(email||"");
    setUserId(id);setSignedIn(true);setAuthReady(true);
  };
  useEffect(()=>{
    supabase.auth.getSession().then(({data})=>{const user=data.session?.user;if(user)loadAccount(user.id,user.email);else setAuthReady(true)});
    const {data}=supabase.auth.onAuthStateChange((_event,session)=>{if(session?.user)loadAccount(session.user.id,session.user.email);else{setSignedIn(false);setUserId("");setAuthReady(true)}});
    return()=>data.subscription.unsubscribe();
  },[]);
  useEffect(()=>{
    if(!signedIn||!userId)return;
    const load=async()=>{
      const {data,error}=await supabase.from("leave_requests").select("id,leave_type,start_date,end_date,reason,status,profiles!employee_id(full_name)").order("created_at",{ascending:false});
      if(!error)setLeaves((data||[]).map((x:any)=>{const name=x.profiles?.full_name||"You";return{id:x.id,initials:name.split(" ").map((p:string)=>p[0]).join("").slice(0,2).toUpperCase(),name,type:x.leave_type,dates:`${x.start_date} – ${x.end_date}`,reason:x.reason,status:x.status}}));
      const today=new Date().toISOString().slice(0,10);
      const {data:record}=await supabase.from("attendance").select("check_in,check_out").eq("employee_id",userId).eq("work_date",today).maybeSingle();
      setClocked(Boolean(record?.check_in&&!record?.check_out));
    };load();
  },[signedIn,userId]);
  const authenticate=async(next:Role,email:string,password:string,signup:boolean,fullName:string)=>{
    const result=signup
      ?await supabase.auth.signUp({email,password,options:{data:{full_name:fullName,requested_role:next.toLowerCase()}}})
      :await supabase.auth.signInWithPassword({email,password});
    if(result.error)throw result.error;
    if(signup&&!result.data.session)return "Check your email to confirm the account, then sign in.";
    if(result.data.user)await loadAccount(result.data.user.id,result.data.user.email);
    setView("Overview");return "";
  };
  const logout=async()=>{await supabase.auth.signOut();setSignedIn(false);setView("Overview")};
  if(!authReady)return <div className="auth-loader"><b>H</b><span>Preparing your workspace…</span></div>;
  if(!signedIn) return <Landing onLogin={authenticate}/>;
  return <main className="shell">
    <aside>
      <div className="brand"><b>H</b> Huma<span>.</span></div>
      <small className="nav-title">WORKSPACE</small>
      <nav>{nav.map(item=><button className={view===item?"active":""} onClick={()=>setView(item)} key={item}><i>{icons[item]}</i>{item}{item==="Leave"&&role==="Admin"&&<em>2</em>}</button>)}</nav>
      <div className="side-foot"><div className="user"><Avatar text={userName.split(" ").map(x=>x[0]).join("").slice(0,2).toUpperCase()}/><span><strong>{userName}</strong><small>{role==="Admin"?"HR Administrator":"Employee"}</small></span><button className="logout" title="Log out" aria-label="Log out" onClick={logout}>↪</button></div></div>
    </aside>
    <section className="workspace"><header><div className="mobile-logo">Huma.</div><div><button>⌕</button><button>♧<i/></button></div></header><div className="content">
      {view==="Overview"&&<Overview role={role} userName={userName} setView={setView} clocked={clocked} setClocked={setClocked} leaves={leaves} setLeaves={setLeaves} notify={notify}/>} 
      {view==="Employees"&&<Employees query={query} setQuery={setQuery} notify={notify}/>} 
      {view==="Attendance"&&<Attendance role={role} clocked={clocked} setClocked={setClocked} notify={notify} userId={userId}/>} 
      {view==="Leave"&&<Leave role={role} leaves={leaves} setLeaves={setLeaves} applying={applying} setApplying={setApplying} notify={notify} userId={userId}/>} 
      {view==="Payroll"&&<Payroll role={role} notify={notify}/>} 
      {view==="Profile"&&<Profile userName={userName} userEmail={userEmail} notify={notify}/>} 
    </div></section>{toast&&<div className="toast">✓ &nbsp;{toast}</div>}
  </main>
}

function Landing({onLogin}:{onLogin:(role:Role,email:string,password:string,signup:boolean,fullName:string)=>Promise<string>}){
  const [open,setOpen]=useState(false);
  const [signup,setSignup]=useState(false);
  const [role,setRole]=useState<Role>("Employee");
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [fullName,setFullName]=useState("");
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const submit=async(e:React.FormEvent)=>{e.preventDefault();setBusy(true);setError("");try{const message=await onLogin(role,email,password,signup,fullName);if(message)setError(message)}catch(err:any){setError(err?.message||"Unable to authenticate. Please try again.")}finally{setBusy(false)}};
  return <main className="landing">
    <header className="site-nav"><a className="site-brand" href="#top"><b>H</b> Huma<span>.</span></a><nav><a href="#why">Why Huma</a><a href="#features">Features</a><a href="#about">About us</a></nav><div><button className="text-button" onClick={()=>{setSignup(false);setOpen(true)}}>Sign in</button><button className="button" onClick={()=>{setSignup(true);setOpen(true)}}>Get started</button></div></header>
    <section className="hero" id="top"><div className="hero-copy"><span className="hero-tag">PEOPLE OPERATIONS, BEAUTIFULLY SIMPLE</span><h1>Where great teams<br/>do their best work.</h1><p>Huma brings your people, time, leave and payroll together in one calm, connected workspace—so HR can focus on what really matters.</p><div className="hero-actions"><button className="button large" onClick={()=>{setSignup(true);setOpen(true)}}>Start with Huma <b>→</b></button><button className="play" onClick={()=>document.getElementById("features")?.scrollIntoView({behavior:"smooth"})}><i>▶</i> Explore the platform</button></div><div className="trusted"><span>TRUSTED BY MODERN TEAMS</span><b>northstar</b><b>VERDE</b><b>form.</b><b>Arc & Co.</b></div></div><div className="hero-art"><div className="orbit one"/><div className="orbit two"/><div className="people-card"><div className="mini-head"><span>Team today</span><b>•••</b></div><strong>42 <small>/ 48 present</small></strong><div className="avatar-stack"><i>AM</i><i>MI</i><i>RK</i><i>PS</i><i>+38</i></div><div className="progress"><i/></div></div><div className="floating-card leave-float"><i>✓</i><span><b>Leave approved</b><small>Rohan · 20–21 Aug</small></span></div><div className="floating-card pay-float"><i>₹</i><span><b>Payroll ready</b><small>August · 48 employees</small></span></div></div></section>
    <section className="promise" id="why"><span>A better way to work</span><h2>One home for every<br/>moment that matters.</h2><p>From a new hire’s first day to payday, Huma keeps every employee informed and every HR workflow moving.</p></section>
    <section className="feature-grid" id="features"><article><i>◷</i><h3>Time that feels effortless</h3><p>Simple check-ins, clear attendance records and insights your team can trust.</p><b>Attendance →</b></article><article className="featured"><i>□</i><h3>Time off, minus the back-and-forth</h3><p>Apply, review and approve leave in a few thoughtful clicks.</p><b>Leave management →</b></article><article><i>₹</i><h3>Payday with peace of mind</h3><p>Clear salary details for employees and complete control for HR.</p><b>Payroll →</b></article></section>
    <section className="about" id="about"><div><span>BUILT FOR PEOPLE, NOT PAPERWORK</span><h2>Human resources should feel more human.</h2></div><p>We believe the best HR technology quietly gets out of the way. Huma gives growing companies a warm, reliable system that helps people feel supported and leaders stay informed.</p></section>
    <footer className="site-footer"><a className="site-brand" href="#top"><b>H</b> Huma<span>.</span></a><p>People thrive when work feels clear.</p><small>© 2026 Huma Technologies. All rights reserved.</small></footer>
    {open&&<div className="login-overlay" onMouseDown={(e)=>e.target===e.currentTarget&&setOpen(false)}><section className="login-card"><button className="close" onClick={()=>setOpen(false)}>×</button><a className="site-brand login-brand"><b>H</b> Huma<span>.</span></a><div className="login-heading"><span>{signup?"START YOUR JOURNEY":"WELCOME BACK"}</span><h2>{signup?"Create your account":"Sign in to Huma"}</h2><p>{signup?"Join a workplace where people come first.":"Your people workspace is ready for you."}</p></div><div className="login-tabs"><button className={role==="Employee"?"on":""} onClick={()=>setRole("Employee")}>Employee</button><button className={role==="Admin"?"on":""} onClick={()=>setRole("Admin")}>Admin / HR</button></div><form onSubmit={submit}>{signup&&<label>Full name<input required placeholder="Your full name" value={fullName} onChange={e=>setFullName(e.target.value)}/></label>}<label>Work email<input required type="email" placeholder="you@company.com" value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Password<span><input required minLength={8} type="password" placeholder="At least 8 characters" value={password} onChange={e=>setPassword(e.target.value)}/><button type="button">○</button></span></label>{!signup&&<div className="login-options"><label><input type="checkbox"/> Remember me</label><button type="button">Forgot password?</button></div>}{error&&<p className="auth-error">{error}</p>}<button className="button login-submit" disabled={busy} type="submit">{busy?"Please wait…":signup?"Create account":"Sign in securely"} <b>→</b></button></form><p className="switch-copy">{signup?"Already have an account?":"New to Huma?"} <button onClick={()=>{setSignup(!signup);setError("")}}>{signup?"Sign in":"Create an account"}</button></p><small className="demo-note">Secure authentication powered by Supabase</small></section></div>}
  </main>
}

function Title({title,sub,action,eyebrow}:{title:string,sub:string,action?:React.ReactNode,eyebrow?:string}){return <div className="title"><div>{eyebrow&&<small>{eyebrow}</small>}<h1>{title}</h1><p>{sub}</p></div>{action}</div>}
function Avatar({text}:{text:string}){return <i className="avatar">{text}</i>}
function Button({children,onClick,soft=false}:{children:React.ReactNode,onClick?:()=>void,soft?:boolean}){return <button className={soft?"button soft":"button"} onClick={onClick}>{children}</button>}
function CardTitle({children,link,onClick}:{children:React.ReactNode,link?:string,onClick?:()=>void}){return <div className="card-title"><h2>{children}</h2>{link&&<button onClick={onClick}>{link} →</button>}</div>}
function Metric({icon,label,value,note,tone}:{icon:string,label:string,value:string,note:string,tone:string}){return <div className="card metric"><i className={tone}>{icon}</i><div><small>{label}</small><strong>{value}</strong><p>{note}</p></div></div>}
function Pill({status}:{status:string}){return <span className={`pill ${status.toLowerCase().replace("-","")}`}>{status}</span>}

function Overview({role,userName,setView,clocked,setClocked,leaves,setLeaves,notify}:any){
 const decide=(name:string,status:string)=>{setLeaves((all:any[])=>all.map(x=>x.name===name?{...x,status}:x));notify(`Leave ${status.toLowerCase()}`)};
 const toggle=()=>{setClocked(!clocked);notify(clocked?"Checked out successfully":"Checked in successfully")};
 const admin=role==="Admin";
 return <><Title eyebrow="SATURDAY, 22 AUGUST" title={`Good morning, ${userName.split(" ")[0]}`} sub={admin?"Here’s what’s happening with your team today.":"Have a focused and productive day."} action={admin?<Button onClick={()=>setView("Employees")}>＋ Add employee</Button>:<Button soft={clocked} onClick={toggle}>{clocked?"Check out":"●  Check in now"}</Button>}/>
 <div className="metrics"><Metric icon="♙" tone="purple" label={admin?"Total employees":"Hours this week"} value={admin?"48":"0h 00m"} note={admin?"↑ 4 this month":"No time recorded yet"}/><Metric icon="✓" tone="green" label={admin?"Present today":"Attendance"} value={admin?"42":"—"} note={admin?"87.5% attendance":"No attendance yet"}/><Metric icon="◷" tone="orange" label={admin?"On leave":"Leave balance"} value={admin?"4":"0 days"} note={admin?"2 requests pending":"Not assigned yet"}/><Metric icon="₹" tone="blue" label={admin?"Monthly payroll":"Net salary"} value={admin?"₹24.8L":"—"} note={admin?"Ready for review":"Not configured yet"}/></div>
 <div className="columns"><article className="card panel"><CardTitle link={admin?"View all":"Full attendance"} onClick={()=>setView("Attendance")}>{admin?"Today’s attendance":"This week"}</CardTitle>{admin?<div className="chart"><div className="donut"><span><strong>87.5%</strong><small>Present</small></span></div><div className="legend"><p><i className="p"/>Present <b>42</b></p><p><i className="o"/>On leave <b>4</b></p><p><i/>Absent <b>2</b></p></div></div>:<div className="empty-panel"><b>No attendance recorded</b><span>Check in to create your first attendance entry.</span></div>}<div className="insight"><b>↗</b><span><strong>{admin?"Attendance is up 3.2%":clocked?"You are checked in":"Not checked in today"}</strong><small>{admin?"Compared with last week":clocked?"Time tracking is active":"Check in to start tracking"}</small></span></div></article>
 <article className="card panel"><CardTitle link={admin?"View all":"Apply for leave"} onClick={()=>setView("Leave")}>{admin?"Pending leave requests":"Leave balance"}</CardTitle>{admin?leaves.filter((x:any)=>x.status==="Pending").map((x:any)=><div className="request" key={x.name}><Avatar text={x.initials}/><span><strong>{x.name}</strong><small>{x.type} · {x.dates}</small></span><button className="no" onClick={()=>decide(x.name,"Rejected")}>×</button><button className="yes" onClick={()=>decide(x.name,"Approved")}>✓</button></div>):<div className="balances"><Balance value="0" label="Paid" color="#6756c8"/><Balance value="0" label="Sick" color="#4b9d83"/><Balance value="0" label="Unpaid" color="#df955f"/></div>}</article></div>
 <article className="card activity"><CardTitle>{admin?"Recent activity":"Recent updates"}</CardTitle>{admin?<div><Update icon="₹" text="August payroll was updated" time="18 minutes ago"/><Update icon="✓" text="Priya approved Rohan’s leave" time="1 hour ago"/><Update icon="♙" text="New employee Maya was added" time="Yesterday, 4:30 PM"/></div>:<div className="empty-state"><b>Nothing here yet</b><span>Your attendance, leave and payroll updates will appear here.</span></div>}</article></>}
function Balance({value,label,color}:any){return <div><span style={{borderColor:color}}><strong>{value}</strong><small>days</small></span><p>{label}</p></div>}
function Update({icon,text,time}:any){return <div className="update"><i>{icon}</i><span><strong>{text}</strong><small>{time}</small></span></div>}

function Employees({query,setQuery,notify}:any){const rows=staff.filter(x=>x.join(" ").toLowerCase().includes(query.toLowerCase()));return <><Title title="Employees" sub="Manage your team and their employment records." action={<Button onClick={()=>notify("New employee form opened")}>＋ Add employee</Button>}/><article className="card table-card"><div className="tools"><label>⌕ <input placeholder="Search employees…" value={query} onChange={e=>setQuery(e.target.value)}/></label><Button soft>☷ Filter</Button></div><div className="table"><div className="row employee-row head"><span>Employee</span><span>Department</span><span>Status</span><span>Employee ID</span><span/></div>{rows.map(x=><div className="row employee-row" key={x[5]}><span className="person"><Avatar text={x[0]}/><i><strong>{x[1]}</strong><small>{x[2]}</small></i></span><span>{x[3]}</span><span><Pill status={x[4]}/></span><span>{x[5]}</span><button onClick={()=>notify(`${x[1]} record opened`)}>•••</button></div>)}</div></article></>}

function Attendance({role,clocked,setClocked,notify,userId}:any){const toggle=async()=>{const today=new Date().toISOString().slice(0,10);if(clocked){const {error}=await supabase.from("attendance").update({check_out:new Date().toISOString()}).eq("employee_id",userId).eq("work_date",today);if(error){notify(error.message);return}}else{const {error}=await supabase.from("attendance").upsert({employee_id:userId,work_date:today,check_in:new Date().toISOString(),status:"Present"},{onConflict:"employee_id,work_date"});if(error){notify(error.message);return}}setClocked(!clocked);notify(clocked?"Checked out successfully":"Checked in successfully")};const rows=role==="Admin"?week:[];return <><Title title="Attendance" sub={role==="Admin"?"Track attendance and working hours across your team.":"Review your daily hours and attendance history."} action={role==="Employee"?<Button soft={clocked} onClick={toggle}>{clocked?"Check out":"●  Check in"}</Button>:<Button soft>↓ Export report</Button>}/><div className="metrics three"><Metric icon="✓" tone="green" label={role==="Admin"?"Present today":"Days present"} value={role==="Admin"?"42":"0"} note="This month"/><Metric icon="◷" tone="orange" label="On leave" value={role==="Admin"?"4":"0"} note="This month"/><Metric icon="×" tone="blue" label="Absent" value={role==="Admin"?"2":"0"} note="This month"/></div><article className="card table-card"><CardTitle>{role==="Admin"?"Team attendance · Today":"Attendance history"}</CardTitle>{rows.length?<div className="table"><div className="row attendance-row head"><span>Day</span><span>Check in</span><span>Check out</span><span>Hours</span><span>Status</span></div>{rows.map(x=><div className="row attendance-row" key={x[0]}>{x.slice(0,4).map((v,i)=><span key={v+i}>{v}</span>)}<span><Pill status={x[4]}/></span></div>)}</div>:<div className="empty-table"><b>No attendance history</b><span>Your records will appear after your first check-in.</span></div>}</article></>}

function Leave({role,leaves,setLeaves,applying,setApplying,notify,userId}:any){const decide=async(name:string,status:string)=>{const item=leaves.find((x:any)=>x.name===name);if(item?.id){const {error}=await supabase.from("leave_requests").update({status,reviewed_by:userId,reviewed_at:new Date().toISOString()}).eq("id",item.id);if(error){notify(error.message);return}}setLeaves((all:any[])=>all.map(x=>x.name===name?{...x,status}:x));notify(`Leave ${status.toLowerCase()}`)};const apply=async(e:React.FormEvent<HTMLFormElement>)=>{e.preventDefault();const form=new FormData(e.currentTarget);const payload={employee_id:userId,leave_type:form.get("leave_type"),start_date:form.get("start_date"),end_date:form.get("end_date"),reason:form.get("reason"),status:"Pending"};const {data,error}=await supabase.from("leave_requests").insert(payload).select().single();if(error){notify(error.message);return}setLeaves((all:any[])=>[{id:data.id,initials:"ME",name:"You",type:data.leave_type,dates:`${data.start_date} – ${data.end_date}`,reason:data.reason,status:data.status},...all]);setApplying(false);notify("Leave request submitted")};return <><Title title="Leave" sub={role==="Admin"?"Review and manage employee leave requests.":"Manage your time off and track requests."} action={role==="Employee"?<Button onClick={()=>setApplying(true)}>＋ Apply for leave</Button>:undefined}/>{applying&&<form className="card leave-form" onSubmit={apply}><div><label>Leave type<select name="leave_type"><option>Paid leave</option><option>Sick leave</option><option>Unpaid leave</option></select></label><label>From<input required name="start_date" type="date"/></label><label>To<input required name="end_date" type="date"/></label></div><label>Reason<textarea required name="reason" placeholder="Tell your manager why you need time off…"/></label><footer><Button soft onClick={()=>setApplying(false)}>Cancel</Button><button className="button" type="submit">Submit request</button></footer></form>}<article className="card table-card"><CardTitle>{role==="Admin"?"Leave requests":"My requests"}</CardTitle><div className="table"><div className="row leave-row head"><span>Employee</span><span>Leave details</span><span>Reason</span><span>Status</span><span/></div>{leaves.map((x:any)=><div className="row leave-row" key={x.id||x.name}><span className="person"><Avatar text={x.initials}/><strong>{role==="Admin"?x.name:"You"}</strong></span><span><strong>{x.type}</strong><small>{x.dates}</small></span><span>{x.reason}</span><span><Pill status={x.status}/></span><span>{role==="Admin"&&x.status==="Pending"&&<><button className="no" onClick={()=>decide(x.name,"Rejected")}>×</button><button className="yes" onClick={()=>decide(x.name,"Approved")}>✓</button></>}</span></div>)}</div></article></>}

function Payroll({role,notify}:any){const rows=role==="Admin"?staff.slice(0,4):[];return <><Title title="Payroll" sub={role==="Admin"?"Review salary structures and monthly payroll.":"View your compensation and payment history."} action={<Button soft onClick={()=>notify(role==="Admin"?"Payroll report downloaded":"No payroll report is available yet")}>↓ Download report</Button>}/><div className="pay-hero"><div><small>{role==="Admin"?"TOTAL PAYROLL · AUGUST 2026":"CURRENT PAYROLL"}</small><strong>{role==="Admin"?"₹24,80,500":"Not available"}</strong><p>{role==="Admin"?"48 employees · Processing on 28 Aug":"HR has not added salary details yet"}</p></div><b>₹</b></div><article className="card table-card"><CardTitle>{role==="Admin"?"Employee salaries":"Salary breakdown"}</CardTitle>{rows.length?<div className="table"><div className="row payroll-row head"><span>Employee</span><span>Base salary</span><span>Allowances</span><span>Deductions</span><span>Net pay</span></div>{rows.map((x:any,i:number)=><div className="row payroll-row" key={x[1]}><span className="person"><Avatar text={x[0]}/><i><strong>{x[1]}</strong><small>{x[2]}</small></i></span><span>₹{[72000,89000,68000,61000][i]}</span><span>₹{[15400,18600,12200,11900][i]}</span><span>₹{[7280,9160,6340,5940][i]}</span><strong>₹{[80120,98440,73860,66960][i]}</strong></div>)}</div>:<div className="empty-table"><b>No payroll records</b><span>Your salary information will appear after HR processes payroll.</span></div>}</article></>}

function Profile({userName,userEmail,notify}:any){const parts=userName.trim().split(/\s+/);return <><Title title="My profile" sub="Keep your personal and contact information up to date."/><div className="profile"><article className="card profile-summary"><Avatar text={parts.map((x:string)=>x[0]).join("").slice(0,2).toUpperCase()}/><h2>{userName}</h2><p>Employee</p><Pill status="Active"/><hr/><p><span>Employee ID</span><b>Assigned automatically</b></p><p><span>Department</span><b>General</b></p></article><form className="card profile-form" onSubmit={e=>{e.preventDefault();notify("Profile changes saved")}}><CardTitle>Personal information</CardTitle><div><label>First name<input defaultValue={parts[0]||""}/></label><label>Last name<input defaultValue={parts.slice(1).join(" ")}/></label><label>Email address<input readOnly type="email" defaultValue={userEmail}/></label><label>Phone number<input placeholder="Add phone number"/></label><label>Location<input placeholder="Add location"/></label><label>Emergency contact<input placeholder="Add emergency contact"/></label></div><footer><Button>Save changes</Button></footer></form></div></>}

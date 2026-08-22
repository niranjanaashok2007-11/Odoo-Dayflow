"use client";

import { useState } from "react";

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
  return <main className="shell">
    <aside>
      <div className="brand"><b>H</b> Huma<span>.</span></div>
      <small className="nav-title">WORKSPACE</small>
      <nav>{nav.map(item=><button className={view===item?"active":""} onClick={()=>setView(item)} key={item}><i>{icons[item]}</i>{item}{item==="Leave"&&role==="Admin"&&<em>2</em>}</button>)}</nav>
      <div className="side-foot"><div className="role-toggle"><button className={role==="Employee"?"on":""} onClick={()=>switchRole("Employee")}>Employee</button><button className={role==="Admin"?"on":""} onClick={()=>switchRole("Admin")}>Admin</button></div><div className="user"><Avatar text="AM"/><span><strong>Arjun Mehta</strong><small>{role==="Admin"?"HR Administrator":"Product Designer"}</small></span></div></div>
    </aside>
    <section className="workspace"><header><div className="mobile-logo">Huma.</div><div><button>⌕</button><button>♧<i/></button></div></header><div className="content">
      {view==="Overview"&&<Overview role={role} setView={setView} clocked={clocked} setClocked={setClocked} leaves={leaves} setLeaves={setLeaves} notify={notify}/>} 
      {view==="Employees"&&<Employees query={query} setQuery={setQuery} notify={notify}/>} 
      {view==="Attendance"&&<Attendance role={role} clocked={clocked} setClocked={setClocked} notify={notify}/>} 
      {view==="Leave"&&<Leave role={role} leaves={leaves} setLeaves={setLeaves} applying={applying} setApplying={setApplying} notify={notify}/>} 
      {view==="Payroll"&&<Payroll role={role} notify={notify}/>} 
      {view==="Profile"&&<Profile notify={notify}/>} 
    </div></section>{toast&&<div className="toast">✓ &nbsp;{toast}</div>}
  </main>
}

function Title({title,sub,action,eyebrow}:{title:string,sub:string,action?:React.ReactNode,eyebrow?:string}){return <div className="title"><div>{eyebrow&&<small>{eyebrow}</small>}<h1>{title}</h1><p>{sub}</p></div>{action}</div>}
function Avatar({text}:{text:string}){return <i className="avatar">{text}</i>}
function Button({children,onClick,soft=false}:{children:React.ReactNode,onClick?:()=>void,soft?:boolean}){return <button className={soft?"button soft":"button"} onClick={onClick}>{children}</button>}
function CardTitle({children,link,onClick}:{children:React.ReactNode,link?:string,onClick?:()=>void}){return <div className="card-title"><h2>{children}</h2>{link&&<button onClick={onClick}>{link} →</button>}</div>}
function Metric({icon,label,value,note,tone}:{icon:string,label:string,value:string,note:string,tone:string}){return <div className="card metric"><i className={tone}>{icon}</i><div><small>{label}</small><strong>{value}</strong><p>{note}</p></div></div>}
function Pill({status}:{status:string}){return <span className={`pill ${status.toLowerCase().replace("-","")}`}>{status}</span>}

function Overview({role,setView,clocked,setClocked,leaves,setLeaves,notify}:any){
 const decide=(name:string,status:string)=>{setLeaves((all:any[])=>all.map(x=>x.name===name?{...x,status}:x));notify(`Leave ${status.toLowerCase()}`)};
 const toggle=()=>{setClocked(!clocked);notify(clocked?"Checked out successfully":"Checked in successfully")};
 const admin=role==="Admin";
 return <><Title eyebrow="SATURDAY, 22 AUGUST" title="Good morning, Arjun" sub={admin?"Here’s what’s happening with your team today.":"Have a focused and productive day."} action={admin?<Button onClick={()=>setView("Employees")}>＋ Add employee</Button>:<Button soft={clocked} onClick={toggle}>{clocked?"Check out":"●  Check in now"}</Button>}/>
 <div className="metrics"><Metric icon="♙" tone="purple" label={admin?"Total employees":"Hours this week"} value={admin?"48":"38h 26m"} note={admin?"↑ 4 this month":"2h 34m remaining"}/><Metric icon="✓" tone="green" label={admin?"Present today":"Attendance"} value={admin?"42":"94%"} note={admin?"87.5% attendance":"This month"}/><Metric icon="◷" tone="orange" label={admin?"On leave":"Leave balance"} value={admin?"4":"14 days"} note={admin?"2 requests pending":"8 paid · 6 sick"}/><Metric icon="₹" tone="blue" label={admin?"Monthly payroll":"Net salary"} value={admin?"₹24.8L":"₹86,420"} note={admin?"Ready for review":"August 2026"}/></div>
 <div className="columns"><article className="card panel"><CardTitle link={admin?"View all":"Full attendance"} onClick={()=>setView("Attendance")}>{admin?"Today’s attendance":"This week"}</CardTitle>{admin?<div className="chart"><div className="donut"><span><strong>87.5%</strong><small>Present</small></span></div><div className="legend"><p><i className="p"/>Present <b>42</b></p><p><i className="o"/>On leave <b>4</b></p><p><i/>Absent <b>2</b></p></div></div>:<div className="days">{["M","T","W","T","F"].map((d,i)=><div className={i===4?"today":""} key={i}><small>{d}</small><strong>{17+i}</strong><i className={i===2?"half":i===3?"leave":""}/></div>)}</div>}<div className="insight"><b>↗</b><span><strong>{admin?"Attendance is up 3.2%":clocked?"Checked in at 9:14 AM":"Not checked in today"}</strong><small>{admin?"Compared with last week":clocked?"Currently working":"Check in to start tracking"}</small></span></div></article>
 <article className="card panel"><CardTitle link={admin?"View all":"Apply for leave"} onClick={()=>setView("Leave")}>{admin?"Pending leave requests":"Leave balance"}</CardTitle>{admin?leaves.filter((x:any)=>x.status==="Pending").map((x:any)=><div className="request" key={x.name}><Avatar text={x.initials}/><span><strong>{x.name}</strong><small>{x.type} · {x.dates}</small></span><button className="no" onClick={()=>decide(x.name,"Rejected")}>×</button><button className="yes" onClick={()=>decide(x.name,"Approved")}>✓</button></div>):<div className="balances"><Balance value="8" label="Paid" color="#6756c8"/><Balance value="6" label="Sick" color="#4b9d83"/><Balance value="—" label="Unpaid" color="#df955f"/></div>}</article></div>
 <article className="card activity"><CardTitle>{admin?"Recent activity":"Recent updates"}</CardTitle><div><Update icon="₹" text={admin?"August payroll was updated":"August payroll is now available"} time="18 minutes ago"/><Update icon="✓" text={admin?"Priya approved Rohan’s leave":"Your sick leave was approved"} time="1 hour ago"/><Update icon="♙" text={admin?"New employee Maya was added":"Your profile was updated"} time="Yesterday, 4:30 PM"/></div></article></>}
function Balance({value,label,color}:any){return <div><span style={{borderColor:color}}><strong>{value}</strong><small>days</small></span><p>{label}</p></div>}
function Update({icon,text,time}:any){return <div className="update"><i>{icon}</i><span><strong>{text}</strong><small>{time}</small></span></div>}

function Employees({query,setQuery,notify}:any){const rows=staff.filter(x=>x.join(" ").toLowerCase().includes(query.toLowerCase()));return <><Title title="Employees" sub="Manage your team and their employment records." action={<Button onClick={()=>notify("New employee form opened")}>＋ Add employee</Button>}/><article className="card table-card"><div className="tools"><label>⌕ <input placeholder="Search employees…" value={query} onChange={e=>setQuery(e.target.value)}/></label><Button soft>☷ Filter</Button></div><div className="table"><div className="row employee-row head"><span>Employee</span><span>Department</span><span>Status</span><span>Employee ID</span><span/></div>{rows.map(x=><div className="row employee-row" key={x[5]}><span className="person"><Avatar text={x[0]}/><i><strong>{x[1]}</strong><small>{x[2]}</small></i></span><span>{x[3]}</span><span><Pill status={x[4]}/></span><span>{x[5]}</span><button onClick={()=>notify(`${x[1]} record opened`)}>•••</button></div>)}</div></article></>}

function Attendance({role,clocked,setClocked,notify}:any){const toggle=()=>{setClocked(!clocked);notify(clocked?"Checked out successfully":"Checked in successfully")};return <><Title title="Attendance" sub={role==="Admin"?"Track attendance and working hours across your team.":"Review your daily hours and attendance history."} action={role==="Employee"?<Button soft={clocked} onClick={toggle}>{clocked?"Check out":"●  Check in"}</Button>:<Button soft>↓ Export report</Button>}/><div className="metrics three"><Metric icon="✓" tone="green" label={role==="Admin"?"Present today":"Days present"} value={role==="Admin"?"42":"18"} note="August 2026"/><Metric icon="◷" tone="orange" label="On leave" value={role==="Admin"?"4":"1"} note="This month"/><Metric icon="×" tone="blue" label="Absent" value={role==="Admin"?"2":"0"} note="This month"/></div><article className="card table-card"><CardTitle>{role==="Admin"?"Team attendance · Today":"Attendance history"}</CardTitle><div className="table"><div className="row attendance-row head"><span>Day</span><span>Check in</span><span>Check out</span><span>Hours</span><span>Status</span></div>{week.map(x=><div className="row attendance-row" key={x[0]}>{x.slice(0,4).map((v,i)=><span key={v+i}>{v}</span>)}<span><Pill status={x[4]}/></span></div>)}</div></article></>}

function Leave({role,leaves,setLeaves,applying,setApplying,notify}:any){const decide=(name:string,status:string)=>{setLeaves((all:any[])=>all.map(x=>x.name===name?{...x,status}:x));notify(`Leave ${status.toLowerCase()}`)};return <><Title title="Leave" sub={role==="Admin"?"Review and manage employee leave requests.":"Manage your time off and track requests."} action={role==="Employee"?<Button onClick={()=>setApplying(true)}>＋ Apply for leave</Button>:undefined}/>{applying&&<article className="card leave-form"><div><label>Leave type<select><option>Paid leave</option><option>Sick leave</option><option>Unpaid leave</option></select></label><label>From<input type="date"/></label><label>To<input type="date"/></label></div><label>Reason<textarea placeholder="Tell your manager why you need time off…"/></label><footer><Button soft onClick={()=>setApplying(false)}>Cancel</Button><Button onClick={()=>{setApplying(false);notify("Leave request submitted")}}>Submit request</Button></footer></article>}<article className="card table-card"><CardTitle>{role==="Admin"?"Leave requests":"My requests"}</CardTitle><div className="table"><div className="row leave-row head"><span>Employee</span><span>Leave details</span><span>Reason</span><span>Status</span><span/></div>{leaves.map(x=><div className="row leave-row" key={x.name}><span className="person"><Avatar text={x.initials}/><strong>{role==="Admin"?x.name:"You"}</strong></span><span><strong>{x.type}</strong><small>{x.dates}</small></span><span>{x.reason}</span><span><Pill status={x.status}/></span><span>{role==="Admin"&&x.status==="Pending"&&<><button className="no" onClick={()=>decide(x.name,"Rejected")}>×</button><button className="yes" onClick={()=>decide(x.name,"Approved")}>✓</button></>}</span></div>)}</div></article></>}

function Payroll({role,notify}:any){const rows=role==="Admin"?staff.slice(0,4):[["₹","Monthly earnings","Current cycle","","",""]];return <><Title title="Payroll" sub={role==="Admin"?"Review salary structures and monthly payroll.":"View your compensation and payment history."} action={<Button soft onClick={()=>notify("Payroll report downloaded")}>↓ Download report</Button>}/><div className="pay-hero"><div><small>{role==="Admin"?"TOTAL PAYROLL · AUGUST 2026":"NET PAY · AUGUST 2026"}</small><strong>{role==="Admin"?"₹24,80,500":"₹86,420"}</strong><p>{role==="Admin"?"48 employees · Processing on 28 Aug":"Expected on 28 August 2026"}</p></div><b>₹</b></div><article className="card table-card"><CardTitle>{role==="Admin"?"Employee salaries":"Salary breakdown"}</CardTitle><div className="table"><div className="row payroll-row head"><span>{role==="Admin"?"Employee":"Component"}</span><span>Base salary</span><span>Allowances</span><span>Deductions</span><span>Net pay</span></div>{rows.map((x:any,i:number)=><div className="row payroll-row" key={x[1]}><span className="person"><Avatar text={x[0]}/><i><strong>{x[1]}</strong><small>{x[2]}</small></i></span><span>₹{[72000,89000,68000,61000][i]||"78,000"}</span><span>₹{[15400,18600,12200,11900][i]||"14,800"}</span><span>₹{[7280,9160,6340,5940][i]||"6,380"}</span><strong>₹{[80120,98440,73860,66960][i]||"86,420"}</strong></div>)}</div></article></>}

function Profile({notify}:any){return <><Title title="My profile" sub="Keep your personal and contact information up to date."/><div className="profile"><article className="card profile-summary"><Avatar text="AM"/><h2>Arjun Mehta</h2><p>Product Designer</p><Pill status="Active"/><hr/><p><span>Employee ID</span><b>EMP-2041</b></p><p><span>Joined</span><b>14 Mar 2024</b></p><p><span>Department</span><b>Design</b></p></article><form className="card profile-form" onSubmit={e=>{e.preventDefault();notify("Profile changes saved")}}><CardTitle>Personal information</CardTitle><div><label>First name<input defaultValue="Arjun"/></label><label>Last name<input defaultValue="Mehta"/></label><label>Email address<input type="email" defaultValue="arjun.mehta@huma.co"/></label><label>Phone number<input defaultValue="+91 98765 43210"/></label><label>Location<input defaultValue="Bengaluru, India"/></label><label>Emergency contact<input defaultValue="Neha Mehta · +91 98220 10101"/></label></div><footer><Button>Save changes</Button></footer></form></div></>}

import { ArrowDownRight, ArrowRight, ArrowUpRight, CalendarDays, Download, Leaf, Map, Plus, ScanLine, ShieldAlert, Sprout, Users, Wheat } from "lucide-react";
import { Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis, BarChart, Bar } from "recharts";
import { Link } from "react-router-dom";
import PageHeader from "../components/PageHeader";
import StatCard from "../components/StatCard";
import { fields, inspections, production } from "../data";

export default function Dashboard() {
 const totalAcres=fields.reduce((s,f)=>s+f.acres,0);
 const atRisk=fields.filter(f=>f.risk==="High").length;
 return <div className="page-stack">
  <PageHeader eyebrow="TUESDAY, NOVEMBER 25, 2026" title="Good afternoon, Admin 👋" description="Here's what's happening across your monitored agricultural fields today."
   action={<><button className="btn btn-secondary"><CalendarDays size={16}/> Last 6 months</button><button className="btn btn-primary"><Download size={16}/> Export overview</button></>}/>
  <div className="notice"><div className="notice-icon"><Leaf size={19}/></div><div><b>Welcome to your CropVision AI workspace</b><p>Dashboard figures currently use clearly labelled demonstration data. Connect the backend and trained model to use live field records and genuine predictions.</p></div><span className="demo-pill">DEMO DATA</span></div>
  <div className="stats-grid">
   <StatCard label="Registered farmers" value="1,284" change="+8.2%" note="vs. last month" icon={<Users size={19}/>} />
   <StatCard label="Fields monitored" value="2,416" change="+12.5%" note="vs. last month" icon={<Map size={19}/>} tone="blue"/>
   <StatCard label="Total acreage" value={`${totalAcres.toFixed(1)} ac`} change="+4.8%" note="in sample records" icon={<Sprout size={19}/>} tone="purple"/>
   <StatCard label="Crop inspections" value="3,892" change="+18.3%" note="vs. last month" icon={<ScanLine size={19}/>} tone="orange"/>
   <StatCard label="Expected production" value="48.6K q" change="+6.4%" note="illustrative estimate" icon={<Wheat size={19}/>} />
   <StatCard label="Average yield / acre" value="22.4 q" change="+2.1%" note="illustrative estimate" icon={<ArrowUpRight size={19}/>} tone="blue"/>
   <StatCard label="Healthy crop area" value="82.6%" change="+3.7%" note="sample health labels" icon={<Leaf size={19}/>} />
   <StatCard label="Fields at high risk" value={String(atRisk)} change="Needs review" note="from sample fields" icon={<ShieldAlert size={19}/>} tone="red"/>
  </div>
  <div className="chart-grid">
   <section className="panel chart-panel"><div className="panel-heading"><div><h3>Production trends</h3><p>Monthly estimated production by crop · quintals</p></div><button className="select-like">This season <Chevron/></button></div><div className="chart-area"><ResponsiveContainer width="100%" height="100%"><AreaChart data={production}><defs><linearGradient id="rice" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#16834b" stopOpacity={.22}/><stop offset="95%" stopColor="#16834b" stopOpacity={0}/></linearGradient><linearGradient id="maize" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#d6a33b" stopOpacity={.18}/><stop offset="95%" stopColor="#d6a33b" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf1ed"/><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill:"#84918a",fontSize:12}}/><YAxis axisLine={false} tickLine={false} tick={{fill:"#84918a",fontSize:12}}/><Tooltip/><Legend/><Area type="monotone" dataKey="rice" name="Rice" stroke="#16834b" fill="url(#rice)" strokeWidth={2.5}/><Area type="monotone" dataKey="maize" name="Maize" stroke="#d6a33b" fill="url(#maize)" strokeWidth={2}/><Area type="monotone" dataKey="wheat" name="Wheat" stroke="#6b83c4" fill="transparent" strokeWidth={2}/></AreaChart></ResponsiveContainer></div></section>
   <section className="panel chart-panel"><div className="panel-heading"><div><h3>Field health distribution</h3><p>Classification across sample fields</p></div><span className="subtle-tag">5 fields</span></div><div className="health-summary"><div className="health-ring"><div><strong>82%</strong><small>Healthy</small></div></div><div className="health-legend"><div><i className="dot dot-green"/><span>Healthy</span><b>3</b></div><div><i className="dot dot-yellow"/><span>Moderate stress</span><b>1</b></div><div><i className="dot dot-red"/><span>Severe stress</span><b>1</b></div></div></div><div className="health-foot"><span>Based on sample inspection records</span><Link to="/analytics">View analytics <ArrowRight size={14}/></Link></div></section>
  </div>
  <div className="bottom-grid">
   <section className="panel table-panel"><div className="panel-heading"><div><h3>Recent inspections</h3><p>Latest field assessments</p></div><Link to="/inspections" className="text-link">View all <ArrowRight size={14}/></Link></div><div className="table-wrap"><table><thead><tr><th>FIELD / FARMER</th><th>CROP</th><th>HEALTH</th><th>YIELD / AC</th><th>STATUS</th></tr></thead><tbody>{inspections.slice(0,4).map(i=><tr key={i.id}><td><b>{i.field}</b><small>{i.farmer}</small></td><td>{i.crop}</td><td><div className="health-cell"><span>{i.health}%</span><div className="mini-progress"><i style={{width:`${i.health}%`}}/></div></div></td><td>{i.yield} q</td><td><span className={`status ${i.health<50?"danger":i.health<75?"warning":"success"}`}>{i.status}</span></td></tr>)}</tbody></table></div></section>
   <section className="panel alerts-panel"><div className="panel-heading"><div><h3>Priority alerts</h3><p>Fields that may need attention</p></div><Link to="/alerts" className="text-link">See all <ArrowRight size={14}/></Link></div>{fields.filter(f=>f.risk!=="Low").map(f=><div className="alert-row" key={f.id}><div className={`alert-mark ${f.risk==="High"?"red-mark":"yellow-mark"}`}><ShieldAlert size={17}/></div><div className="alert-copy"><b>{f.name}</b><small>{f.farmer} · {f.crop} · Health {f.health}%</small></div><span className={`risk-label ${f.risk==="High"?"risk-high":"risk-medium"}`}>{f.risk}</span></div>)}</section>
  </div>
  <div className="quick-actions"><div><b>Quick actions</b><span>Common tasks to keep your operations moving</span></div><Link to="/analysis" className="quick-action"><span className="quick-icon"><ScanLine/></span><span><b>Analyze a crop</b><small>Start AI inspection</small></span><ArrowRight size={16}/></Link><Link to="/farmers" className="quick-action"><span className="quick-icon blue-quick"><Plus/></span><span><b>Manage farmers</b><small>Register a farmer</small></span><ArrowRight size={16}/></Link><Link to="/fields" className="quick-action"><span className="quick-icon amber-quick"><Sprout/></span><span><b>Add a field</b><small>Expand monitoring</small></span><ArrowRight size={16}/></Link></div>
 </div>;
}
function Chevron(){return <span style={{fontSize:11}}>⌄</span>}
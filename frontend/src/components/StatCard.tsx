import type { ReactNode } from "react";
export default function StatCard({label,value,change,icon,tone="green",note}:{label:string;value:string;change:string;icon:ReactNode;tone?:string;note:string}) {
  return <div className="stat-card"><div className="stat-top"><span>{label}</span><div className={`stat-icon ${tone}`}>{icon}</div></div><div className="stat-value">{value}</div><div className="stat-bottom"><span className="positive">{change}</span><span>{note}</span></div></div>;
}
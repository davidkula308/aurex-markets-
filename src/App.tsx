import { useState } from "react";
import {
  Activity, ArrowDownLeft, ArrowUpRight, Bell, ChevronDown, CircleDollarSign,
  CreditCard, LayoutDashboard, LifeBuoy, LogOut, Menu, MoreHorizontal,
  Search, Settings, ShieldCheck, Users, Wallet, X, CandlestickChart,
  Clock3, CheckCircle2, AlertCircle, ArrowRight, Plus, Eye, EyeOff
} from "lucide-react";

type Tab = "Overview" | "Accounts" | "Deposits" | "Withdrawals" | "MT5 Bridge" | "Clients" | "Settings";
const nav: { label: Tab; icon: typeof LayoutDashboard }[] = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Accounts", icon: Wallet },
  { label: "Deposits", icon: ArrowDownLeft },
  { label: "Withdrawals", icon: ArrowUpRight },
  { label: "MT5 Bridge", icon: CandlestickChart },
  { label: "Clients", icon: Users },
  { label: "Settings", icon: Settings },
];
const transactions = [
  { id: "AX-24081", client: "Samuel Kariuki", type: "Deposit", method: "USDT · TRC20", amount: "+$1,250.00", status: "Completed", time: "Today, 09:42" },
  { id: "AX-24080", client: "Grace Wanjiku", type: "Withdrawal", method: "USDT · ERC20", amount: "-$420.00", status: "Pending", time: "Today, 09:18" },
  { id: "AX-24079", client: "Brian Otieno", type: "Deposit", method: "Bitcoin", amount: "+$800.00", status: "Review", time: "Today, 08:56" },
  { id: "AX-24078", client: "Mary Njeri", type: "Withdrawal", method: "USDT · TRC20", amount: "-$215.00", status: "Completed", time: "Yesterday" },
];
function App() {
  const [active, setActive] = useState<Tab>("Overview");
  const [menuOpen, setMenuOpen] = useState(false);
  const [showBalances, setShowBalances] = useState(true);
  const [query, setQuery] = useState("");
  const filtered = transactions.filter(t => [t.id,t.client,t.type,t.status].join(" ").toLowerCase().includes(query.toLowerCase()));
  return <div className="app-shell">
    <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
      <div className="brand"><div className="brand-mark">A</div><div><strong>AUREX</strong><span>MARKETS</span></div><button className="mobile-close" onClick={() => setMenuOpen(false)}><X size={18}/></button></div>
      <div className="workspace-label">BROKER WORKSPACE</div>
      <nav>{nav.map(({label,icon:Icon}) => <button key={label} className={`nav-item ${active===label?"active":""}`} onClick={() => {setActive(label);setMenuOpen(false);}}><Icon size={18}/><span>{label}</span>{label==="Withdrawals"&&<i className="nav-count">3</i>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="support-card"><div className="support-icon"><LifeBuoy size={17}/></div><strong>Need a hand?</strong><p>Visit the operations help centre.</p><button onClick={() => setActive("Settings")}>Get support <ArrowRight size={14}/></button></div><div className="profile"><div className="avatar">DM</div><div className="profile-copy"><strong>Broker Admin</strong><span>Administrator</span></div><button aria-label="Profile menu"><MoreHorizontal size={18}/></button></div></div>
    </aside>
    {menuOpen&&<button className="scrim" aria-label="Close menu" onClick={()=>setMenuOpen(false)}/>}
    <main className="main-area">
      <header className="topbar"><div className="topbar-left"><button className="mobile-menu" onClick={()=>setMenuOpen(true)}><Menu size={20}/></button><div className="breadcrumb">Workspace <span>/</span> <b>{active}</b></div></div><div className="topbar-actions"><div className="environment"><span/> Demo environment</div><button className="icon-button" aria-label="Search"><Search size={18}/></button><button className="icon-button notification" aria-label="Notifications"><Bell size={18}/><i/></button><div className="top-avatar">DM</div></div></header>
      <div className="content">
        <div className="page-heading"><div><div className="eyebrow">FRIDAY, 04 DECEMBER 2026</div><h1>{active}</h1><p>{active==="Overview"?"Your broker operations at a glance.":`Manage your broker ${active.toLowerCase()} and operations.`}</p></div><div className="heading-actions"><button className="btn btn-quiet" onClick={()=>setShowBalances(!showBalances)}>{showBalances?<Eye size={16}/>:<EyeOff size={16}/>} {showBalances?"Hide values":"Show values"}</button><button className="btn btn-primary" onClick={()=>setActive("Accounts")}><Plus size={16}/> New account</button></div></div>
        <div className="notice"><div className="notice-icon"><ShieldCheck size={17}/></div><div><strong>Demo workspace is active</strong><span>Figures and transactions shown here are sample data. No real funds are moved or held.</span></div><span className="notice-tag">SANDBOX</span></div>
        <section className="metric-grid">
          <Metric icon={Users} label="Total clients" value="1,284" change="+8.2%" note="vs. last month" />
          <Metric icon={Wallet} label="Trading accounts" value="1,692" change="+5.4%" note="vs. last month" />
          <Metric icon={CircleDollarSign} label="Client equity" value={showBalances?"$2,846,920.50":"••••••••"} change="+12.6%" note="sample portfolio value" />
          <Metric icon={Activity} label="MT5 connections" value="98.7%" change="Healthy" note="demo bridge status" good />
        </section>
        <section className="dashboard-grid">
          <div className="panel balance-panel"><div className="panel-head"><div><h2>Funds overview</h2><p>Sample ledger totals · USD</p></div><button className="select-button">This month <ChevronDown size={14}/></button></div><div className="funds-total">{showBalances?"$384,290.00":"••••••••"}<span>Net client deposits</span></div><div className="funds-bars"><div className="bar-row"><div><span>Deposits</span><b>{showBalances?"$482,650":"••••"}</b></div><div className="bar-track"><i className="bar-deposit"/></div></div><div className="bar-row"><div><span>Withdrawals</span><b>{showBalances?"$98,360":"••••"}</b></div><div className="bar-track"><i className="bar-withdraw"/></div></div></div><div className="funds-foot"><span><i className="dot green"/> Deposits received</span><span><i className="dot amber"/> Withdrawals paid</span></div></div>
          <div className="panel mt5-panel"><div className="panel-head"><div><h2>MT5 bridge health</h2><p>Connectivity overview</p></div><span className="status-pill status-good"><span/> Operational</span></div><div className="bridge-score"><div className="score-ring"><strong>98.7<small>%</small></strong></div><div><strong>Bridge availability</strong><p>Demo status · not connected to a live trading server</p></div></div><div className="bridge-stats"><div><span>Connected accounts</span><b>1,670</b></div><div><span>Sync queue</span><b>4 events</b></div><div><span>Last heartbeat</span><b>12 sec ago</b></div></div><button className="text-link" onClick={()=>setActive("MT5 Bridge")}>View bridge details <ArrowRight size={15}/></button></div>
        </section>
        <section className="panel transactions-panel"><div className="panel-head transaction-heading"><div><h2>Recent transactions</h2><p>Latest sample deposits and withdrawals</p></div><div className="table-actions"><div className="search-box"><Search size={15}/><input placeholder="Search transactions" value={query} onChange={e=>setQuery(e.target.value)}/></div><button className="btn btn-quiet" onClick={()=>setActive("Deposits")}>View all <ArrowRight size={14}/></button></div></div><div className="table-wrap"><table><thead><tr><th>REFERENCE</th><th>CLIENT</th><th>TYPE</th><th>METHOD</th><th>AMOUNT</th><th>STATUS</th><th>TIME</th><th/></tr></thead><tbody>{filtered.map(t=><tr key={t.id}><td className="ref">{t.id}</td><td className="client-cell">{t.client}</td><td>{t.type==="Deposit"?<span className="type-icon deposit"><ArrowDownLeft size={14}/></span>:<span className="type-icon withdrawal"><ArrowUpRight size={14}/></span>}{t.type}</td><td className="muted-cell">{t.method}</td><td className={t.type==="Deposit"?"amount-positive":"amount-negative"}>{showBalances?t.amount:"••••••"}</td><td><Status value={t.status}/></td><td className="muted-cell">{t.time}</td><td><button className="more-button" aria-label="Transaction actions"><MoreHorizontal size={17}/></button></td></tr>)}</tbody></table>{filtered.length===0&&<div className="empty-state">No transactions match that search.</div>}</div><div className="panel-footer"><span>Showing {filtered.length} of 4 sample transactions</span><button className="text-link" onClick={()=>setActive("Deposits")}>Open transaction centre <ArrowRight size={14}/></button></div></section>
        <div className="bottom-grid"><div className="panel quick-panel"><div className="panel-head"><div><h2>Operations centre</h2><p>Common broker tasks</p></div></div><div className="quick-actions"><Quick icon={ArrowDownLeft} title="Review deposits" detail="2 awaiting review" onClick={()=>setActive("Deposits")}/><Quick icon={ArrowUpRight} title="Process withdrawals" detail="1 pending approval" onClick={()=>setActive("Withdrawals")}/><Quick icon={Users} title="Manage clients" detail="Client records and KYC" onClick={()=>setActive("Clients")}/><Quick icon={CandlestickChart} title="MT5 integration" detail="Bridge and account mapping" onClick={()=>setActive("MT5 Bridge")}/></div></div><div className="panel activity-panel"><div className="panel-head"><div><h2>System activity</h2><p>Latest platform events</p></div><Clock3 size={17} className="muted-icon"/></div><div className="activity-row"><span className="activity-dot success"><CheckCircle2 size={13}/></span><div><strong>Ledger service ready</strong><p>Sandbox ledger initialized</p></div><time>09:40</time></div><div className="activity-row"><span className="activity-dot warning"><AlertCircle size={13}/></span><div><strong>Withdrawal requires review</strong><p>Reference AX-24080</p></div><time>09:18</time></div><div className="activity-row"><span className="activity-dot success"><CheckCircle2 size={13}/></span><div><strong>MT5 heartbeat received</strong><p>Demo bridge · 12 seconds ago</p></div><time>09:17</time></div></div></div>
        <footer className="footer"><span>© 2026 Aurex Markets. All rights reserved.</span><span>Secure broker operations <ShieldCheck size={13}/></span></footer>
      </div>
    </main>
  </div>;
}
function Metric({icon:Icon,label,value,change,note,good=false}:{icon:typeof Users;label:string;value:string;change:string;note:string;good?:boolean}) {
  return <div className="metric-card"><div className="metric-top"><span className="metric-icon"><Icon size={18}/></span><span className={`metric-change ${good?"good":""}`}>{change}</span></div><div className="metric-value">{value}</div><div className="metric-label">{label}</div><div className="metric-note">{note}</div></div>;
}
function Status({value}:{value:string}) { const cls=value==="Completed"?"complete":value==="Pending"?"pending":"review"; return <span className={`status-pill ${cls}`}><span/>{value}</span>; }
function Quick({icon:Icon,title,detail,onClick}:{icon:typeof Users;title:string;detail:string;onClick:()=>void}) { return <button className="quick-action" onClick={onClick}><span className="quick-icon"><Icon size={17}/></span><span><strong>{title}</strong><small>{detail}</small></span><ArrowRight size={15} className="quick-arrow"/></button>; }
export default App;

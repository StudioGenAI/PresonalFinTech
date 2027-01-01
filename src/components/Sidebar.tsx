import { Activity, ChartNoAxesCombined, LayoutDashboard, Landmark, LogOut, Menu, X } from "lucide-react";

type Props = {
  active: string;
  email: string;
  mobileOpen: boolean;
  onNavigate: (page: string) => void;
  onSignOut: () => void;
  onClose: () => void;
  transactionCount: number;
};

const pages = [
  { name: "Overview", Icon: LayoutDashboard },
  { name: "Investments", Icon: ChartNoAxesCombined },
  { name: "Transactions", Icon: Activity },
  { name: "Accounts", Icon: Landmark },
];

export function Sidebar({ active, email, mobileOpen, onNavigate, onSignOut, onClose, transactionCount }: Props) {
  return <>
    <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
      <div className="brand"><span>atlas</span><button className="icon-btn mobile-close" aria-label="Close navigation" onClick={onClose}><X size={18}/></button></div>
      <nav aria-label="Main navigation">{pages.map(({name, Icon}) => <button key={name} className={`nav-item ${active === name ? "nav-active" : ""}`} onClick={() => onNavigate(name)}><Icon size={18}/><span>{name}</span>{name === "Transactions" && <small>{transactionCount}</small>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="profile"><span className="profile-email" title={email}>{email}</span><button className="icon-btn" aria-label="Sign out" onClick={onSignOut}><LogOut size={17}/></button></div></div>
    </aside>
    {mobileOpen && <button className="scrim" aria-label="Close navigation" onClick={onClose}/>}
  </>;
}

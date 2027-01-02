import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import type { PortfolioData } from "../types";
import { allocationByClass, money, summarizePortfolio } from "../lib/finance";
import { donutGradient } from "../lib/ui-helpers";

type Props = { data: PortfolioData; onAdd: (kind: "holding" | "transaction" | "cash") => void };
const colors = ["#6ca68a", "#b4c9a5", "#d6a86b", "#879ac0", "#c18d9d"];

export function Overview({ data, onAdd }: Props) {
  const [addOpen,setAddOpen] = useState(false);
  const summary = useMemo(() => summarizePortfolio(data), [data]);
  const allocation = useMemo(() => allocationByClass(data), [data]);
  return <div className="page-stack">
    <div className="page-heading"><div><h1>Overview</h1><p>Your portfolio at a glance.</p></div>
      <div className="add-menu"><button className="button button-primary" aria-expanded={addOpen} onClick={() => setAddOpen(!addOpen)}><Plus size={16}/> Add</button>
        {addOpen && <div className="add-dropdown"><button onClick={() => {setAddOpen(false);onAdd("holding");}}>Investment</button><button onClick={() => {setAddOpen(false);onAdd("transaction");}}>Transaction</button><button onClick={() => {setAddOpen(false);onAdd("cash");}}>Account</button></div>}
      </div>
    </div>
    <section className="net-worth panel"><span>Net worth</span><strong>{money(summary.total)}</strong></section>
    <section className="summary-row">
      <article className="summary-item"><span>Investments</span><strong>{money(summary.investments)}</strong></article>
      <article className="summary-item"><span>Gain / loss</span><strong className={summary.gain >= 0 ? "positive" : "negative"}>{summary.gain >= 0 ? "+" : "-"}{money(Math.abs(summary.gain))}</strong></article>
      <article className="summary-item"><span>Cash and other</span><strong>{money(summary.otherAssets)}</strong></article>
    </section>
    <section className="panel allocation-panel"><div className="section-heading"><h2>Allocation</h2><span>By asset class</span></div>
      {allocation.length ? <div className="portfolio-chart"><div className="donut" style={{background:donutGradient(allocation.map(a => a.value), summary.total)}}><div className="donut-inner"><span>Total</span><b>{money(summary.total)}</b></div></div><div className="allocation-legend">{allocation.map((a,i)=><div className="legend-row" key={a.name}><span className="legend-dot" style={{background:colors[i%colors.length]}}/><span>{a.name}</span><b>{summary.total ? (a.value/summary.total*100).toFixed(1) : "0.0"}%</b></div>)}</div></div> : <p className="empty-state">Add investments or accounts to see your allocation.</p>}
    </section>
  </div>;
}

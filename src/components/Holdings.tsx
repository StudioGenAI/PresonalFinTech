import { Download, Plus, RefreshCw, Search } from "lucide-react";
import type { Holding } from "../types";
import { holdingGain, holdingValue, money } from "../lib/finance";

type Props = { holdings: Holding[]; query: string; onQuery: (value: string) => void; onRefresh: () => void; refreshing: boolean; onExport: () => void; onAdd: () => void; canRefresh: boolean };
export function Holdings({ holdings, query, onQuery, onRefresh, refreshing, onExport, onAdd, canRefresh }: Props) {
  return <section className="panel table-panel">
    <div className="page-heading"><div><h1>Investments</h1><p>Holdings, market prices and performance.</p></div><div className="toolbar-actions"><button className="button button-secondary" onClick={onExport}><Download size={16}/> Export</button><button className="button button-secondary" onClick={onRefresh} disabled={refreshing || !canRefresh}><RefreshCw size={16}/>{refreshing ? "Refreshing…" : "Refresh prices"}</button><button className="button button-primary" onClick={onAdd}><Plus size={16}/> Add</button></div></div>
    <div className="table-tools"><label className="search-field"><Search size={16}/><input aria-label="Search holdings" placeholder="Search holdings" value={query} onChange={e=>onQuery(e.target.value)}/></label><span>{holdings.length} holdings</span></div>
    <div className="table-scroll"><table><thead><tr><th>Asset</th><th>Quantity</th><th>Average cost</th><th>Current price</th><th>Market value</th><th>Gain / loss</th><th>Price source</th><th>Updated</th></tr></thead><tbody>{holdings.map(h=><tr key={h.id}><td><div className="holding-name"><b>{h.name}</b><small>{h.symbol} · {h.assetClass}</small></div></td><td>{h.quantity}</td><td>{money(h.averageCost,h.currency)}</td><td>{money(h.currentPrice,h.currency)}</td><td className="cell-strong">{money(holdingValue(h),h.currency)}</td><td className={holdingGain(h)>=0?"positive":"negative"}>{holdingGain(h)>=0?"+":"-"}{money(Math.abs(holdingGain(h)),h.currency)}</td><td>{h.priceSource === "bharatstock" ? "BharatStock" : "Manual"}</td><td>{h.priceUpdatedAt ? new Date(h.priceUpdatedAt).toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short"}) : "—"}</td></tr>)}</tbody></table>{!holdings.length&&<p className="empty-state">No holdings found.</p>}</div>
  </section>;
}

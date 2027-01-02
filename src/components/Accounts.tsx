import { Plus } from "lucide-react";
import type { PortfolioData } from "../types";
import { money } from "../lib/finance";
type Props = { data: PortfolioData; onAdd: () => void };
export function Accounts({ data, onAdd }: Props) {
  return <section className="panel table-panel"><div className="page-heading"><div><h1>Accounts</h1><p>Cash, bank accounts and other assets.</p></div><button className="button button-primary" onClick={onAdd}><Plus size={16}/> Add account</button></div>
    {data.accounts.map(a=><div className="asset-row" key={a.id}><span><b>{a.name}</b><small>{a.assetClass}</small></span><strong>{money(a.value,a.currency)}</strong></div>)}{!data.accounts.length&&<p className="empty-state">No accounts or other assets yet.</p>}
  </section>;
}

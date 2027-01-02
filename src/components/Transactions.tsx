import type { PortfolioData } from "../types";
import { money } from "../lib/finance";
type Props = { data: PortfolioData; onAdd: () => void };
export function Transactions({ data, onAdd }: Props) {
  return <section className="panel table-panel"><div className="page-heading"><div><h1>Transactions</h1><p>Your recorded portfolio activity.</p></div><button className="button button-primary" onClick={onAdd}>Add transaction</button></div>
    <div className="table-scroll"><table><thead><tr><th>Date</th><th>Description</th><th>Type</th><th>Symbol</th><th>Amount</th></tr></thead><tbody>{data.transactions.map(t=><tr key={t.id}><td>{new Date(t.date+"T00:00:00").toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"})}</td><td>{t.description}</td><td>{t.type}</td><td>{t.symbol||"—"}</td><td className="cell-strong">{money(t.amount)}</td></tr>)}</tbody></table>{!data.transactions.length&&<p className="empty-state">No transactions recorded.</p>}</div>
  </section>;
}

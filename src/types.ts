export type AssetClass = "Equity" | "ETF" | "Mutual fund" | "Fixed income" | "Cash" | "Bank" | "Physical asset" | "Digital asset" | "Other";
export type TransactionType = "Buy" | "Sell" | "Deposit" | "Withdrawal" | "Dividend";
export interface Holding { id:string; symbol:string; name:string; assetClass:AssetClass; quantity:number; averageCost:number; currentPrice:number; currency:string; priceSource?:"manual"|"bharatstock"; priceUpdatedAt?:string|null }
export interface WealthTransaction { id:string; date:string; type:TransactionType; symbol?:string; description:string; quantity?:number; unitPrice?:number; amount:number }
export interface AssetAccount { id:string; name:string; assetClass:AssetClass; value:number; currency:string }
export interface PortfolioData { holdings:Holding[]; transactions:WealthTransaction[]; accounts:AssetAccount[] }

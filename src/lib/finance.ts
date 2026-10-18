import type { Holding, PortfolioData } from "../types";
export const money = (value:number,currency="INR") => new Intl.NumberFormat("en-IN",{style:"currency",currency,maximumFractionDigits:0}).format(value);
export const holdingValue = (h:Holding) => h.quantity*h.currentPrice;
export const holdingCost = (h:Holding) => h.quantity*h.averageCost;
export const holdingGain = (h:Holding) => holdingValue(h)-holdingCost(h);
export function summarizePortfolio(data:PortfolioData) { const investments=data.holdings.reduce((s,h)=>s+holdingValue(h),0); const invested=data.holdings.reduce((s,h)=>s+holdingCost(h),0); const otherAssets=data.accounts.reduce((s,a)=>s+a.value,0); return {investments,invested,otherAssets,total:investments+otherAssets,gain:investments-invested,gainPercent:invested>0?(investments-invested)/invested*100:0}; }
export function allocationByClass(data:PortfolioData) { const map=new Map<string,number>(); data.holdings.forEach(h=>map.set(h.assetClass,(map.get(h.assetClass)||0)+holdingValue(h))); data.accounts.forEach(a=>map.set(a.assetClass,(map.get(a.assetClass)||0)+a.value)); return [...map.entries()].map(([name,value])=>({name,value})).sort((a,b)=>b.value-a.value); }
export function positiveNumber(value:string):number|null { if(!value.trim())return null; const n=Number(value); return Number.isFinite(n)&&n>0?n:null; }

import {describe,it,expect} from "vitest";
import {summarizePortfolio,allocationByClass,positiveNumber} from "./finance";
import type {PortfolioData} from "../types";
const sample:PortfolioData={holdings:[{id:"1",symbol:"ABC",name:"ABC Ltd",assetClass:"Equity",quantity:2,averageCost:100,currentPrice:125,currency:"INR"}],transactions:[],accounts:[{id:"2",name:"Savings",assetClass:"Bank",value:500,currency:"INR"}]};
describe("finance calculations",()=>{it("calculates total and unrealised gain",()=>expect(summarizePortfolio(sample)).toEqual({investments:250,invested:200,otherAssets:500,total:750,gain:50,gainPercent:25}));it("groups allocations",()=>expect(allocationByClass(sample)).toEqual([{name:"Bank",value:500},{name:"Equity",value:250}]));it("validates positive numbers",()=>{expect(positiveNumber("0")).toBeNull();expect(positiveNumber("-1")).toBeNull();expect(positiveNumber("bad")).toBeNull();expect(positiveNumber("12.5")).toBe(12.5)});});

export type HoldingRow={id:string;symbol:string};
export type SymbolIssue={symbol:string;reason:string;holdingCount:number};
export type Quote={symbol:string;found:boolean;close?:number|null;price_stale?:boolean|null};
export type RefreshResult={updated:number;skipped:number;failed:number;notAttempted:number;skippedSymbols:SymbolIssue[];failedSymbols:SymbolIssue[];notAttemptedSymbols:SymbolIssue[];warnings:string[];retrieved_at:string};
export class ProviderRequestError extends Error{constructor(readonly code:string){super(code);this.name="ProviderRequestError";}}
export function validateBharatStockApiKey(value:string|undefined):string{
 if(typeof value!=="string"||!value||value!==value.trim()||value.includes("...")||!/^[A-Za-z0-9._~-]+$/.test(value))throw new Error("BharatStock API key is not set up correctly.");
 return value;
}
export const corsHeaders:Record<string,string>={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
export function jsonResponse(body:unknown,status=200):Response{return new Response(JSON.stringify(body),{status,headers:{...corsHeaders,"Content-Type":"application/json"}});}
export function corsOptionsResponse():Response{return new Response("ok",{headers:corsHeaders});}
type Deps={fetchQuotes:(symbols:string[],key:string,signal:AbortSignal)=>Promise<unknown>;updateHolding:(holding:HoldingRow,price:number,at:string)=>Promise<boolean>;timeoutMs?:number};
function isQuote(v:unknown):v is Quote{if(!v||typeof v!=="object")return false;const q=v as Record<string,unknown>;return typeof q.symbol==="string"&&typeof q.found==="boolean"&&(q.close===undefined||q.close===null||typeof q.close==="number")&&(q.price_stale===undefined||q.price_stale===null||typeof q.price_stale==="boolean");}
async function getQuotes(symbols:string[],key:string,fetcher:Deps["fetchQuotes"],ms:number):Promise<Quote[]>{
 const controller=new AbortController();let timedOut=false;let timer:ReturnType<typeof setTimeout>|undefined;
 const timeout=new Promise<never>((_,reject)=>{timer=setTimeout(()=>{timedOut=true;controller.abort();reject(new ProviderRequestError("timeout"));},ms);});
 try{const v=await Promise.race([fetcher(symbols,key,controller.signal),timeout]);if(!Array.isArray(v)||!v.every(isQuote))throw new ProviderRequestError("invalid_response");return v;}
 catch(e){if(timedOut)throw new ProviderRequestError("timeout");if(e instanceof ProviderRequestError)throw e;throw new ProviderRequestError("provider_unavailable");}
 finally{if(timer!==undefined)clearTimeout(timer);}
}
function safeFailure(e:unknown):string{if(!(e instanceof ProviderRequestError))return "BharatStock could not be reached.";switch(e.code){case"timeout":return"BharatStock request timed out.";case"http_401":case"http_403":return"BharatStock rejected the API key or plan.";case"http_429":return"BharatStock daily request limit reached. Wait for the UTC reset.";case"invalid_json":case"invalid_response":return"BharatStock returned an invalid response.";default:return"BharatStock could not be reached.";}}
function skipReason(q:Quote|undefined):string|null{if(!q)return"No quote returned for this symbol.";if(!q.found)return"Symbol not found by BharatStock.";if(q.price_stale===true)return"BharatStock marked this price as stale.";if(q.close==null)return"BharatStock did not return a closing price.";if(!Number.isFinite(q.close)||q.close<=0)return"BharatStock returned an invalid closing price.";return null;}
export async function refreshMarketPrices(holdings:HoldingRow[],apiKey:string,deps:Deps):Promise<RefreshResult>{
 validateBharatStockApiKey(apiKey);
 const groups=new Map<string,HoldingRow[]>();const blank:HoldingRow[]=[];
 for(const h of holdings){const s=h.symbol.trim().toUpperCase();if(!s){blank.push(h);continue;}groups.set(s,[...(groups.get(s)??[]),h]);}
 const out:RefreshResult={updated:0,skipped:blank.length,failed:0,notAttempted:0,skippedSymbols:blank.length?[{symbol:"(blank)",reason:"Holding has no ticker symbol.",holdingCount:blank.length}]:[],failedSymbols:[],notAttemptedSymbols:[],warnings:[],retrieved_at:new Date().toISOString()};
 const symbols=[...groups.keys()];const batches:string[][]=[];for(let i=0;i<symbols.length;i+=50)batches.push(symbols.slice(i,i+50));
 for(let bi=0;bi<batches.length;bi++){
  const batch=batches[bi];let quotes:Quote[];
  try{quotes=await getQuotes(batch,apiKey,deps.fetchQuotes,deps.timeoutMs??10000);}
  catch(e){const reason=safeFailure(e);for(const s of batch){const n=groups.get(s)!.length;out.failed+=n;out.failedSymbols.push({symbol:s,reason,holdingCount:n});}
   for(const s of batches.slice(bi+1).flat()){const n=groups.get(s)!.length;out.notAttempted+=n;out.notAttemptedSymbols.push({symbol:s,reason:"Not attempted because an earlier batch failed.",holdingCount:n});}
   out.warnings.push(reason);break;
  }
  const map=new Map(quotes.map(q=>[q.symbol.trim().toUpperCase(),q]));
  for(const s of batch){const rows=groups.get(s)!;const reason=skipReason(map.get(s));if(reason){out.skipped+=rows.length;out.skippedSymbols.push({symbol:s,reason,holdingCount:rows.length});continue;}
   for(const row of rows){try{if(await deps.updateHolding(row,map.get(s)!.close as number,out.retrieved_at))out.updated++;else{out.failed++;out.failedSymbols.push({symbol:s,reason:"Database update changed no rows.",holdingCount:1});}}catch{out.failed++;out.failedSymbols.push({symbol:s,reason:"Database update failed.",holdingCount:1});}}
  }
 }
 return out;
}

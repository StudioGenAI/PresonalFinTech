import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsOptionsResponse, jsonResponse, ProviderRequestError, refreshMarketPrices as runRefresh, validateBharatStockApiKey, type HoldingRow } from "../_shared/market-price-refresh.ts";
async function fetchQuotes(symbols:string[],key:string,signal:AbortSignal):Promise<unknown>{
 const url=new URL("https://bharatstockapi.com/v1/stocks/quotes");url.searchParams.set("symbols",symbols.join(","));
 let response:Response;try{response=await fetch(url,{headers:{"X-API-Key":key,Accept:"application/json"},signal});}catch{throw new ProviderRequestError("provider_unavailable");}
 if(!response.ok){if(response.status===429)throw new ProviderRequestError("http_429");if(response.status===401)throw new ProviderRequestError("http_401");if(response.status===403)throw new ProviderRequestError("http_403");throw new ProviderRequestError("http_other");}
 try{return await response.json() as unknown;}catch{throw new ProviderRequestError("invalid_json");}
}
async function handler(req:Request):Promise<Response>{
 if(req.method==="OPTIONS")return corsOptionsResponse();
 if(req.method!=="POST")return jsonResponse({error:"Method not allowed."},405);
 const authorization=req.headers.get("Authorization");if(!authorization?.startsWith("Bearer "))return jsonResponse({error:"Sign-in required."},401);
 let apiKey:string;try{apiKey=validateBharatStockApiKey(Deno.env.get("BHARATSTOCK_API_KEY"));}catch{return jsonResponse({error:"BharatStock API key is not set up correctly."},500);}
 try{
  const url=Deno.env.get("SUPABASE_URL");const anon=Deno.env.get("SUPABASE_ANON_KEY")??Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
  if(!url||!anon)return jsonResponse({error:"Market-price service is not configured."},500);
  const client=createClient(url,anon,{global:{headers:{Authorization:authorization}},auth:{persistSession:false,autoRefreshToken:false}});
  const{data:userData,error:authError}=await client.auth.getUser();if(authError||!userData.user)return jsonResponse({error:"Your session is invalid. Sign in again."},401);
  const{data,error}=await client.from("holdings").select("id,symbol").order("symbol",{ascending:true});if(error)return jsonResponse({error:"Could not load your holdings."},500);
  const result=await runRefresh((data??[]) as HoldingRow[],apiKey,{fetchQuotes,updateHolding:async(row,price,at)=>{
   const{data:changed,error:updateError}=await client.from("holdings").update({current_price:price,price_source:"bharatstock",price_updated_at:at}).eq("id",row.id).select("id");
   if(updateError)throw Error("database_update_failed");return Array.isArray(changed)&&changed.length>0;
  }});
  return jsonResponse(result);
 }catch{return jsonResponse({error:"Market-price refresh failed. Please try again."},500);}
}
Deno.serve(handler);

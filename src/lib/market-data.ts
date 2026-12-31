import { supabase } from "./supabase";

export interface MarketPriceRefreshResult {
  updated: number;
  skipped: number;
}

export async function refreshMarketPrices(): Promise<MarketPriceRefreshResult> {
  if (!supabase) throw new Error("Supabase is not configured.");
  const { data, error } = await supabase.functions.invoke("refresh-market-prices", {
    method: "POST",
  });
  if (error) throw new Error(error.message || "Could not refresh market prices.");
  if (!data || typeof data.updated !== "number" || typeof data.skipped !== "number") {
    throw new Error("The market-price service returned an unexpected response.");
  }
  return { updated: data.updated, skipped: data.skipped };
}

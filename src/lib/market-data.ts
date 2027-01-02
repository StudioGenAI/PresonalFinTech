import { supabase } from "./supabase";

export interface MarketPriceRefreshResult {
  updated: number;
  skipped: number;
}

const NO_RESPONSE_MESSAGE =
  "Could not refresh market prices because the service did not return a response. Check your connection and try again.";

function extractFunctionMessage(payload: unknown): string | null {
  if (typeof payload === "string") return payload.trim() || null;
  if (!payload || typeof payload !== "object") return null;

  const record = payload as Record<string, unknown>;
  for (const key of ["message", "error", "details"]) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value.trim();
    if (value && typeof value === "object") {
      const nestedMessage = (value as Record<string, unknown>).message;
      if (typeof nestedMessage === "string" && nestedMessage.trim()) return nestedMessage.trim();
    }
  }
  return null;
}

export async function marketPriceFunctionErrorMessage(error: unknown): Promise<string> {
  const context = error && typeof error === "object"
    ? (error as { context?: unknown }).context
    : undefined;

  if (typeof Response !== "undefined" && context instanceof Response) {
    try {
      const body = await context.clone().text();
      if (body.trim()) {
        try {
          const message = extractFunctionMessage(JSON.parse(body));
          if (message) return message;
        } catch {
          return body.trim();
        }
      }
    } catch {
      // Use the clear fallback when the response body cannot be read.
    }
  }

  return NO_RESPONSE_MESSAGE;
}

export async function refreshMarketPrices(): Promise<MarketPriceRefreshResult> {
  if (!supabase) throw new Error("Supabase is not configured.");
  const { data, error } = await supabase.functions.invoke("refresh-market-prices", {
    method: "POST",
  });
  if (error) throw new Error(await marketPriceFunctionErrorMessage(error));
  if (!data || typeof data.updated !== "number" || typeof data.skipped !== "number") {
    throw new Error("The market-price service returned an unexpected response.");
  }
  return { updated: data.updated, skipped: data.skipped };
}

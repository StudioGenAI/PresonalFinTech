export type HoldingRow = { id: string; symbol: string; price_trade_date?: string | null };
export type SymbolIssue = { symbol: string; reason: string; holdingCount: number };
export type Quote = { symbol: string; found: boolean; close?: number | null; price_stale?: boolean | null; trade_date?: string | null };
export type RefreshResult = {
  updated: number; skipped: number; failed: number; notAttempted: number;
  skippedSymbols: SymbolIssue[]; failedSymbols: SymbolIssue[];
  notAttemptedSymbols: SymbolIssue[]; warnings: string[];
  retrieved_at: string; providerRequests: number;
};
export class ProviderRequestError extends Error {
  constructor(readonly code: string) { super(code); this.name = "ProviderRequestError"; }
}
export function validateBharatStockApiKey(value: string | undefined): string {
  if (typeof value !== "string" || !value || value !== value.trim() ||
      value.includes("...") || !/^[A-Za-z0-9._~-]+$/.test(value)) {
    throw new Error("BharatStock API key is not set up correctly.");
  }
  return value;
}
export function isValidTradingDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
export const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}
export function corsOptionsResponse(): Response { return new Response("ok", { headers: corsHeaders }); }
type Deps = {
  fetchQuotes: (symbols: string[], key: string, signal: AbortSignal) => Promise<unknown>;
  updateHolding: (holding: HoldingRow, price: number, at: string, tradeDate: string | null) => Promise<boolean>;
  timeoutMs?: number;
};
export type RefreshOptions = { expectedTradeDate?: string; skipAlreadyUpdatedForTradeDate?: boolean };
function isQuote(value: unknown): value is Quote {
  if (!value || typeof value !== "object") return false;
  const q = value as Record<string, unknown>;
  return typeof q.symbol === "string" && typeof q.found === "boolean" &&
    (q.close === undefined || q.close === null || typeof q.close === "number") &&
    (q.price_stale === undefined || q.price_stale === null || typeof q.price_stale === "boolean") &&
    (q.trade_date === undefined || q.trade_date === null || typeof q.trade_date === "string");
}
async function getQuotes(symbols: string[], key: string, fetcher: Deps["fetchQuotes"], timeoutMs: number): Promise<Quote[]> {
  const controller = new AbortController();
  let timedOut = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => { timedOut = true; controller.abort(); reject(new ProviderRequestError("timeout")); }, timeoutMs);
  });
  try {
    const value = await Promise.race([fetcher(symbols, key, controller.signal), timeout]);
    if (!Array.isArray(value) || !value.every(isQuote)) throw new ProviderRequestError("invalid_response");
    return value;
  } catch (error) {
    if (timedOut) throw new ProviderRequestError("timeout");
    if (error instanceof ProviderRequestError) throw error;
    throw new ProviderRequestError("provider_unavailable");
  } finally { if (timer !== undefined) clearTimeout(timer); }
}
function safeFailure(error: unknown): string {
  if (!(error instanceof ProviderRequestError)) return "BharatStock could not be reached.";
  switch (error.code) {
    case "timeout": return "BharatStock request timed out.";
    case "http_401":
    case "http_403": return "BharatStock rejected the API key or plan.";
    case "http_429": return "BharatStock daily request limit reached. Wait for the UTC reset.";
    case "invalid_json":
    case "invalid_response": return "BharatStock returned an invalid response.";
    default: return "BharatStock could not be reached.";
  }
}
function skipReason(q: Quote | undefined, expectedTradeDate?: string): string | null {
  if (!q) return "No quote returned for this symbol.";
  if (!q.found) return "Symbol not found by BharatStock.";
  if (q.price_stale === true) return "BharatStock marked this price as stale.";
  if (q.close == null) return "BharatStock did not return a closing price.";
  if (!Number.isFinite(q.close) || q.close <= 0) return "BharatStock returned an invalid closing price.";
  if (expectedTradeDate) {
    if (!isValidTradingDate(q.trade_date)) return "BharatStock did not return a valid trading date.";
    if (q.trade_date !== expectedTradeDate) return `Quote trading date is ${q.trade_date}, not ${expectedTradeDate}.`;
  }
  return null;
}
export async function refreshMarketPrices(
  holdings: HoldingRow[], apiKey: string, deps: Deps, options: RefreshOptions = {},
): Promise<RefreshResult> {
  validateBharatStockApiKey(apiKey);
  const result: RefreshResult = {
    updated: 0, skipped: 0, failed: 0, notAttempted: 0,
    skippedSymbols: [], failedSymbols: [], notAttemptedSymbols: [],
    warnings: [], retrieved_at: new Date().toISOString(), providerRequests: 0,
  };
  const groups = new Map<string, HoldingRow[]>();
  for (const holding of holdings) {
    const symbol = holding.symbol.trim().toUpperCase();
    if (!symbol) {
      result.skipped++;
      result.skippedSymbols.push({ symbol: "(blank)", reason: "Holding has no ticker symbol.", holdingCount: 1 });
      continue;
    }
    if (options.skipAlreadyUpdatedForTradeDate && options.expectedTradeDate &&
        holding.price_trade_date === options.expectedTradeDate) {
      result.skipped++;
      result.skippedSymbols.push({ symbol, reason: "Already updated for this trading date.", holdingCount: 1 });
      continue;
    }
    groups.set(symbol, [...(groups.get(symbol) ?? []), holding]);
  }
  const symbols = [...groups.keys()];
  const batches: string[][] = [];
  for (let i = 0; i < symbols.length; i += 50) batches.push(symbols.slice(i, i + 50));
  for (let batchIndex = 0; batchIndex < batches.length; batchIndex++) {
    const batch = batches[batchIndex];
    let quotes: Quote[];
    try {
      result.providerRequests++;
      quotes = await getQuotes(batch, apiKey, deps.fetchQuotes, deps.timeoutMs ?? 10000);
    } catch (error) {
      const reason = safeFailure(error);
      for (const symbol of batch) {
        const count = groups.get(symbol)!.length;
        result.failed += count;
        result.failedSymbols.push({ symbol, reason, holdingCount: count });
      }
      for (const symbol of batches.slice(batchIndex + 1).flat()) {
        const count = groups.get(symbol)!.length;
        result.notAttempted += count;
        result.notAttemptedSymbols.push({ symbol, reason: "Not attempted because an earlier batch failed.", holdingCount: count });
      }
      result.warnings.push(reason);
      break;
    }
    const quoteMap = new Map(quotes.map((q) => [q.symbol.trim().toUpperCase(), q]));
    for (const symbol of batch) {
      const rows = groups.get(symbol)!;
      const quote = quoteMap.get(symbol);
      const reason = skipReason(quote, options.expectedTradeDate);
      if (reason) {
        result.skipped += rows.length;
        result.skippedSymbols.push({ symbol, reason, holdingCount: rows.length });
        continue;
      }
      const tradeDate = isValidTradingDate(quote!.trade_date) ? quote!.trade_date : null;
      for (const row of rows) {
        try {
          const saved = await deps.updateHolding(row, quote!.close as number, result.retrieved_at, tradeDate);
          if (saved) result.updated++;
          else {
            result.failed++;
            result.failedSymbols.push({ symbol, reason: "Database update changed no rows.", holdingCount: 1 });
          }
        } catch {
          result.failed++;
          result.failedSymbols.push({ symbol, reason: "Database update failed.", holdingCount: 1 });
        }
      }
    }
  }
  if (result.updated === 0 && result.failed > 0) {
    result.warnings.push("No holdings were updated and one or more items failed.");
  }
  return result;
}

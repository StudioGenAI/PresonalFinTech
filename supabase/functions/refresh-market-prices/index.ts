import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type HoldingRow = { id: string; symbol: string };
type Quote = { symbol: string; close?: number; found?: boolean; price_stale?: boolean };

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return json({ error: "Sign-in required" }, 401);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
  const bharatStockKey = Deno.env.get("BHARATSTOCK_API_KEY");
  if (!supabaseUrl || !supabaseAnonKey || !bharatStockKey) {
    return json({ error: "Market-price service is not configured. Add its Supabase secrets first." }, 500);
  }

  const userClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: userError } = await userClient.auth.getUser();
  if (userError || !userData.user) return json({ error: "Your session is invalid. Sign in again." }, 401);

  const { data: holdings, error: holdingsError } = await userClient
    .from("holdings")
    .select("id,symbol")
    .order("symbol", { ascending: true });
  if (holdingsError) return json({ error: "Could not load your holdings." }, 500);

  const rows = (holdings ?? []) as HoldingRow[];
  const symbols = [...new Set(rows.map((row) => row.symbol.trim().toUpperCase()).filter(Boolean))];
  if (symbols.length === 0) return json({ updated: 0, skipped: 0, message: "No holdings to refresh." });

  let updated = 0;
  let skipped = 0;
  const updatedAt = new Date().toISOString();

  // BharatStock accepts up to 50 symbols in a single batch request.
  for (let index = 0; index < symbols.length; index += 50) {
    const batch = symbols.slice(index, index + 50);
    const url = new URL("https://bharatstockapi.com/v1/stocks/quotes");
    url.searchParams.set("symbols", batch.join(","));
    const response = await fetch(url, {
      headers: { "X-API-Key": bharatStockKey, Accept: "application/json" },
    });
    if (!response.ok) {
      const status = response.status;
      if (status === 429) return json({ error: "BharatStock's daily request limit has been reached. Try again after its UTC reset." }, 429);
      if (status === 401 || status === 403) return json({ error: "BharatStock rejected the API key or plan." }, 502);
      return json({ error: `BharatStock request failed (HTTP ${status}).` }, 502);
    }

    const quotes = await response.json() as Quote[];
    const bySymbol = new Map(quotes.map((quote) => [quote.symbol.toUpperCase(), quote]));
    for (const row of rows.filter((holding) => batch.includes(holding.symbol.trim().toUpperCase()))) {
      const quote = bySymbol.get(row.symbol.trim().toUpperCase());
      if (!quote?.found || quote.price_stale || typeof quote.close !== "number" || !Number.isFinite(quote.close) || quote.close <= 0) {
        skipped += 1;
        continue;
      }
      const { error: updateError } = await userClient
        .from("holdings")
        .update({ current_price: quote.close, price_source: "bharatstock", price_updated_at: updatedAt })
        .eq("id", row.id);
      if (updateError) skipped += 1;
      else updated += 1;
    }
  }

  return json({ updated, skipped, retrieved_at: updatedAt });
});

import { describe, expect, it } from "vitest";
import { marketPriceFunctionErrorMessage } from "./market-data";

describe("marketPriceFunctionErrorMessage", () => {
  it("returns the Edge Function message from a JSON response", async () => {
    const response = new Response(JSON.stringify({ message: "Market provider is unavailable." }), {
      status: 502,
      headers: { "content-type": "application/json" },
    });
    await expect(marketPriceFunctionErrorMessage({ context: response })).resolves.toBe(
      "Market provider is unavailable.",
    );
  });

  it("uses the error field when a JSON message is not provided", async () => {
    const response = new Response(JSON.stringify({ error: "Invalid market symbol." }), {
      status: 400,
      headers: { "content-type": "application/json" },
    });
    await expect(marketPriceFunctionErrorMessage({ context: response })).resolves.toBe(
      "Invalid market symbol.",
    );
  });

  it("returns a plain-text Edge Function response", async () => {
    const response = new Response("Rate limit exceeded.", { status: 429 });
    await expect(marketPriceFunctionErrorMessage({ context: response })).resolves.toBe(
      "Rate limit exceeded.",
    );
  });

  it("uses a clear fallback when the function did not return a response", async () => {
    await expect(marketPriceFunctionErrorMessage({ message: "Generic invocation failure" })).resolves.toBe(
      "Could not refresh market prices because the service did not return a response. Check your connection and try again.",
    );
  });
});

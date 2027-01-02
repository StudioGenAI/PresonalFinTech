import { describe, expect, it } from "vitest";
import { shouldClearPortfolio } from "./auth-state";

describe("shouldClearPortfolio", () => {
  it("does not clear portfolio data when the same user refreshes a token", () => {
    expect(shouldClearPortfolio("user-1", "user-1")).toBe(false);
  });

  it("clears portfolio data on sign-out", () => {
    expect(shouldClearPortfolio("user-1", null)).toBe(true);
  });

  it("clears portfolio data when the signed-in user changes", () => {
    expect(shouldClearPortfolio("user-1", "user-2")).toBe(true);
  });

  it("does not clear data when both states are signed out", () => {
    expect(shouldClearPortfolio(null, null)).toBe(false);
  });

  it("clears data when a user signs in from a signed-out state", () => {
    expect(shouldClearPortfolio(null, "user-1")).toBe(true);
  });
});

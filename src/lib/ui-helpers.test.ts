import { describe, expect, it } from "vitest";
import { donutGradient, localDate } from "./ui-helpers";

describe("ui helpers", () => {
  it("uses the local calendar date", () => {
    expect(localDate(new Date(2027, 0, 1, 1, 30))).toBe("2027-01-01");
  });
  it("adds donut slices cumulatively", () => {
    expect(donutGradient([75, 25], 100)).toBe(
      "conic-gradient(#6ca68a 0% 75%, #b4c9a5 75% 100%)"
    );
  });
});

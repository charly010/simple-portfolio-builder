import assert from "node:assert/strict";
import test from "node:test";
import { createDividendProjections } from "./dividendForecast.js";

test("projects the five-year average increase from the last payment year", () => {
  const stock = {
    symbol: "IPS",
    dividends: [
      { year: 2022, fiscalYear: 2021, amount: 1.15, type: "normal" },
      { year: 2023, fiscalYear: 2022, amount: 1.35, type: "normal" },
      { year: 2024, fiscalYear: 2023, amount: 1.65, type: "normal" },
      { year: 2025, fiscalYear: 2024, amount: 1.85, type: "normal" },
      { year: 2026, fiscalYear: 2025, amount: 2, type: "normal" },
      { year: 2025, fiscalYear: 2024, amount: 100, type: "special" },
    ],
  };
  const projections = createDividendProjections(
    [stock],
    [2021, 2022, 2023, 2024, 2025],
    [2027],
  );

  assert.ok(
    Math.abs(projections.get("IPS")[2027].EUR - 2.17) < 1e-10,
  );
});

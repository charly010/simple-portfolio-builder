import assert from "node:assert/strict";
import test from "node:test";
import { createDividendProjections } from "./dividendForecast.js";

test("projects regular dividends by fiscal year and excludes special payments", () => {
  const stock = {
    symbol: "TEST",
    dividends: [
      { year: 2022, fiscalYear: 2021, amount: 2, type: "normal" },
      { year: 2022, fiscalYear: 2022, amount: 1.1, type: "normal" },
      { year: 2023, fiscalYear: 2022, amount: 1.1, type: "normal" },
      { year: 2023, fiscalYear: 2023, amount: 1.2, type: "normal" },
      { year: 2024, fiscalYear: 2023, amount: 1.2, type: "normal" },
      { year: 2024, fiscalYear: 2024, amount: 1.2, type: "normal" },
      { year: 2025, fiscalYear: 2024, amount: 1.2, type: "normal" },
      { year: 2025, fiscalYear: 2025, amount: 1.2, type: "normal" },
      { year: 2026, fiscalYear: 2025, amount: 1.2, type: "normal" },
      { year: 2025, fiscalYear: 2025, amount: 100, type: "special" },
    ],
  };
  const projections = createDividendProjections(
    [stock],
    [2021, 2022, 2023, 2024, 2025],
    [2027],
  );
  const expectedAverageGrowth = ((2.2 / 2 - 1) + (2.4 / 2.2 - 1)) / 4;
  const expectedProjection = 2.4 * (1 + expectedAverageGrowth) ** 2;

  assert.ok(
    Math.abs(projections.get("TEST")[2027].EUR - expectedProjection) < 1e-10,
  );
});

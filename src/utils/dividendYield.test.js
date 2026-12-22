import assert from "node:assert/strict";
import test from "node:test";
import { calculatePortfolioDividendYield } from "./dividendYield.js";

test("calculates a weighted yield using each stock's latest payment year", () => {
  const holdings = [
    {
      symbol: "AAA",
      price: 20,
      dividends: [
        { year: 2024, amount: 1, type: "normal" },
        { year: 2025, amount: 2, type: "normal" },
        { year: 2025, amount: 8, type: "special" },
      ],
    },
    {
      symbol: "BBB",
      price: 40,
      dividends: [{ year: 2023, amount: 4, type: "normal" }],
    },
  ];

  assert.equal(
    calculatePortfolioDividendYield(holdings, { AAA: 2, BBB: 1 }),
    8 / 80,
  );
});

test("returns null when the portfolio has no priced positions", () => {
  assert.equal(
    calculatePortfolioDividendYield(
      [{ symbol: "AAA", dividends: [{ year: 2025, amount: 2 }] }],
      { AAA: 1 },
    ),
    null,
  );
});

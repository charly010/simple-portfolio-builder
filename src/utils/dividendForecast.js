export function createDividendProjections(stocks, historyYears, forecastYears) {
  const projectionsByStock = new Map();
  const orderedHistoryYears = [...historyYears].sort((a, b) => a - b);

  stocks.forEach((stock) => {
    const annualTotalsByCurrency = new Map();
    const latestPaymentYearByCurrency = new Map();

    stock.dividends
      .filter((dividend) => dividend.type === "normal")
      .forEach((dividend) => {
        const year = dividend.fiscalYear ?? dividend.year;
        if (!orderedHistoryYears.includes(year)) return;

        const currency = dividend.currency ?? "EUR";
        if (!annualTotalsByCurrency.has(currency)) {
          annualTotalsByCurrency.set(currency, new Map());
        }
        const annualTotals = annualTotalsByCurrency.get(currency);
        annualTotals.set(
          year,
          (annualTotals.get(year) ?? 0) + dividend.amount,
        );
        if (!latestPaymentYearByCurrency.has(currency)) {
          latestPaymentYearByCurrency.set(currency, new Map());
        }
        const latestPaymentYears = latestPaymentYearByCurrency.get(currency);
        latestPaymentYears.set(
          year,
          Math.max(latestPaymentYears.get(year) ?? dividend.year, dividend.year),
        );
      });

    const projections = {};
    for (const [currency, annualTotals] of annualTotalsByCurrency) {
      const observedYears = orderedHistoryYears.filter(
        (year) => annualTotals.get(year) > 0,
      );
      if (observedYears.length === 0) continue;

      const firstYear = observedYears[0];
      const baseYear = observedYears.at(-1);
      const firstAmount = annualTotals.get(firstYear);
      const baseAmount = annualTotals.get(baseYear);
      const averageAnnualIncrease =
        (baseAmount - firstAmount) / (baseYear - firstYear + 1);
      const averageGrowthRate = Math.max(
        -1,
        averageAnnualIncrease / baseAmount,
      );
      const basePaymentYear =
        latestPaymentYearByCurrency.get(currency).get(baseYear);

      forecastYears.forEach((year) => {
        const yearsForward = year - basePaymentYear;
        if (yearsForward <= 0) return;
        projections[year] ??= {};
        projections[year][currency] =
          baseAmount * (1 + averageGrowthRate) ** yearsForward;
      });
    }

    projectionsByStock.set(stock.symbol, projections);
  });

  return projectionsByStock;
}

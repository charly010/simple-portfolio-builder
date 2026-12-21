function getStockDividendMetrics(stock, historyYears) {
  const annualTotalsByCurrency = new Map();
  const latestPaymentYearByCurrency = new Map();

  stock.dividends
    .filter((dividend) => dividend.type === "normal")
    .forEach((dividend) => {
      const year = dividend.fiscalYear ?? dividend.year;
      if (!historyYears.includes(year)) return;

      const currency = dividend.currency ?? "EUR";
      if (!annualTotalsByCurrency.has(currency)) {
        annualTotalsByCurrency.set(currency, new Map());
        latestPaymentYearByCurrency.set(currency, new Map());
      }
      const annualTotals = annualTotalsByCurrency.get(currency);
      annualTotals.set(year, (annualTotals.get(year) ?? 0) + dividend.amount);
      const latestPaymentYears = latestPaymentYearByCurrency.get(currency);
      latestPaymentYears.set(
        year,
        Math.max(latestPaymentYears.get(year) ?? dividend.year, dividend.year),
      );
    });

  const metricsByCurrency = new Map();
  for (const [currency, annualTotals] of annualTotalsByCurrency) {
    const observedYears = historyYears.filter(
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

    metricsByCurrency.set(currency, {
      averageGrowthRate,
      baseAmount,
      basePaymentYear: latestPaymentYearByCurrency.get(currency).get(baseYear),
    });
  }

  return metricsByCurrency;
}

export function createAverageDividendIncreases(stocks, historyYears) {
  const orderedHistoryYears = [...historyYears].sort((a, b) => a - b);
  return new Map(
    stocks.map((stock) => [
      stock.symbol,
      Object.fromEntries(
        [...getStockDividendMetrics(stock, orderedHistoryYears)].map(
          ([currency, metrics]) => [currency, metrics.averageGrowthRate],
        ),
      ),
    ]),
  );
}

export function createDividendProjections(stocks, historyYears, forecastYears) {
  const projectionsByStock = new Map();
  const orderedHistoryYears = [...historyYears].sort((a, b) => a - b);

  stocks.forEach((stock) => {
    const projections = {};
    for (const [currency, metrics] of getStockDividendMetrics(
      stock,
      orderedHistoryYears,
    )) {
      forecastYears.forEach((year) => {
        const yearsForward = year - metrics.basePaymentYear;
        if (yearsForward <= 0) return;
        projections[year] ??= {};
        projections[year][currency] =
          metrics.baseAmount * (1 + metrics.averageGrowthRate) ** yearsForward;
      });
    }

    projectionsByStock.set(stock.symbol, projections);
  });

  return projectionsByStock;
}

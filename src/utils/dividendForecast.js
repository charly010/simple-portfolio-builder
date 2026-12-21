export function createDividendProjections(stocks, historyYears, forecastYears) {
  const projectionsByStock = new Map();
  const orderedHistoryYears = [...historyYears].sort((a, b) => a - b);

  stocks.forEach((stock) => {
    const annualTotalsByCurrency = new Map();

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
      });

    const projections = {};
    for (const [currency, annualTotals] of annualTotalsByCurrency) {
      const growthRates = [];
      for (let index = 1; index < orderedHistoryYears.length; index += 1) {
        const previousYear = orderedHistoryYears[index - 1];
        const currentYear = orderedHistoryYears[index];
        const previousAmount = annualTotals.get(previousYear);
        const currentAmount = annualTotals.get(currentYear);
        if (
          currentYear === previousYear + 1 &&
          previousAmount > 0 &&
          currentAmount > 0
        ) {
          growthRates.push(currentAmount / previousAmount - 1);
        }
      }

      const baseYear = [...orderedHistoryYears]
        .reverse()
        .find((year) => annualTotals.get(year) > 0);
      if (baseYear === undefined) continue;

      const baseAmount = annualTotals.get(baseYear);
      const averageGrowthRate =
        growthRates.length > 0
          ? growthRates.reduce((total, rate) => total + rate, 0) / growthRates.length
          : 0;

      forecastYears.forEach((year) => {
        projections[year] ??= {};
        projections[year][currency] =
          baseAmount * (1 + averageGrowthRate) ** (year - baseYear);
      });
    }

    projectionsByStock.set(stock.symbol, projections);
  });

  return projectionsByStock;
}

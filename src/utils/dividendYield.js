function sumDividendsByCurrency(dividends) {
  return dividends.reduce((totals, dividend) => {
    const currency = dividend.currency ?? "EUR";
    totals[currency] = (totals[currency] ?? 0) + dividend.amount;
    return totals;
  }, {});
}

export function getLatestAnnualDividendAmounts(dividends) {
  const normalDividends = dividends.filter(
    (dividend) => dividend.type !== "special",
  );
  const latestYear = Math.max(...normalDividends.map((dividend) => dividend.year));
  if (!Number.isFinite(latestYear)) return {};

  return sumDividendsByCurrency(
    normalDividends.filter((dividend) => dividend.year === latestYear),
  );
}

export function calculatePortfolioDividendYield(holdings, quantities) {
  let portfolioValue = 0;
  let annualDividends = 0;

  holdings.forEach((stock) => {
    const quantity = quantities[stock.symbol];
    if (
      typeof stock.price !== "number" ||
      !Number.isFinite(stock.price) ||
      stock.price <= 0 ||
      !Number.isFinite(quantity) ||
      quantity <= 0
    ) {
      return;
    }

    portfolioValue += stock.price * quantity;
    annualDividends +=
      Object.values(getLatestAnnualDividendAmounts(stock.dividends)).reduce(
        (total, amount) => total + amount,
        0,
      ) * quantity;
  });

  return portfolioValue > 0 ? annualDividends / portfolioValue : null;
}

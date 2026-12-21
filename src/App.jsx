import { useMemo, useState } from "react";
import stocks from "./data/stocks.json";
import { createDividendProjections } from "./utils/dividendForecast.js";

const currencyFormatters = new Map();
const getDisplayableDividends = (dividends) =>
  dividends.filter((dividend) => dividend.type !== "special");
const stocksWithDividends = stocks.filter(
  (stock) => getDisplayableDividends(stock.dividends).length > 0,
);
const dividendYears = [
  ...new Set(
    stocks.flatMap((stock) =>
      getDisplayableDividends(stock.dividends).map((entry) => entry.year),
    ),
  ),
].sort((a, b) => a - b);
const dividendFiscalYears = [
  ...new Set(
    stocks.flatMap((stock) =>
      getDisplayableDividends(stock.dividends).map(
        (entry) => entry.fiscalYear ?? entry.year,
      ),
    ),
  ),
].sort((a, b) => a - b);
const latestDividendYear = dividendYears.at(-1);
const forecastYears =
  latestDividendYear === undefined
    ? []
    : Array.from({ length: 5 }, (_, index) => latestDividendYear + index + 1);
const dividendHistoryYears = dividendFiscalYears
  .filter((year) => year < new Date().getFullYear())
  .slice(-5);

function formatCurrency(amount, currency = "EUR") {
  if (!currencyFormatters.has(currency)) {
    currencyFormatters.set(
      currency,
      new Intl.NumberFormat("fr-FR", {
        style: "currency",
        currency,
        maximumFractionDigits: 2,
      }),
    );
  }
  return currencyFormatters.get(currency).format(amount);
}

function sumDividendsByCurrency(dividends) {
  return dividends.reduce((totals, dividend) => {
    const currency = dividend.currency ?? "EUR";
    totals[currency] = (totals[currency] ?? 0) + dividend.amount;
    return totals;
  }, {});
}

const normalDividendProjections = createDividendProjections(
  stocks,
  dividendHistoryYears,
  forecastYears,
);

export default function App() {
  const [portfolio, setPortfolio] = useState({});
  const [quantityDrafts, setQuantityDrafts] = useState({});
  const holdings = useMemo(
    () => stocks.filter((stock) => portfolio[stock.symbol] > 0),
    [portfolio],
  );
  const pricedHoldings = holdings.filter((stock) => typeof stock.price === "number");
  const unpricedHoldings = holdings.filter((stock) => typeof stock.price !== "number");
  const totalShares = holdings.reduce(
    (total, stock) => total + portfolio[stock.symbol],
    0,
  );
  const portfolioValue = pricedHoldings.reduce(
    (total, stock) => total + stock.price * portfolio[stock.symbol],
    0,
  );
  const highestHoldingValue = Math.max(
    1,
    ...pricedHoldings.map((stock) => stock.price * portfolio[stock.symbol]),
  );
  const dividendForYear = (year) =>
    sumDividendsByCurrency(
      holdings.flatMap((stock) =>
        getDisplayableDividends(stock.dividends)
          .filter((entry) => entry.year === year)
          .map((entry) => ({
            ...entry,
            amount: entry.amount * portfolio[stock.symbol],
          })),
      ),
    );
  const forecastDividendForYear = (year) =>
    holdings.reduce((totals, stock) => {
      const projectedAmounts = normalDividendProjections.get(stock.symbol)?.[year] ?? {};
      Object.entries(projectedAmounts).forEach(([currency, amount]) => {
        totals[currency] =
          (totals[currency] ?? 0) + amount * portfolio[stock.symbol];
      });
      return totals;
    }, {});

  function updateQuantity(symbol, getQuantity) {
    setPortfolio((current) => {
      const quantity = Math.max(0, getQuantity(current[symbol] ?? 0));
      const next = { ...current };
      if (quantity === 0) {
        delete next[symbol];
      } else {
        next[symbol] = quantity;
      }
      return next;
    });
  }

  function changeQuantity(symbol, change) {
    updateQuantity(symbol, (quantity) => quantity + change);
    setQuantityDrafts((current) => {
      const next = { ...current };
      delete next[symbol];
      return next;
    });
  }

  function handleQuantityInput(symbol, value) {
    setQuantityDrafts((current) => ({ ...current, [symbol]: value }));
    const quantity = Number(value);
    if (value !== "" && Number.isSafeInteger(quantity) && quantity >= 0) {
      updateQuantity(symbol, () => quantity);
    }
  }

  function finishQuantityInput(symbol) {
    setQuantityDrafts((current) => {
      const next = { ...current };
      delete next[symbol];
      return next;
    });
  }

  function renderQuantityInput(stock, quantity) {
    return (
      <input
        aria-label={`Quantité d’actions ${stock.name}`}
        type="number"
        min="0"
        step="1"
        inputMode="numeric"
        value={quantityDrafts[stock.symbol] ?? quantity}
        onChange={(event) => handleQuantityInput(stock.symbol, event.target.value)}
        onBlur={() => finishQuantityInput(stock.symbol)}
      />
    );
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="Accueil — Mon portefeuille">
          <span className="brand-mark">P.</span>
          <span>portefeuille<span className="brand-accent">.</span></span>
        </a>
        <span className="market-pill"><span /> Simulation CAC 40</span>
      </header>

      <section className="market-section" aria-labelledby="market-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">À VOUS DE COMPOSER</p>
            <h1 id="market-title">Le marché, à portée de main.</h1>
            <p className="section-description">
              Ajoutez des actions à votre portefeuille. Chaque ligne compte.
            </p>
          </div>
          <div className="stock-count"><strong>{stocksWithDividends.length}</strong><span>valeurs<br />françaises</span></div>
        </div>

        <div className="stock-grid">
          {stocksWithDividends.map((stock) => {
            const quantity = portfolio[stock.symbol] ?? 0;
            const hasPrice = typeof stock.price === "number";
            const latestDividends = sumDividendsByCurrency(
              getDisplayableDividends(stock.dividends).filter(
                (entry) => entry.year === latestDividendYear,
              ),
            );
            const latestDividendText = Object.entries(latestDividends)
              .map(([currency, amount]) => formatCurrency(amount, currency))
              .join(" · ") || formatCurrency(0);
            return (
              <article className={`stock-card ${quantity ? "is-selected" : ""}`} key={stock.symbol}>
                <div className="stock-card-top">
                  <span className="ticker">{stock.symbol.trim()}</span>
                  {quantity > 0 && <span className="selected-dot" aria-label="Dans le portefeuille" />}
                </div>
                <h2>{stock.name}</h2>
                <div className="stock-card-bottom">
                  <div>
                    <strong className={hasPrice ? "" : "stock-price-unavailable"}>
                      {hasPrice ? formatCurrency(stock.price) : "Cours indisponible"}
                    </strong>
                    <span className="stock-dividend">Div. {latestDividendText} / action</span>
                  </div>
                  <div className="quantity-control" aria-label={`${stock.name}, quantité ${quantity}`}>
                    <button
                      type="button"
                      onClick={() => changeQuantity(stock.symbol, -1)}
                      disabled={quantity === 0}
                      aria-label={`Retirer une action ${stock.name}`}
                    >−</button>
                    {renderQuantityInput(stock, quantity)}
                    <button
                      type="button"
                      onClick={() => changeQuantity(stock.symbol, 1)}
                      aria-label={`Ajouter une action ${stock.name}`}
                    >+</button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="portfolio-section" aria-labelledby="portfolio-title">
        <div className="portfolio-inner">
          <div className="portfolio-heading">
            <div>
              <p className="eyebrow">VOTRE SÉLECTION</p>
              <h2 id="portfolio-title">Mon portefeuille<span className="brand-accent">.</span></h2>
              <p className="portfolio-hint">
                {totalShares} action{totalShares > 1 ? "s" : ""} · {holdings.length} ligne{holdings.length > 1 ? "s" : ""}
              </p>
            </div>
            <div className="portfolio-total">
              <span>
                {unpricedHoldings.length > 0
                  ? "Valeur estimée (cours disponibles)"
                  : "Valeur totale estimée"}
              </span>
              <strong>
                {pricedHoldings.length > 0 ? formatCurrency(portfolioValue) : "—"}
              </strong>
            </div>
          </div>

          {holdings.length === 0 ? (
            <div className="empty-portfolio">
              <span className="empty-icon">＋</span>
              <p>Votre portefeuille commence ici.</p>
              <span>Utilisez les boutons + ou saisissez la quantité souhaitée sur une action.</span>
            </div>
          ) : (
            <div className="holdings-list">
              {holdings.map((stock) => {
                const quantity = portfolio[stock.symbol];
                const hasPrice = typeof stock.price === "number";
                const holdingValue = hasPrice ? stock.price * quantity : null;
                const share = hasPrice ? holdingValue / highestHoldingValue : 0;
                return (
                  <article
                    className="holding-row"
                    key={stock.symbol}
                    style={{ minHeight: `${48 + share * 48}px` }}
                  >
                    <div className="holding-info">
                      <span className="holding-symbol">{stock.symbol.trim()}</span>
                      <span className="holding-name">{stock.name}</span>
                    </div>
                    <div className="weight-track" aria-label={`${quantity} action${quantity > 1 ? "s" : ""}`}>
                      {hasPrice && <span style={{ width: `${Math.max(14, share * 100)}%` }} />}
                    </div>
                    <span className="holding-quantity">{quantity} act.</span>
                    <strong className="holding-value">
                      {hasPrice ? formatCurrency(holdingValue) : "Cours indisponible"}
                    </strong>
                    <div className="quantity-control compact" aria-label={`Modifier la quantité de ${stock.name}`}>
                      <button type="button" onClick={() => changeQuantity(stock.symbol, -1)} aria-label={`Retirer une action ${stock.name}`}>−</button>
                      <button type="button" onClick={() => changeQuantity(stock.symbol, 1)} aria-label={`Ajouter une action ${stock.name}`}>+</button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          <div className="dividend-panel">
            <div className="dividend-intro">
              <span className="dividend-icon">↗</span>
              <div>
                <h3>Dividendes par année</h3>
                <p>Montant annuel estimé, à portefeuille constant</p>
              </div>
            </div>
            <div className="forecast-grid">
              {dividendYears.map((year) => {
                const totals = Object.entries(dividendForYear(year));
                return (
                  <div className="forecast-year" key={year}>
                    <span>{year}</span>
                    {totals.length > 0 ? (
                      totals.map(([currency, amount]) => (
                        <strong key={currency}>{formatCurrency(amount, currency)}</strong>
                      ))
                    ) : (
                      <strong>{formatCurrency(0)}</strong>
                    )}
                  </div>
                );
              })}
            </div>
            <p className="disclaimer">
              Simulation indicative basée sur des prix et dividendes fictifs. Ces montants ne sont pas des prévisions financières.
            </p>
          </div>

          <div className="dividend-panel">
            <div className="dividend-intro">
              <span className="dividend-icon">↗</span>
              <div>
                <h3>Prévisions de dividendes</h3>
                <p>Projection annuelle à portefeuille constant</p>
              </div>
            </div>
            <div className="forecast-grid">
              {forecastYears.map((year) => {
                const totals = Object.entries(forecastDividendForYear(year));
                return (
                  <div className="forecast-year" key={year}>
                    <span>{year}</span>
                    {totals.length > 0 ? (
                      totals.map(([currency, amount]) => (
                        <strong key={currency}>{formatCurrency(amount, currency)}</strong>
                      ))
                    ) : (
                      <strong>{formatCurrency(0)}</strong>
                    )}
                  </div>
                );
              })}
            </div>
            <p className="disclaimer">
              Estimation basée sur l’augmentation annuelle moyenne des dividendes normaux sur les cinq derniers exercices complets, rapportée au montant le plus récent. Les versements sont regroupés par exercice fiscal; les dividendes spéciaux sont exclus.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}

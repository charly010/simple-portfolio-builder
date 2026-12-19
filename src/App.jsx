import { useMemo, useState } from "react";
import stocks from "./data/stocks.json";

const euro = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 2,
});

const dividendYears = [2026, 2025, 2024, 2023, 2022];

export default function App() {
  const [portfolio, setPortfolio] = useState({});
  const holdings = useMemo(
    () => stocks.filter((stock) => portfolio[stock.symbol] > 0),
    [portfolio],
  );
  const totalShares = holdings.reduce(
    (total, stock) => total + portfolio[stock.symbol],
    0,
  );
  const portfolioValue = holdings.reduce(
    (total, stock) => total + stock.price * portfolio[stock.symbol],
    0,
  );
  const highestHoldingValue = Math.max(
    1,
    ...holdings.map((stock) => stock.price * portfolio[stock.symbol]),
  );
  const dividendForYear = (year) =>
    holdings.reduce((total, stock) => {
      const dividend = stock.dividends.find((entry) => entry.year === year);
      return total + (dividend?.amount ?? 0) * portfolio[stock.symbol];
    }, 0);

  function changeQuantity(symbol, change) {
    setPortfolio((current) => {
      const quantity = Math.max(0, (current[symbol] ?? 0) + change);
      const next = { ...current };
      if (quantity === 0) {
        delete next[symbol];
      } else {
        next[symbol] = quantity;
      }
      return next;
    });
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
          <div className="stock-count"><strong>40</strong><span>valeurs<br />françaises</span></div>
        </div>

        <div className="stock-grid">
          {stocks.map((stock) => {
            const quantity = portfolio[stock.symbol] ?? 0;
            const latestDividend = stock.dividends.find((entry) => entry.year === 2026);
            return (
              <article className={`stock-card ${quantity ? "is-selected" : ""}`} key={stock.symbol}>
                <div className="stock-card-top">
                  <span className="ticker">{stock.symbol.trim()}</span>
                  {quantity > 0 && <span className="selected-dot" aria-label="Dans le portefeuille" />}
                </div>
                <h2>{stock.name}</h2>
                <div className="stock-card-bottom">
                  <div>
                    <strong>{euro.format(stock.price)}</strong>
                    <span className="stock-dividend">Div. {euro.format(latestDividend?.amount ?? 0)} / action</span>
                  </div>
                  <div className="quantity-control" aria-label={`${stock.name}, quantité ${quantity}`}>
                    <button
                      type="button"
                      onClick={() => changeQuantity(stock.symbol, -1)}
                      disabled={quantity === 0}
                      aria-label={`Retirer une action ${stock.name}`}
                    >−</button>
                    <span>{quantity}</span>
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
              <span>Valeur totale estimée</span>
              <strong>{euro.format(portfolioValue)}</strong>
            </div>
          </div>

          {holdings.length === 0 ? (
            <div className="empty-portfolio">
              <span className="empty-icon">＋</span>
              <p>Votre portefeuille commence ici.</p>
              <span>Utilisez les boutons + sur les actions pour les ajouter.</span>
            </div>
          ) : (
            <div className="holdings-list">
              {holdings.map((stock) => {
                const quantity = portfolio[stock.symbol];
                const holdingValue = stock.price * quantity;
                const share = holdingValue / highestHoldingValue;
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
                      <span style={{ width: `${Math.max(14, share * 100)}%` }} />
                    </div>
                    <span className="holding-quantity">{quantity} act.</span>
                    <strong className="holding-value">{euro.format(holdingValue)}</strong>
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
              {dividendYears.map((year) => (
                <div className="forecast-year" key={year}>
                  <span>{year}</span>
                  <strong>{euro.format(dividendForYear(year))}</strong>
                </div>
              ))}
            </div>
            <p className="disclaimer">
              Simulation indicative basée sur des prix et dividendes fictifs. Ces montants ne sont pas des prévisions financières.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}

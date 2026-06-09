import { useState, useEffect, useRef } from 'react';
import { MOCK_STOCKS, SHOCK_SCENARIOS } from '../data/mockData';

const API_BASE = "http://localhost:5000/api";

export function useMarketSimulation() {
  const [stocks, setStocks] = useState(MOCK_STOCKS.map(s => ({ 
    ...s, 
    currentPrice: s.initialPrice,
    currentValue: 100000 * (s.weight / 100),
    percentChange: 0
  })));
  const [currentShock, setCurrentShock] = useState(SHOCK_SCENARIOS.NONE);
  const [portfolioValue, setPortfolioValue] = useState(0);
  const [history, setHistory] = useState([]);
  const [time, setTime] = useState(0);

  const initialPortfolioValue = useRef(0);
  
  // Database sync state
  const [dbPortfolio, setDbPortfolio] = useState(null); // { balance: cash, holdings: [...] }

  // Fetch SQLite portfolio state
  const syncPortfolio = async () => {
    try {
      const res = await fetch(`${API_BASE}/portfolio`);
      const data = await res.json();
      if (data.success) {
        setDbPortfolio({
          balance: data.balance,
          holdings: data.holdings
        });
      }
    } catch (err) {
      console.log("Backend offline or unreachable. Defaulting to mock static portfolio weights.");
    }
  };

  // Sync portfolio on mount
  useEffect(() => {
    syncPortfolio();
  }, []);

  // Set initial portfolio values
  useEffect(() => {
    let initial = 0;
    if (dbPortfolio) {
      // Balance + value of holdings at initial stock prices
      const holdingsVal = dbPortfolio.holdings.reduce((sum, h) => {
        const stockInfo = stocks.find(s => s.id === h.symbol);
        const price = stockInfo ? stockInfo.initialPrice : h.average_cost;
        return sum + (h.shares * price);
      }, 0);
      initial = dbPortfolio.balance + holdingsVal;
    } else {
      // Mock portfolio value = $100k
      initial = stocks.reduce((acc, stock) => {
        const value = (100000 * (stock.weight / 100));
        return acc + value;
      }, 0);
    }
    initialPortfolioValue.current = initial;
    setPortfolioValue(initial);
    setHistory([{ time: 0, value: initial }]);
  }, [dbPortfolio]);

  useEffect(() => {
    const tickInterval = setInterval(() => {
      setTime(t => t + 1);
      
      setStocks(prevStocks => {
        let newPortfolioValue = 0;
        
        // Compute updated stock price and simulated value
        const updatedStocks = prevStocks.map(stock => {
          // Base random walk
          const rand = (Math.random() - 0.5) * 2; // -1 to 1
          
          // Apply shock multipliers
          const volMultiplier = currentShock.volatilityMultiplier;
          const sectorImpact = currentShock.sectorImpacts[stock.sector] || 0;
          const drift = currentShock.drift + sectorImpact;
          
          const changePercent = drift + (rand * stock.volatility * volMultiplier * 0.05); // pseudo daily change
          const newPrice = stock.currentPrice * (1 + changePercent);
          
          // Re-calculate mock asset value: initial shares * new price
          const initialShares = (100000 * (stock.weight / 100)) / stock.initialPrice;
          const currentValue = initialShares * newPrice;
          
          return {
            ...stock,
            currentPrice: Math.max(0.01, newPrice),
            currentValue,
            percentChange: ((newPrice - stock.initialPrice) / stock.initialPrice) * 100
          };
        });

        // Calculate total portfolio value (either sync'd with database or fallback mock weights)
        if (dbPortfolio) {
          const holdingsVal = dbPortfolio.holdings.reduce((sum, h) => {
            const liveStock = updatedStocks.find(s => s.id === h.symbol);
            const price = liveStock ? liveStock.currentPrice : h.average_cost;
            return sum + (h.shares * price);
          }, 0);
          newPortfolioValue = dbPortfolio.balance + holdingsVal;
        } else {
          // Fallback mock portfolio value sum
          newPortfolioValue = updatedStocks.reduce((sum, s) => sum + s.currentValue, 0);
        }
        
        setPortfolioValue(newPortfolioValue);
        setHistory(prev => {
          const newHist = [...prev, { time: time + 1, value: newPortfolioValue }];
          if (newHist.length > 50) newHist.shift(); // Keep last 50 points
          return newHist;
        });

        return updatedStocks;
      });
    }, 1000); // 1 second tick

    return () => clearInterval(tickInterval);
  }, [currentShock, time, dbPortfolio]);

  return { 
    stocks, 
    currentShock, 
    setCurrentShock, 
    portfolioValue, 
    history, 
    time, 
    initialPortfolioValue: initialPortfolioValue.current,
    syncPortfolio // Exposed to force-update portfolio on trades
  };
}

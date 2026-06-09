import { useState, useEffect, useRef } from 'react';
import { MOCK_STOCKS, SHOCK_SCENARIOS } from '../data/mockData';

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

  useEffect(() => {
    // Calculate initial portfolio
    const initial = stocks.reduce((acc, stock) => {
      // Assuming weight is % of 100k, initial quantity = (100000 * weight/100) / initialPrice
      const value = (100000 * (stock.weight / 100));
      return acc + value;
    }, 0);
    initialPortfolioValue.current = initial;
    setPortfolioValue(initial);
    setHistory([{ time: 0, value: initial }]);
  }, []);

  useEffect(() => {
    const tickInterval = setInterval(() => {
      setTime(t => t + 1);
      
      setStocks(prevStocks => {
        let newPortfolioValue = 0;
        const updatedStocks = prevStocks.map(stock => {
          // Base random walk
          const rand = (Math.random() - 0.5) * 2; // -1 to 1
          
          // Apply shock multipliers
          const volMultiplier = currentShock.volatilityMultiplier;
          const sectorImpact = currentShock.sectorImpacts[stock.sector] || 0;
          const drift = currentShock.drift + sectorImpact;
          
          const changePercent = drift + (rand * stock.volatility * volMultiplier * 0.05); // pseudo daily change
          const newPrice = stock.currentPrice * (1 + changePercent);
          
          // Re-calculate value: initial shares * new price
          const initialShares = (100000 * (stock.weight / 100)) / stock.initialPrice;
          const currentValue = initialShares * newPrice;
          newPortfolioValue += currentValue;
          
          return {
            ...stock,
            currentPrice: Math.max(0.01, newPrice),
            currentValue,
            percentChange: ((newPrice - stock.initialPrice) / stock.initialPrice) * 100
          };
        });
        
        setPortfolioValue(newPortfolioValue);
        setHistory(prev => {
          const newHist = [...prev, { time: time + 1, value: newPortfolioValue }];
          if (newHist.length > 50) newHist.shift(); // Keep last 50 points
          return newHist;
        });

        return updatedStocks;
      });
    }, 1000); // 1 second real-time tick matches 1 "day" of drift

    return () => clearInterval(tickInterval);
  }, [currentShock, time]);

  return { stocks, currentShock, setCurrentShock, portfolioValue, history, time, initialPortfolioValue: initialPortfolioValue.current };
}

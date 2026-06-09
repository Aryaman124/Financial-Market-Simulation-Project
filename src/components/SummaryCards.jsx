import React from 'react';
import { TrendingUp, TrendingDown, AlertTriangle, Activity } from 'lucide-react';

export function SummaryCards({ portfolioValue, history, stocks, initialPortfolioValue }) {
  const percentChange = initialPortfolioValue 
    ? ((portfolioValue - initialPortfolioValue) / initialPortfolioValue) * 100 
    : 0;
  
  const isPositive = percentChange >= 0;

  // Calculate drawdown (from peak)
  let peak = initialPortfolioValue;
  let maxDrawdown = 0;
  history.forEach(point => {
    if (point.value > peak) peak = point.value;
    const drawdown = (peak - point.value) / peak * 100;
    if (drawdown > maxDrawdown) maxDrawdown = drawdown;
  });

  // Worst asset
  const worstStock = [...stocks].sort((a, b) => (a.percentChange || 0) - (b.percentChange || 0))[0];

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', width: '100%' }}>
      <div className="glass-panel">
        <div className="metric-label" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Activity size={16} /> Portfolio Value
        </div>
        <div className="metric-value">
          ${portfolioValue.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
        </div>
        <div className={isPositive ? 'text-positive' : 'text-negative'} style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontWeight: 600 }}>
          {isPositive ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
          {Math.abs(percentChange).toFixed(2)}%
        </div>
      </div>

      <div className="glass-panel">
        <div className="metric-label" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <AlertTriangle size={16} /> Peak Drawdown
        </div>
        <div className="metric-value text-negative">
          -{maxDrawdown.toFixed(2)}%
        </div>
        <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
          From highest point
        </div>
      </div>

      <div className="glass-panel">
        <div className="metric-label">Worst Asset</div>
        <div className="metric-value">
          {worstStock?.id || '--'}
        </div>
        <div className="text-negative">
          {worstStock ? `${(worstStock.percentChange || 0).toFixed(2)}%` : '0.00%'}
        </div>
      </div>
    </div>
  );
}

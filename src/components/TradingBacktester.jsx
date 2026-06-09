import React, { useState, useEffect } from 'react';
import Plot from 'react-plotly.js';
import { ShoppingBag, TrendingUp, TrendingDown, DollarSign, LineChart, History, AlertCircle, CheckCircle2 } from 'lucide-react';

const API_BASE = "http://localhost:5000/api";

export function TradingBacktester({ stocks, onTradeExecuted }) {
  // Trading state
  const [selectedStockId, setSelectedStockId] = useState(stocks[0]?.id || 'AAPL');
  const [tradeAction, setTradeAction] = useState('BUY');
  const [sharesInput, setSharesInput] = useState('10');
  const [tradeMessage, setTradeMessage] = useState(null);
  
  // Portfolio state
  const [cashBalance, setCashBalance] = useState(100000);
  const [holdings, setHoldings] = useState([]);
  const [tradeLog, setTradeLog] = useState([]);
  
  // Backtest state
  const [backtestSymbol, setBacktestSymbol] = useState('AAPL');
  const [shortWindow, setShortWindow] = useState('5');
  const [longWindow, setLongWindow] = useState('20');
  const [apiKey, setApiKey] = useState('');
  const [backtestResult, setBacktestResult] = useState(null);
  const [backtestLoading, setBacktestLoading] = useState(false);
  const [backtestError, setBacktestError] = useState(null);

  // Fetch portfolio and balance
  const fetchPortfolio = async () => {
    try {
      const res = await fetch(`${API_BASE}/portfolio`);
      const data = await res.json();
      if (data.success) {
        setCashBalance(data.balance);
        setHoldings(data.holdings);
      }
    } catch (err) {
      console.error("Failed to fetch portfolio:", err);
    }
  };

  // Fetch trade log
  const fetchTradeLog = async () => {
    try {
      const res = await fetch(`${API_BASE}/trades`);
      const data = await res.json();
      if (data.success) {
        setTradeLog(data.trades);
      }
    } catch (err) {
      console.error("Failed to fetch trade log:", err);
    }
  };

  useEffect(() => {
    fetchPortfolio();
    fetchTradeLog();
  }, []);

  const selectedStock = stocks.find(s => s.id === selectedStockId) || stocks[0];
  const currentPrice = selectedStock ? selectedStock.currentPrice : 0;

  // Execute trade
  const handleExecuteTrade = async (e) => {
    e.preventDefault();
    setTradeMessage(null);
    
    if (!currentPrice || currentPrice <= 0) {
      setTradeMessage({ type: 'error', text: 'Invalid stock price. Wait for simulation tick.' });
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/trade`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          symbol: selectedStockId,
          action: tradeAction,
          shares: parseFloat(sharesInput),
          price: currentPrice
        })
      });
      const data = await res.json();
      if (data.success) {
        setTradeMessage({ type: 'success', text: data.message });
        fetchPortfolio();
        fetchTradeLog();
        if (onTradeExecuted) onTradeExecuted();
      } else {
        setTradeMessage({ type: 'error', text: data.message });
      }
    } catch (err) {
      setTradeMessage({ type: 'error', text: 'Could not connect to backend server. Make sure Python Flask app is running.' });
    }
  };

  // Run backtest
  const handleRunBacktest = async (e) => {
    e.preventDefault();
    setBacktestLoading(true);
    setBacktestError(null);
    setBacktestResult(null);

    try {
      const res = await fetch(`${API_BASE}/backtest`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          symbol: backtestSymbol,
          short_window: parseInt(shortWindow),
          long_window: parseInt(longWindow),
          apikey: apiKey || undefined
        })
      });
      const data = await res.json();
      if (data.success) {
        setBacktestResult(data);
      } else {
        setBacktestError(data.message);
      }
    } catch (err) {
      setBacktestError('Could not run backtest. Ensure backend server is running.');
    } finally {
      setBacktestLoading(false);
    }
  };

  // Calculate current value of owned portfolio
  const getHoldingsValue = () => {
    return holdings.reduce((sum, h) => {
      const liveStock = stocks.find(s => s.id === h.symbol);
      const price = liveStock ? liveStock.currentPrice : h.average_cost;
      return sum + (h.shares * price);
    }, 0);
  };

  const totalPortfolioValue = cashBalance + getHoldingsValue();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', height: '100%' }}>
      {/* Top row: Portfolio Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
        <div className="glass-panel">
          <div className="metric-label" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <DollarSign size={16} /> Total Account Value
          </div>
          <div className="metric-value">
            ${totalPortfolioValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            Cash + Live Holdings Value
          </div>
        </div>

        <div className="glass-panel">
          <div className="metric-label" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ShoppingBag size={16} /> Cash Balance
          </div>
          <div className="metric-value">
            ${cashBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            Available for trade
          </div>
        </div>

        <div className="glass-panel">
          <div className="metric-label" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <LineChart size={16} /> Active Holdings Value
          </div>
          <div className="metric-value" style={{ color: 'var(--accent-primary)' }}>
            ${getHoldingsValue().toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            {holdings.length} Positions held
          </div>
        </div>
      </div>

      {/* Second row: Trading & Portfolio details */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: '1.5rem' }}>
        {/* Trading Panel */}
        <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <h3 className="metric-label" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ShoppingBag size={18} /> Execute Trade (SQLite Sync)
          </h3>
          
          <form onSubmit={handleExecuteTrade} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Select Asset</label>
              <select 
                value={selectedStockId} 
                onChange={(e) => setSelectedStockId(e.target.value)}
                style={{
                  padding: '0.5rem',
                  borderRadius: '6px',
                  background: 'rgba(30, 41, 59, 0.9)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-main)',
                  outline: 'none'
                }}
              >
                {stocks.map(s => (
                  <option key={s.id} value={s.id}>{s.id} - {s.label} (${s.currentPrice.toFixed(2)})</option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', gap: '1rem' }}>
              <button 
                type="button" 
                onClick={() => setTradeAction('BUY')} 
                style={{
                  flex: 1,
                  padding: '0.5rem',
                  borderRadius: '6px',
                  border: '1px solid',
                  borderColor: tradeAction === 'BUY' ? 'var(--accent-positive)' : 'var(--border-color)',
                  background: tradeAction === 'BUY' ? 'rgba(16, 185, 129, 0.2)' : 'transparent',
                  color: tradeAction === 'BUY' ? 'var(--accent-positive)' : 'var(--text-muted)',
                  cursor: 'pointer',
                  fontWeight: 600
                }}
              >
                BUY
              </button>
              <button 
                type="button" 
                onClick={() => setTradeAction('SELL')} 
                style={{
                  flex: 1,
                  padding: '0.5rem',
                  borderRadius: '6px',
                  border: '1px solid',
                  borderColor: tradeAction === 'SELL' ? 'var(--accent-negative)' : 'var(--border-color)',
                  background: tradeAction === 'SELL' ? 'rgba(239, 68, 68, 0.2)' : 'transparent',
                  color: tradeAction === 'SELL' ? 'var(--accent-negative)' : 'var(--text-muted)',
                  cursor: 'pointer',
                  fontWeight: 600
                }}
              >
                SELL
              </button>
            </div>

            <div style={{ display: 'flex', gap: '1rem' }}>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Shares</label>
                <input 
                  type="number" 
                  min="0.01" 
                  step="any"
                  value={sharesInput}
                  onChange={(e) => setSharesInput(e.target.value)}
                  style={{
                    padding: '0.5rem',
                    borderRadius: '6px',
                    background: 'rgba(30, 41, 59, 0.9)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-main)',
                    outline: 'none'
                  }}
                />
              </div>

              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Est. Price</label>
                <div style={{ padding: '0.5rem', background: 'rgba(255,255,255,0.05)', borderRadius: '6px', border: '1px solid var(--border-color)', fontWeight: 600 }}>
                  ${currentPrice.toFixed(2)}
                </div>
              </div>
            </div>

            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Est. Total: <strong style={{ color: 'var(--text-main)' }}>${(parseFloat(sharesInput || 0) * currentPrice).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
            </div>

            <button 
              type="submit" 
              className="shock-btn active"
              style={{ padding: '0.75rem', fontSize: '0.95rem', background: tradeAction === 'BUY' ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)', borderColor: tradeAction === 'BUY' ? 'var(--accent-positive)' : 'var(--accent-negative)' }}
            >
              Confirm {tradeAction} Trade
            </button>
          </form>

          {/* Trade Success/Error Feedback */}
          {tradeMessage && (
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '0.5rem', 
              padding: '0.75rem', 
              borderRadius: '6px', 
              fontSize: '0.85rem',
              backgroundColor: tradeMessage.type === 'success' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
              border: tradeMessage.type === 'success' ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid rgba(239, 68, 68, 0.3)',
              color: tradeMessage.type === 'success' ? '#A7F3D0' : '#FECACA',
              marginTop: '0.5rem'
            }}>
              {tradeMessage.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
              {tradeMessage.text}
            </div>
          )}
        </div>

        {/* Portfolio Holdings */}
        <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <h3 className="metric-label" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <History size={18} /> Active Portfolio Positions
          </h3>
          
          <div style={{ flex: 1, overflowY: 'auto', maxHeight: '280px' }}>
            {holdings.length === 0 ? (
              <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                No active holdings. Construct your portfolio using the trade panel above.
              </div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)', textAlign: 'left' }}>
                    <th style={{ padding: '0.5rem 0' }}>Symbol</th>
                    <th>Shares</th>
                    <th>Avg Cost</th>
                    <th>Live Price</th>
                    <th>Market Value</th>
                    <th style={{ textAlign: 'right' }}>P/L (%)</th>
                  </tr>
                </thead>
                <tbody>
                  {holdings.map((h) => {
                    const liveStock = stocks.find(s => s.id === h.symbol);
                    const livePrice = liveStock ? liveStock.currentPrice : h.average_cost;
                    const currentValue = h.shares * livePrice;
                    const totalCost = h.shares * h.average_cost;
                    const profitLossPercent = ((livePrice - h.average_cost) / h.average_cost) * 100;
                    const isPLPositive = profitLossPercent >= 0;

                    return (
                      <tr key={h.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                        <td style={{ padding: '0.65rem 0', fontWeight: 'bold' }}>{h.symbol}</td>
                        <td>{h.shares.toFixed(2)}</td>
                        <td>${h.average_cost.toFixed(2)}</td>
                        <td>${livePrice.toFixed(2)}</td>
                        <td>${currentValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                        <td style={{ textAlign: 'right', fontWeight: 600 }} className={isPLPositive ? 'text-positive' : 'text-negative'}>
                          {isPLPositive ? '+' : ''}{profitLossPercent.toFixed(2)}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* Third row: Backtester Panel */}
      <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 className="metric-label" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <LineChart size={18} /> Algorithmic SMA Crossover Backtester (Alpha Vantage)
          </h3>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            Uses real time series daily data or auto-generated fallback simulation.
          </span>
        </div>

        <form onSubmit={handleRunBacktest} style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'flex-end' }}>
          <div style={{ flex: 1, minWidth: '100px', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Ticker Symbol</label>
            <input 
              type="text" 
              value={backtestSymbol} 
              onChange={(e) => setBacktestSymbol(e.target.value)}
              placeholder="e.g. AAPL"
              style={{
                padding: '0.5rem',
                borderRadius: '6px',
                background: 'rgba(30, 41, 59, 0.9)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-main)',
                outline: 'none',
                textTransform: 'uppercase'
              }}
            />
          </div>

          <div style={{ width: '80px', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Short SMA</label>
            <input 
              type="number" 
              value={shortWindow} 
              onChange={(e) => setShortWindow(e.target.value)}
              style={{
                padding: '0.5rem',
                borderRadius: '6px',
                background: 'rgba(30, 41, 59, 0.9)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-main)',
                outline: 'none'
              }}
            />
          </div>

          <div style={{ width: '80px', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Long SMA</label>
            <input 
              type="number" 
              value={longWindow} 
              onChange={(e) => setLongWindow(e.target.value)}
              style={{
                padding: '0.5rem',
                borderRadius: '6px',
                background: 'rgba(30, 41, 59, 0.9)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-main)',
                outline: 'none'
              }}
            />
          </div>

          <div style={{ flex: 1.5, minWidth: '150px', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Alpha Vantage API Key (Optional)</label>
            <input 
              type="password" 
              value={apiKey} 
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Falls back to mock daily walk"
              style={{
                padding: '0.5rem',
                borderRadius: '6px',
                background: 'rgba(30, 41, 59, 0.9)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-main)',
                outline: 'none'
              }}
            />
          </div>

          <button 
            type="submit" 
            className="shock-btn active"
            disabled={backtestLoading}
            style={{ width: 'auto', padding: '0.55rem 1.5rem', height: '38px', whiteSpace: 'nowrap' }}
          >
            {backtestLoading ? 'Calculating...' : 'Run Backtest'}
          </button>
        </form>

        {backtestError && (
          <div style={{ color: 'var(--accent-negative)', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertCircle size={16} /> {backtestError}
          </div>
        )}

        {backtestResult && (
          <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '1.5rem', marginTop: '0.5rem' }}>
            {/* Chart */}
            <div style={{ height: '350px', background: 'rgba(0,0,0,0.15)', borderRadius: '8px', border: '1px solid var(--border-color)', overflow: 'hidden' }}>
              <Plot
                data={[
                  {
                    x: backtestResult.history.map(h => h.date),
                    y: backtestResult.history.map(h => h.price),
                    type: 'scatter',
                    mode: 'lines',
                    name: 'Close Price',
                    line: { color: '#E2E8F0', width: 2 }
                  },
                  {
                    x: backtestResult.history.map(h => h.date),
                    y: backtestResult.history.map(h => h.sma_short),
                    type: 'scatter',
                    mode: 'lines',
                    name: `SMA ${shortWindow}`,
                    line: { color: '#3B82F6', width: 1.5, dash: 'dot' }
                  },
                  {
                    x: backtestResult.history.map(h => h.date),
                    y: backtestResult.history.map(h => h.sma_long),
                    type: 'scatter',
                    mode: 'lines',
                    name: `SMA ${longWindow}`,
                    line: { color: '#F59E0B', width: 1.5, dash: 'dash' }
                  },
                  {
                    x: backtestResult.buy_signals.map(s => s.date),
                    y: backtestResult.buy_signals.map(s => s.close),
                    type: 'scatter',
                    mode: 'markers',
                    name: 'BUY Signal',
                    marker: { color: '#10B981', size: 10, symbol: 'triangle-up' }
                  },
                  {
                    x: backtestResult.sell_signals.map(s => s.date),
                    y: backtestResult.sell_signals.map(s => s.close),
                    type: 'scatter',
                    mode: 'markers',
                    name: 'SELL Signal',
                    marker: { color: '#EF4444', size: 10, symbol: 'triangle-down' }
                  }
                ]}
                layout={{
                  paper_bgcolor: 'transparent',
                  plot_bgcolor: 'transparent',
                  font: { color: '#94A3B8', family: "'Inter', sans-serif" },
                  margin: { t: 20, r: 10, l: 40, b: 35 },
                  autosize: true,
                  xaxis: { gridcolor: 'rgba(255,255,255,0.03)', showline: false },
                  yaxis: { gridcolor: 'rgba(255,255,255,0.05)', showline: false },
                  legend: { orientation: 'h', y: -0.2 }
                }}
                useResizeHandler={true}
                style={{ width: '100%', height: '100%' }}
                config={{ displayModeBar: false }}
              />
            </div>

            {/* Strategy Comparison Results */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="glass-panel" style={{ padding: '0.75rem' }}>
                  <div className="metric-label" style={{ fontSize: '0.7rem' }}>Strategy Return</div>
                  <div className={`metric-value ${backtestResult.strategy_return >= 0 ? 'text-positive' : 'text-negative'}`} style={{ fontSize: '1.4rem' }}>
                    {backtestResult.strategy_return >= 0 ? '+' : ''}{backtestResult.strategy_return.toFixed(2)}%
                  </div>
                </div>

                <div className="glass-panel" style={{ padding: '0.75rem' }}>
                  <div className="metric-label" style={{ fontSize: '0.7rem' }}>Buy & Hold Return</div>
                  <div className={`metric-value ${backtestResult.buy_and_hold_return >= 0 ? 'text-positive' : 'text-negative'}`} style={{ fontSize: '1.4rem' }}>
                    {backtestResult.buy_and_hold_return >= 0 ? '+' : ''}{backtestResult.buy_and_hold_return.toFixed(2)}%
                  </div>
                </div>
              </div>

              {/* Strategy Trade Log */}
              <div className="glass-panel" style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '250px' }}>
                <h4 style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Backtest Signal Log</h4>
                <div style={{ flex: 1, overflowY: 'auto', fontSize: '0.8rem' }}>
                  {backtestResult.trades.length === 0 ? (
                    <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                      No trades executed during this time frame. Try shorter moving average windows.
                    </div>
                  ) : (
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)', textAlign: 'left' }}>
                          <th style={{ padding: '0.25rem 0' }}>Date</th>
                          <th>Action</th>
                          <th>Price</th>
                          <th style={{ textAlign: 'right' }}>Shares</th>
                        </tr>
                      </thead>
                      <tbody>
                        {backtestResult.trades.map((t, index) => (
                          <tr key={index} style={{ borderBottom: '1px solid rgba(255,255,255,0.02)' }}>
                            <td style={{ padding: '0.4rem 0' }}>{t.date}</td>
                            <td style={{ fontWeight: 600 }} className={t.action === 'BUY' ? 'text-positive' : 'text-negative'}>{t.action}</td>
                            <td>${t.price.toFixed(2)}</td>
                            <td style={{ textAlign: 'right' }}>{t.shares.toFixed(1)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

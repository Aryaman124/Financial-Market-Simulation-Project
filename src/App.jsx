import React, { useState } from 'react';
import { useMarketSimulation } from './hooks/useMarketSimulation';
import { SummaryCards } from './components/SummaryCards';
import { MarketCharts } from './components/MarketCharts';
import { ControlPanel } from './components/ControlPanel';
import { ParticleSimulation } from './components/ParticleSimulation';
import { TradingBacktester } from './components/TradingBacktester';
import { Activity, LineChart } from 'lucide-react';

export default function App() {
  const { 
    stocks, 
    currentShock, 
    setCurrentShock, 
    portfolioValue, 
    history, 
    initialPortfolioValue,
    syncPortfolio
  } = useMarketSimulation();

  const [activeTab, setActiveTab] = useState('simulator'); // 'simulator' or 'trading'

  return (
    <div className="dashboard-container">
      <header className="header">
        <div>
          <h1>Market Shock Simulator</h1>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            Portfolio visualization, stress testing, and algorithmic backtesting
          </div>
        </div>
        
        {/* Tab Selection Navigation */}
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button
            onClick={() => setActiveTab('simulator')}
            style={{
              padding: '0.6rem 1.2rem',
              borderRadius: '8px',
              border: '1px solid',
              borderColor: activeTab === 'simulator' ? 'var(--accent-primary)' : 'var(--border-color)',
              background: activeTab === 'simulator' ? 'rgba(59, 130, 246, 0.2)' : 'rgba(255, 255, 255, 0.05)',
              color: activeTab === 'simulator' ? 'var(--text-main)' : 'var(--text-muted)',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              transition: 'all 0.25s ease'
            }}
          >
            <Activity size={16} /> Live Simulator
          </button>
          <button
            onClick={() => setActiveTab('trading')}
            style={{
              padding: '0.6rem 1.2rem',
              borderRadius: '8px',
              border: '1px solid',
              borderColor: activeTab === 'trading' ? 'var(--accent-primary)' : 'var(--border-color)',
              background: activeTab === 'trading' ? 'rgba(59, 130, 246, 0.2)' : 'rgba(255, 255, 255, 0.05)',
              color: activeTab === 'trading' ? 'var(--text-main)' : 'var(--text-muted)',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              transition: 'all 0.25s ease'
            }}
          >
            <LineChart size={16} /> Trading & Backtesting
          </button>
        </div>
      </header>
      
      {/* Original Sidebar (Only active in Simulator tab to optimize screen estate) */}
      <aside className="sidebar">
        <ControlPanel 
          currentShock={currentShock} 
          onTriggerShock={setCurrentShock} 
        />
        <div className="glass-panel" style={{ marginTop: 'auto' }}>
          <h3 className="metric-label" style={{ marginBottom: '0.5rem' }}>Current State</h3>
          <div style={{ color: currentShock.id === 'NONE' ? 'var(--text-muted)' : 'var(--accent-negative)', fontWeight: 600 }}>
            {currentShock.label}
          </div>
          <div style={{ fontSize: '0.875rem', marginTop: '0.5rem', color: 'var(--text-muted)' }}>
            Drift: {(currentShock.drift * 100).toFixed(2)}%<br/>
            Volatility: {currentShock.volatilityMultiplier}x
          </div>
        </div>
      </aside>

      <main className="main-view" style={{ gridColumn: activeTab === 'trading' ? '1 / -1' : 'auto' }}>
        <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', height: '100%', overflowY: 'auto' }}>
          {activeTab === 'simulator' ? (
            <>
              {/* Top Row: Info Cards */}
              <SummaryCards 
                portfolioValue={portfolioValue} 
                history={history} 
                stocks={stocks} 
                initialPortfolioValue={initialPortfolioValue} 
              />

              {/* Middle Row: Simulation & Charts */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', flex: 1, minHeight: 0 }}>
                <div style={{ minHeight: '300px' }}>
                  <ParticleSimulation stocks={stocks} currentShock={currentShock} />
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', paddingRight: '1rem', minHeight: '300px' }}>
                  <MarketCharts history={history} stocks={stocks} />
                </div>
              </div>
            </>
          ) : (
            <TradingBacktester stocks={stocks} onTradeExecuted={syncPortfolio} />
          )}
        </div>
      </main>
    </div>
  );
}

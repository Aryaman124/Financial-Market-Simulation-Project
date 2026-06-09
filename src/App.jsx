import React from 'react';
import { useMarketSimulation } from './hooks/useMarketSimulation';
import { SummaryCards } from './components/SummaryCards';
import { MarketCharts } from './components/MarketCharts';
import { ControlPanel } from './components/ControlPanel';
import { ParticleSimulation } from './components/ParticleSimulation';

export default function App() {
  const { 
    stocks, 
    currentShock, 
    setCurrentShock, 
    portfolioValue, 
    history, 
    initialPortfolioValue 
  } = useMarketSimulation();

  return (
    <div className="dashboard-container">
      <header className="header">
        <h1>Market Shock Simulator</h1>
        <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
          Portfolio visualization and stress testing
        </div>
      </header>
      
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

      <main className="main-view">
        <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', height: '100%' }}>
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
            
            <div style={{ display: 'flex', flexDirection: 'column', overflowY: 'auto', paddingRight: '1rem', minHeight: '300px' }}>
              <MarketCharts history={history} stocks={stocks} />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

import React from 'react';
import { SHOCK_SCENARIOS } from '../data/mockData';
import { Target, Zap, TrendingDown, Thermometer, Shield } from 'lucide-react';

export function ControlPanel({ currentShock, onTriggerShock }) {
  const getIcon = (id) => {
    switch (id) {
      case 'NONE': return <Shield size={18} />;
      case 'TECH_SELLOFF': return <Target size={18} />;
      case 'RATE_HIKE': return <TrendingDown size={18} />;
      case 'RECESSION': return <Thermometer size={18} />;
      case 'VOLATILITY_SPIKE': return <Zap size={18} />;
      default: return <Target size={18} />;
    }
  };

  return (
    <div className="glass-panel" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <h3 className="metric-label" style={{ marginBottom: '1rem' }}>Market Scenarios</h3>
      <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '1.5rem' }}>
        Trigger macroeconomic events to observe portfolio stress.
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', flex: 1 }}>
        {Object.values(SHOCK_SCENARIOS).map((scenario) => {
          const isActive = currentShock.id === scenario.id;
          return (
            <button
              key={scenario.id}
              className={`shock-btn ${isActive ? 'active' : ''}`}
              onClick={() => onTriggerShock(scenario)}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <span style={{ color: isActive ? 'var(--accent-primary)' : 'inherit' }}>
                  {getIcon(scenario.id)}
                </span>
                <div style={{ textAlign: 'left' }}>
                  <div style={{ fontSize: '0.95rem' }}>{scenario.label}</div>
                  <div style={{ fontSize: '0.75rem', color: isActive ? 'rgba(59, 130, 246, 0.8)' : 'var(--text-muted)', fontWeight: 'normal' }}>
                    {scenario.description}
                  </div>
                </div>
              </div>
              {isActive && (
                <div style={{ 
                  width: '8px', 
                  height: '8px', 
                  borderRadius: '50%', 
                  backgroundColor: 'var(--accent-primary)',
                  boxShadow: '0 0 10px var(--accent-primary)'
                }} />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

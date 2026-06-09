import React from 'react';
import Plot from 'react-plotly.js';

export function MarketCharts({ history, stocks }) {
  // Aggregate sector losses
  const sectorData = stocks.reduce((acc, stock) => {
    if (!acc[stock.sector]) acc[stock.sector] = { totalValue: 0, totalInitial: 0 };
    acc[stock.sector].totalValue += stock.currentValue;
    // initial value = initially 100k distributed by weight
    const initialVal = 100000 * (stock.weight / 100);
    acc[stock.sector].totalInitial += initialVal;
    return acc;
  }, {});

  const sectors = Object.keys(sectorData);
  const sectorChanges = sectors.map(sec => {
    const d = sectorData[sec];
    return ((d.totalValue - d.totalInitial) / d.totalInitial) * 100;
  });

  const layoutDefaults = {
    paper_bgcolor: 'transparent',
    plot_bgcolor: 'transparent',
    font: { color: '#94A3B8', family: "'Inter', sans-serif" },
    margin: { t: 30, r: 20, l: 40, b: 30 },
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', width: '100%' }}>
      <div className="glass-panel" style={{ height: '220px', display: 'flex', flexDirection: 'column' }}>
        <h3 className="metric-label" style={{ marginBottom: '0.5rem' }}>Portfolio Value History</h3>
        <div style={{ flex: 1, minHeight: 0 }}>
          <Plot
            data={[
              {
                x: history.map(h => h.time),
                y: history.map(h => h.value),
                type: 'scatter',
                mode: 'lines',
                line: { color: '#3B82F6', width: 3 },
                fill: 'tozeroy',
                fillcolor: 'rgba(59, 130, 246, 0.1)'
              }
            ]}
            layout={{
              ...layoutDefaults,
              autosize: true,
              xaxis: { showgrid: false, zeroline: false, showticklabels: false },
              yaxis: { gridcolor: 'rgba(255,255,255,0.05)', zeroline: false }
            }}
            useResizeHandler={true}
            style={{ width: '100%', height: '100%' }}
            config={{ displayModeBar: false }}
          />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', flex: 1 }}>
        <div className="glass-panel" style={{ height: '220px', display: 'flex', flexDirection: 'column' }}>
          <h3 className="metric-label" style={{ marginBottom: '0.5rem' }}>Sector Performance (%)</h3>
          <div style={{ flex: 1, minHeight: 0 }}>
            <Plot
              data={[
                {
                  x: sectors,
                  y: sectorChanges,
                  type: 'bar',
                  marker: {
                    color: sectorChanges.map(c => c >= 0 ? '#10B981' : '#EF4444')
                  }
                }
              ]}
              layout={{
                ...layoutDefaults,
                autosize: true,
                xaxis: { showgrid: false, tickangle: -45, tickfont: { size: 10 } },
                yaxis: { gridcolor: 'rgba(255,255,255,0.05)' },
                margin: { t: 10, r: 10, l: 30, b: 30 }
              }}
              useResizeHandler={true}
              style={{ width: '100%', height: '100%' }}
              config={{ displayModeBar: false }}
            />
          </div>
        </div>

        <div className="glass-panel" style={{ height: '220px', display: 'flex', flexDirection: 'column' }}>
          <h3 className="metric-label" style={{ marginBottom: '0.5rem' }}>Stock Performance (%)</h3>
          <div style={{ flex: 1, minHeight: 0 }}>
            <Plot
              data={[
                {
                  x: stocks.map(s => s.id),
                  y: stocks.map(s => s.percentChange),
                  type: 'bar',
                  marker: {
                    color: stocks.map(s => s.percentChange >= 0 ? '#3B82F6' : '#F59E0B')
                  }
                }
              ]}
              layout={{
                ...layoutDefaults,
                autosize: true,
                xaxis: { showgrid: false, tickangle: -45, tickfont: { size: 10 } },
                yaxis: { gridcolor: 'rgba(255,255,255,0.05)' },
                margin: { t: 10, r: 10, l: 30, b: 30 }
              }}
              useResizeHandler={true}
              style={{ width: '100%', height: '100%' }}
              config={{ displayModeBar: false }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

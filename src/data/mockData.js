export const SECTORS = {
  TECH: 'Technology',
  FINANCE: 'Financials',
  CONSUMER: 'Consumer',
  ENERGY: 'Energy'
};

export const MOCK_STOCKS = [
  { id: 'AAPL', label: 'Tech Giant A', sector: SECTORS.TECH, weight: 15, volatility: 0.12, initialPrice: 150 },
  { id: 'MSFT', label: 'Tech Giant B', sector: SECTORS.TECH, weight: 14, volatility: 0.11, initialPrice: 280 },
  { id: 'NVDA', label: 'Chip Maker', sector: SECTORS.TECH, weight: 10, volatility: 0.18, initialPrice: 400 },
  { id: 'JPM', label: 'Big Bank', sector: SECTORS.FINANCE, weight: 8, volatility: 0.08, initialPrice: 140 },
  { id: 'V', label: 'Payments', sector: SECTORS.FINANCE, weight: 7, volatility: 0.09, initialPrice: 230 },
  { id: 'PG', label: 'Consumer Goods', sector: SECTORS.CONSUMER, weight: 6, volatility: 0.05, initialPrice: 150 },
  { id: 'AMZN', label: 'E-commerce', sector: SECTORS.CONSUMER, weight: 12, volatility: 0.15, initialPrice: 130 },
  { id: 'XOM', label: 'Oil Corp', sector: SECTORS.ENERGY, weight: 7, volatility: 0.14, initialPrice: 110 },
  { id: 'CVX', label: 'Energy Co', sector: SECTORS.ENERGY, weight: 5, volatility: 0.13, initialPrice: 160 },
];

export const SHOCK_SCENARIOS = {
  NONE: {
    id: 'NONE',
    label: 'Normal Market',
    description: 'Standard market drift',
    drift: 0.0001,
    volatilityMultiplier: 1.0,
    sectorImpacts: {}
  },
  TECH_SELLOFF: {
    id: 'TECH_SELLOFF',
    label: 'Tech Selloff',
    description: 'Heavy pressure on technology sector',
    drift: -0.0005,
    volatilityMultiplier: 1.5,
    sectorImpacts: { [SECTORS.TECH]: -0.003 }
  },
  RATE_HIKE: {
    id: 'RATE_HIKE',
    label: 'Rate Hike',
    description: 'Interest rates increase unexpectedly',
    drift: -0.001,
    volatilityMultiplier: 1.2,
    sectorImpacts: { [SECTORS.FINANCE]: 0.001, [SECTORS.TECH]: -0.002 }
  },
  RECESSION: {
    id: 'RECESSION',
    label: 'Recession Shock',
    description: 'Broad market decline, defensive sectors hold better',
    drift: -0.002,
    volatilityMultiplier: 2.0,
    sectorImpacts: { [SECTORS.CONSUMER]: 0.001, [SECTORS.ENERGY]: -0.002 }
  },
  VOLATILITY_SPIKE: {
    id: 'VOLATILITY_SPIKE',
    label: 'Volatility Spike',
    description: 'Market panic with wild swings',
    drift: -0.0005,
    volatilityMultiplier: 3.5,
    sectorImpacts: {}
  }
};

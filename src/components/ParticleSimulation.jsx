import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { SECTORS } from '../data/mockData';

const SECTOR_COLORS = {
  [SECTORS.TECH]: '#3B82F6',   // Blue
  [SECTORS.FINANCE]: '#10B981', // Green
  [SECTORS.CONSUMER]: '#F59E0B',// Yellow
  [SECTORS.ENERGY]: '#EF4444'   // Red
};

export function ParticleSimulation({ stocks, currentShock }) {
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const simulationRef = useRef(null);
  const nodesRef = useRef([]);

  const [dimensions, setDimensions] = useState({ width: 600, height: 400 });

  // Handle Resize
  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect;
      setDimensions({ width, height });
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // Initialize and Update D3 Simulation
  useEffect(() => {
    if (!svgRef.current || dimensions.width === 0) return;

    // Map stocks to D3 nodes
    if (nodesRef.current.length === 0) {
      nodesRef.current = stocks.map(stock => ({
        ...stock,
        x: dimensions.width / 2 + (Math.random() - 0.5) * 50,
        y: dimensions.height / 2 + (Math.random() - 0.5) * 50,
        radius: Math.sqrt(stock.weight) * 8 // Base size
      }));
    } else {
      // Update values without destroying nodes
      nodesRef.current.forEach((node, i) => {
        const stockData = stocks.find(s => s.id === node.id);
        if (stockData) {
          node.currentPrice = stockData.currentPrice;
          node.percentChange = stockData.percentChange;
        }
      });
    }

    const centers = {
      [SECTORS.TECH]: { x: dimensions.width * 0.3, y: dimensions.height * 0.3 },
      [SECTORS.FINANCE]: { x: dimensions.width * 0.7, y: dimensions.height * 0.3 },
      [SECTORS.CONSUMER]: { x: dimensions.width * 0.3, y: dimensions.height * 0.7 },
      [SECTORS.ENERGY]: { x: dimensions.width * 0.7, y: dimensions.height * 0.7 },
    };

    // Calculate dynamic forces
    const volMultiplier = currentShock?.volatilityMultiplier || 1;
    const isShockActive = currentShock?.id !== 'NONE';

    if (!simulationRef.current) {
      simulationRef.current = d3.forceSimulation(nodesRef.current)
        .force('collide', d3.forceCollide().radius(d => d.radius + 2).iterations(2))
        .force('x', d3.forceX().x(d => centers[d.sector]?.x || dimensions.width / 2).strength(0.1))
        .force('y', d3.forceY().y(d => centers[d.sector]?.y || dimensions.height / 2).strength(0.1))
        .force('charge', d3.forceManyBody().strength(-20));

      const svg = d3.select(svgRef.current);
      
      const nodeElements = svg.selectAll("g")
        .data(nodesRef.current)
        .enter()
        .append("g")
        .attr("class", "node");

      // Circle representing the stock
      nodeElements.append("circle")
        .attr("r", d => d.radius)
        .attr("fill", d => SECTOR_COLORS[d.sector] || '#fff')
        .attr("fill-opacity", 0.6)
        .attr("stroke", d => SECTOR_COLORS[d.sector])
        .attr("stroke-width", 2);

      // Label background for legibility
      nodeElements.append("text")
        .text(d => d.id)
        .attr("text-anchor", "middle")
        .attr("dy", "0.3em")
        .attr("fill", "#F8FAFC")
        .style("font-size", "12px")
        .style("font-weight", "600")
        .style("pointer-events", "none")
        .style("text-shadow", "0 1px 3px rgba(0,0,0,0.8)");

      simulationRef.current.on('tick', () => {
        // Add artificial jitter based on volatility (stress reaction)
        if (simulationRef.current.alpha() < 0.1 && volMultiplier > 1) {
          nodesRef.current.forEach(d => {
            const jitterScale = d.volatility * volMultiplier * 2;
            d.x += (Math.random() - 0.5) * jitterScale;
            d.y += (Math.random() - 0.5) * jitterScale;
          });
        }

        svg.selectAll("g.node")
          .attr("transform", d => `translate(${d.x},${d.y})`);
          
        // Re-paint borders based on current performance
        svg.selectAll("circle")
          .attr("stroke", d => {
             if (d.percentChange < -5) return '#EF4444'; // Hard red if struggling
             if (d.percentChange > 5) return '#10B981'; // Green if thriving
             return SECTOR_COLORS[d.sector];
          })
          .attr("stroke-width", d => (isShockActive && d.percentChange < -2) ? 4 : 2)
          // Add pulse effect visually by slightly modifying radius
          .attr("r", d => d.radius + (Math.random() * (volMultiplier - 1))); 
      });

    } else {
      // Update forces if dimensions or shock changed
      simulationRef.current
        .force('x', d3.forceX().x(d => centers[d.sector]?.x || dimensions.width / 2).strength(0.1))
        .force('y', d3.forceY().y(d => centers[d.sector]?.y || dimensions.height / 2).strength(0.1));
      
      // "Re-ignite" the simulation if a shock is triggered to see the reaction
      simulationRef.current.alpha(0.3).restart();
    }

    return () => {
      // Optional cleanup
    };
  }, [dimensions, currentShock, stocks]);

  return (
    <div className="glass-panel" style={{ height: '100%', display: 'flex', flexDirection: 'column' }} ref={containerRef}>
      <h3 className="metric-label" style={{ marginBottom: '1rem' }}>Market Visualization (Sectors)</h3>
      <div style={{ flex: 1, minHeight: 0, position: 'relative' }}>
        <svg 
          ref={svgRef} 
          width="100%" 
          height="100%" 
          style={{ 
            background: 'rgba(0,0,0,0.1)', 
            borderRadius: '8px',
            border: currentShock.id !== 'NONE' ? '1px solid rgba(239, 68, 68, 0.3)' : '1px solid transparent',
            transition: 'border 0.3s ease'
          }} 
        />
        {/* Sector Labels (Overlay) */}
        <div style={{ position: 'absolute', top: '10%', left: '10%', color: SECTOR_COLORS[SECTORS.TECH], opacity: 0.5, fontSize: '0.8rem', fontWeight: 600 }}>{SECTORS.TECH}</div>
        <div style={{ position: 'absolute', top: '10%', right: '10%', color: SECTOR_COLORS[SECTORS.FINANCE], opacity: 0.5, fontSize: '0.8rem', fontWeight: 600 }}>{SECTORS.FINANCE}</div>
        <div style={{ position: 'absolute', bottom: '10%', left: '10%', color: SECTOR_COLORS[SECTORS.CONSUMER], opacity: 0.5, fontSize: '0.8rem', fontWeight: 600 }}>{SECTORS.CONSUMER}</div>
        <div style={{ position: 'absolute', bottom: '10%', right: '10%', color: SECTOR_COLORS[SECTORS.ENERGY], opacity: 0.5, fontSize: '0.8rem', fontWeight: 600 }}>{SECTORS.ENERGY}</div>
      </div>
    </div>
  );
}

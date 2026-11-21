import React from 'react';
import './LabHeader.css';

export const LabHeader: React.FC = () => {
  return (
    <header className="lab-header">
      <div className="header-content">
        <div className="title-container">
          <h1 className="main-title" data-text="GENOME COMMIT">
            <span className="dna-icon">🧬</span>
            GENOME COMMIT
            <span className="skull-icon">💀</span>
          </h1>
          <div className="subtitle">
            <span className="spooky-line">The DNA Mutation Lab</span>
            <span className="separator">|</span>
            <span className="tagline">Where Git Meets Genetic Horror</span>
          </div>
        </div>
        
        <div className="warning-banner">
          ⚠️ SIMULATED DNA STORAGE ONLY - NO WET-LAB SYNTHESIS ⚠️
        </div>
        
        <div className="experiment-id">
          EXPERIMENT #666 | KIROWEEN 2026 | FRANKENSTEIN CATEGORY
        </div>
      </div>
      
      <div className="header-glow"></div>
    </header>
  );
};

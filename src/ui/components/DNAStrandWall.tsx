import React from 'react';
import './DNAStrandWall.css';

interface Props {
  strands: string[];
  highlightMutations: boolean;
}

export const DNAStrandWall: React.FC<Props> = ({ strands, highlightMutations }) => {
  const getBaseClass = (base: string) => {
    switch (base) {
      case 'A': return 'base-a';
      case 'C': return 'base-c';
      case 'G': return 'base-g';
      case 'T': return 'base-t';
      default: return '';
    }
  };

  return (
    <div className="dna-wall-container lab-surface">
      <h2 className="section-title">
        🧬 DNA STRAND CHAMBER 🧬
      </h2>
      <p className="wall-subtitle">
        {highlightMutations 
          ? '⚡ MUTATIONS DETECTED! Bases may be corrupted ⚡'
          : '✨ Pure DNA strands awaiting mutation... ✨'}
      </p>
      
      <div className="dna-wall">
        {strands.map((strand, idx) => (
          <div key={idx} className="dna-strand">
            <div className="strand-label">
              #{idx}
            </div>
            <div className="strand-bases">
              {strand.slice(0, 50).split('').map((base, baseIdx) => (
                <span
                  key={baseIdx}
                  className={`base ${getBaseClass(base)} ${highlightMutations ? 'base-mutated' : ''}`}
                >
                  {base}
                </span>
              ))}
              {strand.length > 50 && (
                <span className="base-ellipsis">...</span>
              )}
            </div>
          </div>
        ))}
      </div>
      
      <div className="wall-legend">
        <div className="legend-item">
          <span className="base base-a">A</span> Adenine
        </div>
        <div className="legend-item">
          <span className="base base-c">C</span> Cytosine
        </div>
        <div className="legend-item">
          <span className="base base-g">G</span> Guanine
        </div>
        <div className="legend-item">
          <span className="base base-t">T</span> Thymine
        </div>
        {highlightMutations && (
          <div className="legend-item">
            <span className="base base-mutated">X</span> MUTATED!
          </div>
        )}
      </div>
    </div>
  );
};

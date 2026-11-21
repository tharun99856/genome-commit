import React from 'react';
import './ConstraintMeters.css';

interface Props {
  gcContent: number;
  maxRun: number;
}

export const ConstraintMeters: React.FC<Props> = ({ gcContent, maxRun }) => {
  const gcPercent = gcContent * 100;
  const isGCGood = gcPercent >= 40 && gcPercent <= 60;
  const isRunGood = maxRun <= 3;

  return (
    <div className="constraint-meters lab-surface">
      <h3 className="section-title">📊 Synthesis Constraint Check</h3>
      
      <div className="meter-group">
        <div className="meter-label">
          <span>GC Content</span>
          <span className={`meter-value ${isGCGood ? 'value-good' : 'value-bad'}`}>
            {gcPercent.toFixed(1)}%
          </span>
        </div>
        <div className="meter-bar">
          <div className="meter-range" style={{ left: '40%', width: '20%' }}>
            <span className="range-label">SAFE ZONE</span>
          </div>
          <div 
            className={`meter-fill ${isGCGood ? 'fill-good' : 'fill-bad'}`}
            style={{ width: `${gcPercent}%` }}
          />
          <div className="meter-marker" style={{ left: '40%' }}>40%</div>
          <div className="meter-marker" style={{ left: '60%' }}>60%</div>
        </div>
      </div>

      <div className="meter-group">
        <div className="meter-label">
          <span>Max Homopolymer Run</span>
          <span className={`meter-value ${isRunGood ? 'value-good' : 'value-bad'}`}>
            {maxRun} bases
          </span>
        </div>
        <div className="meter-bar">
          <div className="meter-range" style={{ left: '0%', width: '37.5%' }}>
            <span className="range-label">SAFE (≤3)</span>
          </div>
          <div 
            className={`meter-fill ${isRunGood ? 'fill-good' : 'fill-bad'}`}
            style={{ width: `${(maxRun / 8) * 100}%` }}
          />
          <div className="meter-marker" style={{ left: '37.5%' }}>3</div>
        </div>
      </div>

      <div className="constraint-verdict">
        {isGCGood && isRunGood ? (
          <div className="verdict-pass">
            ✅ ALL CONSTRAINTS PASSED!
          </div>
        ) : (
          <div className="verdict-warn">
            ⚠️ SOME CONSTRAINTS VIOLATED
          </div>
        )}
      </div>
    </div>
  );
};

import React from 'react';
import './NoiseControls.css';
import type { NoiseParameters } from '../../types';

interface Props {
  params: NoiseParameters;
  onChange: (params: NoiseParameters) => void;
  disabled: boolean;
}

export const NoiseControls: React.FC<Props> = ({ params, onChange, disabled }) => {
  const updateParam = (key: keyof NoiseParameters, value: number) => {
    onChange({ ...params, [key]: value });
  };

  return (
    <div className="noise-controls">
      <div className="control-group">
        <label className="control-label">
          ⚡ Substitution Error Rate
          <span className="control-value">{(params.substitutionRate * 100).toFixed(1)}%</span>
        </label>
        <input
          type="range"
          min="0"
          max="0.10"
          step="0.01"
          value={params.substitutionRate}
          onChange={(e) => updateParam('substitutionRate', parseFloat(e.target.value))}
          disabled={disabled}
          className="slider substitution-slider"
        />
        <div className="control-hint">
          How many bases mutate per read (0-10%)
        </div>
      </div>

      <div className="control-group">
        <label className="control-label">
          💀 Strand Dropout Rate
          <span className="control-value">{(params.dropoutRate * 100).toFixed(1)}%</span>
        </label>
        <input
          type="range"
          min="0"
          max="0.10"
          step="0.01"
          value={params.dropoutRate}
          onChange={(e) => updateParam('dropoutRate', parseFloat(e.target.value))}
          disabled={disabled}
          className="slider dropout-slider"
        />
        <div className="control-hint">
          How many strands completely vanish (0-10%)
        </div>
      </div>

      <div className="control-group">
        <label className="control-label">
          🔬 Reads Per Strand
          <span className="control-value">{params.readsPerStrand}x</span>
        </label>
        <input
          type="range"
          min="1"
          max="20"
          step="1"
          value={params.readsPerStrand}
          onChange={(e) => updateParam('readsPerStrand', parseInt(e.target.value))}
          disabled={disabled}
          className="slider reads-slider"
        />
        <div className="control-hint">
          More reads = better error correction (1-20x)
        </div>
      </div>

      <div className="control-group">
        <label className="control-label">
          🎲 Random Seed
          <span className="control-value">#{params.seed}</span>
        </label>
        <input
          type="number"
          min="1"
          max="99999"
          value={params.seed}
          onChange={(e) => updateParam('seed', parseInt(e.target.value) || 666)}
          disabled={disabled}
          className="seed-input"
        />
        <div className="control-hint">
          Change for different mutation patterns
        </div>
      </div>
    </div>
  );
};

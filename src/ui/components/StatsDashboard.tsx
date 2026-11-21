import React from 'react';

interface StatsData {
  encoding?: {
    originalBytes: number;
    totalStrands: number;
    redundancyFactor: number;
    constraintPasses: number;
    avgSaltIterations: number;
    encodingTimeMs: number;
  };
  noise?: {
    substitutionRate: number;
    dropoutRate: number;
    readsPerStrand: number;
    strandsAfterDropout: number;
    basesCorrupted: number;
    totalBases: number;
  };
  decoding?: {
    consensusAccuracy: number;
    strandsRecovered: number;
    decodingTimeMs: number;
    recoveredBytes: number;
  };
}

interface Props {
  stats: StatsData;
}

export const StatsDashboard: React.FC<Props> = ({ stats }) => {
  const { encoding, noise, decoding } = stats;

  return (
    <div className="stats-dashboard">
      <div className="stats-grid">
        {/* Encoding Phase */}
        {encoding && (
          <div className="stat-section encoding-section">
            <h3 className="section-title">
              <span className="skull-icon">💀</span>
              ENCODING PHASE
            </h3>
            <div className="stat-rows">
              <div className="stat-row">
                <span className="stat-label">Original Data:</span>
                <span className="stat-value">{encoding.originalBytes.toLocaleString()} bytes</span>
              </div>
              <div className="stat-row">
                <span className="stat-label">DNA Strands:</span>
                <span className="stat-value glow-purple">{encoding.totalStrands.toLocaleString()}</span>
              </div>
              <div className="stat-row">
                <span className="stat-label">Redundancy:</span>
                <span className="stat-value">{encoding.redundancyFactor}x replication</span>
              </div>
              <div className="stat-row">
                <span className="stat-label">Constraint Compliance:</span>
                <span className="stat-value success">
                  {encoding.constraintPasses}/{encoding.totalStrands} (100%)
                </span>
              </div>
              <div className="stat-row">
                <span className="stat-label">Avg Salt Search:</span>
                <span className="stat-value">{encoding.avgSaltIterations.toFixed(1)} iterations</span>
              </div>
              <div className="stat-row">
                <span className="stat-label">Encoding Time:</span>
                <span className="stat-value">{encoding.encodingTimeMs}ms</span>
              </div>
            </div>
          </div>
        )}

        {/* Noise Phase */}
        {noise && (
          <div className="stat-section noise-section">
            <h3 className="section-title">
              <span className="biohazard-icon">☣️</span>
              MUTATION PHASE
            </h3>
            <div className="stat-rows">
              <div className="stat-row">
                <span className="stat-label">Substitution Rate:</span>
                <span className="stat-value danger">{(noise.substitutionRate * 100).toFixed(1)}%</span>
              </div>
              <div className="stat-row">
                <span className="stat-label">Strand Dropout:</span>
                <span className="stat-value danger">{(noise.dropoutRate * 100).toFixed(1)}%</span>
              </div>
              <div className="stat-row">
                <span className="stat-label">Read Coverage:</span>
                <span className="stat-value">{noise.readsPerStrand}x per strand</span>
              </div>
              <div className="stat-row">
                <span className="stat-label">Strands Survived:</span>
                <span className="stat-value">{noise.strandsAfterDropout.toLocaleString()}</span>
              </div>
              <div className="stat-row">
                <span className="stat-label">Bases Corrupted:</span>
                <span className="stat-value danger-glow">
                  {noise.basesCorrupted.toLocaleString()} / {noise.totalBases.toLocaleString()}
                  ({((noise.basesCorrupted / noise.totalBases) * 100).toFixed(2)}%)
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Decoding Phase */}
        {decoding && (
          <div className="stat-section decoding-section">
            <h3 className="section-title">
              <span className="dna-icon">🧬</span>
              RECOVERY PHASE
            </h3>
            <div className="stat-rows">
              <div className="stat-row">
                <span className="stat-label">Consensus Accuracy:</span>
                <span className="stat-value success-glow">
                  {(decoding.consensusAccuracy * 100).toFixed(4)}%
                </span>
              </div>
              <div className="stat-row">
                <span className="stat-label">Strands Decoded:</span>
                <span className="stat-value">{decoding.strandsRecovered.toLocaleString()}</span>
              </div>
              <div className="stat-row">
                <span className="stat-label">Data Recovered:</span>
                <span className="stat-value success">{decoding.recoveredBytes.toLocaleString()} bytes</span>
              </div>
              <div className="stat-row">
                <span className="stat-label">Decoding Time:</span>
                <span className="stat-value">{decoding.decodingTimeMs}ms</span>
              </div>
            </div>
          </div>
        )}
      </div>

      <style>{`
        .stats-dashboard {
          background: linear-gradient(135deg, #1a0033 0%, #2d0a3d 100%);
          border: 2px solid #8b00ff;
          border-radius: 12px;
          padding: 24px;
          box-shadow: 0 0 30px rgba(139, 0, 255, 0.3);
        }

        .stats-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
          gap: 20px;
        }

        .stat-section {
          background: rgba(0, 0, 0, 0.4);
          border: 1px solid rgba(139, 0, 255, 0.3);
          border-radius: 8px;
          padding: 16px;
        }

        .section-title {
          color: #ff00ff;
          font-size: 14px;
          font-weight: 700;
          letter-spacing: 2px;
          margin: 0 0 16px 0;
          display: flex;
          align-items: center;
          gap: 8px;
          text-shadow: 0 0 10px rgba(255, 0, 255, 0.5);
        }

        .skull-icon,
        .biohazard-icon,
        .dna-icon {
          font-size: 18px;
          filter: drop-shadow(0 0 5px currentColor);
        }

        .stat-rows {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .stat-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 8px;
          background: rgba(0, 0, 0, 0.3);
          border-radius: 4px;
          border-left: 3px solid transparent;
          transition: all 0.3s ease;
        }

        .stat-row:hover {
          background: rgba(139, 0, 255, 0.1);
          border-left-color: #8b00ff;
        }

        .stat-label {
          color: #b19cd9;
          font-size: 13px;
          font-weight: 500;
        }

        .stat-value {
          color: #fff;
          font-size: 14px;
          font-weight: 600;
          font-family: 'Courier New', monospace;
        }

        .stat-value.success {
          color: #00ff88;
          text-shadow: 0 0 5px rgba(0, 255, 136, 0.5);
        }

        .stat-value.success-glow {
          color: #00ff88;
          text-shadow: 0 0 10px rgba(0, 255, 136, 0.8);
          font-weight: 700;
        }

        .stat-value.danger {
          color: #ff0066;
          text-shadow: 0 0 5px rgba(255, 0, 102, 0.5);
        }

        .stat-value.danger-glow {
          color: #ff0066;
          text-shadow: 0 0 10px rgba(255, 0, 102, 0.8);
          font-weight: 700;
        }

        .stat-value.glow-purple {
          color: #ff00ff;
          text-shadow: 0 0 8px rgba(255, 0, 255, 0.6);
        }

        @keyframes pulse-glow {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.7; }
        }

        .success-glow,
        .danger-glow {
          animation: pulse-glow 2s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
};

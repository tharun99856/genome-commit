import React from 'react';

interface Props {
  isSuccess: boolean | null;
  originalData: Uint8Array | null;
  recoveredData: Uint8Array | null;
  errorMessage?: string;
}

export const VerdictPanel: React.FC<Props> = ({
  isSuccess,
  originalData,
  recoveredData,
  errorMessage
}) => {
  if (isSuccess === null) {
    return null; // Not yet computed
  }

  const isBitPerfect = isSuccess && originalData && recoveredData &&
    originalData.length === recoveredData.length &&
    originalData.every((byte, i) => byte === recoveredData[i]);

  return (
    <div className={`verdict-panel ${isSuccess ? 'success' : 'failure'}`}>
      <div className="verdict-content">
        {isSuccess ? (
          <>
            <div className="verdict-icon success-icon">
              <div className="icon-glow"></div>
              <span className="icon-symbol">⚡</span>
            </div>
            <h2 className="verdict-title">
              FRANKENSTEIN LIVES!
            </h2>
            <p className="verdict-message">
              The creature awakens! Bit-perfect resurrection from corrupted DNA.
            </p>
            <div className="verdict-details">
              <div className="detail-row">
                <span className="detail-label">Data Integrity:</span>
                <span className="detail-value perfect">
                  {isBitPerfect ? '100.0000%' : 'UNKNOWN'}
                </span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Bytes Matched:</span>
                <span className="detail-value">
                  {originalData?.length.toLocaleString() || 0} / {originalData?.length.toLocaleString() || 0}
                </span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Mutation Survival:</span>
                <span className="detail-value perfect">COMPLETE</span>
              </div>
            </div>
            <div className="frankenstein-quote">
              "It's alive! IT'S ALIVE!"
              <br />
              <span className="quote-author">— Dr. Frankenstein, 1931</span>
            </div>
          </>
        ) : (
          <>
            <div className="verdict-icon failure-icon">
              <div className="icon-glow"></div>
              <span className="icon-symbol">💀</span>
            </div>
            <h2 className="verdict-title">
              EXPERIMENT FAILED
            </h2>
            <p className="verdict-message">
              The creature remains lifeless. Mutations proved too severe.
            </p>
            {errorMessage && (
              <div className="error-details">
                <span className="error-label">Error:</span>
                <code className="error-code">{errorMessage}</code>
              </div>
            )}
            <div className="verdict-details">
              <div className="detail-row">
                <span className="detail-label">Data Integrity:</span>
                <span className="detail-value corrupt">CORRUPTED</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Mutation Survival:</span>
                <span className="detail-value corrupt">FAILED</span>
              </div>
            </div>
          </>
        )}
      </div>

      {isSuccess && (
        <div className="lightning-bolts">
          <div className="bolt bolt-1">⚡</div>
          <div className="bolt bolt-2">⚡</div>
          <div className="bolt bolt-3">⚡</div>
        </div>
      )}

      <style>{`
        .verdict-panel {
          position: relative;
          margin-top: 32px;
          padding: 40px;
          border-radius: 16px;
          text-align: center;
          overflow: hidden;
        }

        .verdict-panel.success {
          background: linear-gradient(135deg, #0a3d0a 0%, #1a5c1a 50%, #0a3d0a 100%);
          border: 3px solid #00ff88;
          box-shadow: 0 0 40px rgba(0, 255, 136, 0.5);
        }

        .verdict-panel.failure {
          background: linear-gradient(135deg, #3d0a0a 0%, #5c1a1a 50%, #3d0a0a 100%);
          border: 3px solid #ff0066;
          box-shadow: 0 0 40px rgba(255, 0, 102, 0.5);
        }

        .verdict-content {
          position: relative;
          z-index: 2;
        }

        .verdict-icon {
          position: relative;
          width: 120px;
          height: 120px;
          margin: 0 auto 24px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .icon-glow {
          position: absolute;
          width: 100%;
          height: 100%;
          border-radius: 50%;
          animation: pulse-icon 2s ease-in-out infinite;
        }

        .success-icon .icon-glow {
          background: radial-gradient(circle, rgba(0, 255, 136, 0.4) 0%, transparent 70%);
        }

        .failure-icon .icon-glow {
          background: radial-gradient(circle, rgba(255, 0, 102, 0.4) 0%, transparent 70%);
        }

        .icon-symbol {
          font-size: 72px;
          position: relative;
          z-index: 1;
          filter: drop-shadow(0 0 20px currentColor);
          animation: float-icon 3s ease-in-out infinite;
        }

        .verdict-title {
          color: #fff;
          font-size: 42px;
          font-weight: 900;
          letter-spacing: 4px;
          margin: 0 0 16px 0;
          text-transform: uppercase;
        }

        .success .verdict-title {
          text-shadow: 0 0 20px rgba(0, 255, 136, 0.8);
          animation: flicker-success 0.5s ease-in-out 3;
        }

        .failure .verdict-title {
          text-shadow: 0 0 20px rgba(255, 0, 102, 0.8);
        }

        .verdict-message {
          color: #ddd;
          font-size: 18px;
          margin: 0 0 32px 0;
          font-style: italic;
        }

        .verdict-details {
          display: inline-block;
          text-align: left;
          background: rgba(0, 0, 0, 0.4);
          border-radius: 8px;
          padding: 20px 32px;
          margin-bottom: 24px;
        }

        .detail-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 32px;
          margin: 8px 0;
        }

        .detail-label {
          color: #999;
          font-size: 14px;
          font-weight: 600;
        }

        .detail-value {
          color: #fff;
          font-size: 16px;
          font-weight: 700;
          font-family: 'Courier New', monospace;
        }

        .detail-value.perfect {
          color: #00ff88;
          text-shadow: 0 0 10px rgba(0, 255, 136, 0.8);
        }

        .detail-value.corrupt {
          color: #ff0066;
          text-shadow: 0 0 10px rgba(255, 0, 102, 0.8);
        }

        .frankenstein-quote {
          color: #aaa;
          font-size: 20px;
          font-style: italic;
          margin-top: 24px;
          line-height: 1.6;
        }

        .quote-author {
          font-size: 14px;
          color: #777;
        }

        .error-details {
          background: rgba(255, 0, 102, 0.1);
          border: 1px solid rgba(255, 0, 102, 0.3);
          border-radius: 8px;
          padding: 16px;
          margin: 24px auto;
          max-width: 600px;
          text-align: left;
        }

        .error-label {
          color: #ff0066;
          font-weight: 700;
          margin-right: 8px;
        }

        .error-code {
          color: #ffaacc;
          font-family: 'Courier New', monospace;
          font-size: 13px;
        }

        .lightning-bolts {
          position: absolute;
          inset: 0;
          z-index: 1;
          pointer-events: none;
        }

        .bolt {
          position: absolute;
          font-size: 48px;
          color: #00ff88;
          filter: drop-shadow(0 0 10px #00ff88);
          opacity: 0;
          animation: lightning-strike 3s ease-in-out infinite;
        }

        .bolt-1 {
          top: 10%;
          left: 10%;
          animation-delay: 0s;
        }

        .bolt-2 {
          top: 20%;
          right: 15%;
          animation-delay: 0.5s;
        }

        .bolt-3 {
          bottom: 15%;
          left: 20%;
          animation-delay: 1s;
        }

        @keyframes pulse-icon {
          0%, 100% {
            transform: scale(1);
            opacity: 1;
          }
          50% {
            transform: scale(1.2);
            opacity: 0.6;
          }
        }

        @keyframes float-icon {
          0%, 100% {
            transform: translateY(0px);
          }
          50% {
            transform: translateY(-10px);
          }
        }

        @keyframes flicker-success {
          0%, 100% { opacity: 1; }
          25% { opacity: 0.8; }
          50% { opacity: 1; }
          75% { opacity: 0.9; }
        }

        @keyframes lightning-strike {
          0%, 90%, 100% {
            opacity: 0;
            transform: translateY(0) scale(1);
          }
          92% {
            opacity: 1;
            transform: translateY(-20px) scale(1.2);
          }
          94% {
            opacity: 0.5;
          }
          96% {
            opacity: 1;
            transform: translateY(-20px) scale(1.2);
          }
        }
      `}</style>
    </div>
  );
};

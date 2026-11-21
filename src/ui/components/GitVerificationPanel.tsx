/**
 * Git Verification Panel
 * Shows git bundle verification status and hash-guided rescue metrics
 */

import React from 'react';
import './GitVerificationPanel.css';

export interface GitVerificationStats {
  bundleSize: number;
  gitVerified: boolean;
  firstPassSuccess: boolean;
  shardsRecovered: number;
  hashGuidedRescues: number;
  totalRetries: number;
  erasuresDetected: number;
}

interface Props {
  stats: GitVerificationStats | null;
  isDecoding: boolean;
}

export const GitVerificationPanel: React.FC<Props> = ({ stats, isDecoding }) => {
  if (!stats && !isDecoding) {
    return (
      <div className="git-verification-panel empty">
        <div className="panel-header">
          <span className="icon">🔍</span>
          <h3>Git Verification</h3>
        </div>
        <div className="empty-state">
          <p>Awaiting decode results...</p>
        </div>
      </div>
    );
  }
  
  if (isDecoding) {
    return (
      <div className="git-verification-panel loading">
        <div className="panel-header">
          <span className="icon spinning">🔄</span>
          <h3>Git Verification</h3>
        </div>
        <div className="loading-state">
          <p>Verifying bundle integrity...</p>
          <div className="loading-bar"></div>
        </div>
      </div>
    );
  }
  
  if (!stats) return null;
  
  const overallSuccess = stats.gitVerified;
  
  return (
    <div className={`git-verification-panel ${overallSuccess ? 'success' : 'failure'}`}>
      <div className="panel-header">
        <span className="icon">{overallSuccess ? '✅' : '❌'}</span>
        <h3>Git Verification</h3>
        <span className="status-badge">{overallSuccess ? 'PASSED' : 'FAILED'}</span>
      </div>
      
      <div className="verification-grid">
        <div className="metric-card">
          <div className="metric-label">Bundle Size</div>
          <div className="metric-value">{stats.bundleSize} <span className="unit">bytes</span></div>
        </div>
        
        <div className="metric-card">
          <div className="metric-label">First Pass</div>
          <div className="metric-value">
            {stats.firstPassSuccess ? (
              <span className="success-text">✓ Success</span>
            ) : (
              <span className="failure-text">✗ Failed</span>
            )}
          </div>
        </div>
        
        <div className="metric-card">
          <div className="metric-label">Git fsck</div>
          <div className="metric-value">
            {stats.gitVerified ? (
              <span className="success-text">✓ Passed</span>
            ) : (
              <span className="failure-text">✗ Failed</span>
            )}
          </div>
        </div>
        
        <div className="metric-card">
          <div className="metric-label">Shards Recovered</div>
          <div className="metric-value">{stats.shardsRecovered}</div>
        </div>
      </div>
      
      {stats.hashGuidedRescues > 0 && (
        <div className="rescue-highlight">
          <div className="rescue-icon">🏆</div>
          <div className="rescue-content">
            <div className="rescue-title">Hash-Guided Rescue!</div>
            <div className="rescue-text">
              Successfully recovered using git object hashes as erasure hints.
              <strong> {stats.hashGuidedRescues}</strong> rescue{stats.hashGuidedRescues > 1 ? 's' : ''} performed.
            </div>
          </div>
        </div>
      )}
      
      {stats.erasuresDetected > 0 && (
        <div className="erasure-info">
          <div className="erasure-label">Erasures Detected:</div>
          <div className="erasure-value">{stats.erasuresDetected} shard{stats.erasuresDetected > 1 ? 's' : ''}</div>
          <div className="erasure-note">
            Known bad positions allow 2x better error correction
          </div>
        </div>
      )}
      
      <div className="technical-details">
        <details>
          <summary>Technical Details</summary>
          <div className="details-content">
            <div className="detail-row">
              <span className="detail-label">Total Retries:</span>
              <span className="detail-value">{stats.totalRetries}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Erasure Detection:</span>
              <span className="detail-value">
                {stats.erasuresDetected > 0 ? 'Active' : 'Not needed'}
              </span>
            </div>
            <div className="detail-row">
              <span className="detail-label">RS Mode:</span>
              <span className="detail-value">
                {stats.shardsRecovered > 0 ? 'Erasure-aware' : 'Standard'}
              </span>
            </div>
          </div>
        </details>
      </div>
      
      {overallSuccess && (
        <div className="success-message">
          <p>
            <strong>✓ Perfect Recovery!</strong> Git repository integrity verified.
            {stats.shardsRecovered > 0 && (
              <> Successfully recovered despite {stats.shardsRecovered} missing shard{stats.shardsRecovered > 1 ? 's' : ''}.</>
            )}
          </p>
        </div>
      )}
    </div>
  );
};

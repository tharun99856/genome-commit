import React, { useState } from 'react';
import './contaminated-lab.css';
import { LabHeader } from './components/LabHeader';
import { DNAStrandWall } from './components/DNAStrandWall';
import { NoiseControls } from './components/NoiseControls';
import { ConstraintMeters } from './components/ConstraintMeters';
import { StatsDashboard } from './components/StatsDashboard';
import { VerdictPanel } from './components/VerdictPanel';
import { encodeWithMetadata } from '../codec/simple-codec';
import { decodeWithMetadata } from '../codec/simple-codec';
import { simulateNoise } from '../noise/simple-simulator';

interface NoiseParams {
  substitutionRate: number;
  dropoutRate: number;
  readsPerStrand: number;
  seed: number;
}

interface ExperimentState {
  originalData: Uint8Array | null;
  encodedStrands: string[] | null;
  encodingMetadata: any | null;
  noisyStrands: string[] | null;
  noiseStats: any | null;
  decodedData: Uint8Array | null;
  decodingMetadata: any | null;
  isSuccess: boolean | null;
  errorMessage?: string;
}

/**
 * 🧟 GENOME COMMIT - MUTATION LAB 🧬
 * Spooky DNA horror theme for Kiroween 2026!
 */
function App() {
  const [stage, setStage] = useState<'setup' | 'encoding' | 'mutating' | 'decoding' | 'verdict'>('setup');
  const [isRunning, setIsRunning] = useState(false);
  const [noiseParams, setNoiseParams] = useState<NoiseParams>({
    substitutionRate: 0.05,
    dropoutRate: 0.03,
    readsPerStrand: 10,
    seed: 666 // 👻 Spooky default seed!
  });
  const [experiment, setExperiment] = useState<ExperimentState>({
    originalData: null,
    encodedStrands: null,
    encodingMetadata: null,
    noisyStrands: null,
    noiseStats: null,
    decodedData: null,
    decodingMetadata: null,
    isSuccess: null
  });

  // Run the mutation experiment!
  const runMutationExperiment = async () => {
    setIsRunning(true);
    setStage('encoding');

    try {
      // Create test data (2KB spooky message repeated)
      const spookyMessage = "FRANKENSTEIN LIVES! DNA MUTATES... THE HORROR BEGINS! 🧟🧬💀";
      const encoder = new TextEncoder();
      const baseMessage = encoder.encode(spookyMessage);
      const testData = new Uint8Array(2048);
      for (let i = 0; i < testData.length; i++) {
        testData[i] = baseMessage[i % baseMessage.length];
      }

      // PHASE 1: Encoding
      await sleep(500);
      const encodeStart = performance.now();
      const { strands: encodedStrands, metadata: encodingMetadata } = encodeWithMetadata(testData);
      const encodeTime = performance.now() - encodeStart;

      setExperiment(prev => ({
        ...prev,
        originalData: testData,
        encodedStrands,
        encodingMetadata: {
          ...encodingMetadata,
          encodingTimeMs: Math.round(encodeTime)
        }
      }));

      // PHASE 2: Mutation
      setStage('mutating');
      await sleep(1000);
      const mutateStart = performance.now();
      const noisyStrands = simulateNoise(encodedStrands, {
        substitutionRate: noiseParams.substitutionRate,
        dropoutRate: noiseParams.dropoutRate,
        readsPerStrand: noiseParams.readsPerStrand,
        seed: noiseParams.seed
      });
      const mutateTime = performance.now() - mutateStart;

      const basesCorrupted = countDifferences(encodedStrands, noisyStrands);
      const totalBases = noisyStrands.reduce((sum: number, s: string) => sum + s.length, 0);

      setExperiment(prev => ({
        ...prev,
        noisyStrands,
        noiseStats: {
          substitutionRate: noiseParams.substitutionRate,
          dropoutRate: noiseParams.dropoutRate,
          readsPerStrand: noiseParams.readsPerStrand,
          strandsAfterDropout: noisyStrands.length,
          basesCorrupted,
          totalBases,
          mutationTimeMs: Math.round(mutateTime)
        }
      }));

      // PHASE 3: Decoding
      setStage('decoding');
      await sleep(1000);
      const decodeStart = performance.now();
      const { data: decodedData, metadata: decodingMetadata } = decodeWithMetadata(noisyStrands);
      const decodeTime = performance.now() - decodeStart;

      // PHASE 4: Verification
      const isSuccess = testData.length === decodedData.length &&
        testData.every((byte, i) => byte === decodedData[i]);

      setExperiment(prev => ({
        ...prev,
        decodedData,
        decodingMetadata: {
          ...decodingMetadata,
          decodingTimeMs: Math.round(decodeTime)
        },
        isSuccess
      }));

      setStage('verdict');
    } catch (error) {
      setExperiment(prev => ({
        ...prev,
        isSuccess: false,
        errorMessage: error instanceof Error ? error.message : 'Unknown error'
      }));
      setStage('verdict');
    } finally {
      setIsRunning(false);
    }
  };

  const reset = () => {
    setStage('setup');
    setIsRunning(false);
    setExperiment({
      originalData: null,
      encodedStrands: null,
      encodingMetadata: null,
      noisyStrands: null,
      noiseStats: null,
      decodedData: null,
      decodingMetadata: null,
      isSuccess: null
    });
  };

  // Build stats for dashboard
  const stats = {
    encoding: experiment.encodingMetadata ? {
      originalBytes: experiment.originalData?.length || 0,
      totalStrands: experiment.encodedStrands?.length || 0,
      redundancyFactor: experiment.encodingMetadata.redundancyFactor,
      constraintPasses: experiment.encodingMetadata.constraintPasses,
      avgSaltIterations: experiment.encodingMetadata.avgSaltIterations,
      encodingTimeMs: experiment.encodingMetadata.encodingTimeMs || 0
    } : undefined,
    noise: experiment.noiseStats,
    decoding: experiment.decodingMetadata ? {
      consensusAccuracy: experiment.decodingMetadata.consensusAccuracy,
      strandsRecovered: experiment.decodingMetadata.strandsDecoded,
      decodingTimeMs: experiment.decodingMetadata.decodingTimeMs || 0,
      recoveredBytes: experiment.decodedData?.length || 0
    } : undefined
  };

  const displayStrands = experiment.noisyStrands || experiment.encodedStrands || [];
  const hasConstraintData = !!experiment.encodingMetadata;

  return (
    <div className="app spooky-bg">
      <LabHeader />
      
      <main className="lab-main">
        {/* Mutation Controls */}
        <section className="control-panel lab-surface">
          <h2 className="section-title">🧪 Mutation Chamber Controls</h2>
          <NoiseControls 
            params={{ ...noiseParams, seed: noiseParams.seed }}
            onChange={(params) => setNoiseParams({ ...params, seed: params.seed || 666 })}
            disabled={stage !== 'setup'}
          />
          
          <div className="action-buttons">
            {stage === 'setup' && (
              <button 
                className="btn-primary spooky-btn"
                onClick={runMutationExperiment}
                disabled={isRunning}
              >
                🧟 START MUTATION EXPERIMENT 🧟
              </button>
            )}
            {stage === 'verdict' && (
              <button 
                className="btn-secondary"
                onClick={reset}
              >
                🔄 RESET EXPERIMENT
              </button>
            )}
          </div>
        </section>

        {/* DNA Strand Visualization */}
        {displayStrands.length > 0 && (
          <section className="dna-wall-section">
            <DNAStrandWall 
              strands={displayStrands.slice(0, 20)}
              highlightMutations={stage === 'mutating' || stage === 'decoding' || stage === 'verdict'}
            />
          </section>
        )}

        {/* Constraint Meters */}
        {hasConstraintData && (
          <ConstraintMeters 
            gcContent={experiment.encodingMetadata!.avgGCContent}
            maxRun={experiment.encodingMetadata!.maxHomopolymerRun}
          />
        )}

        {/* Live Stats */}
        {(stats.encoding || stats.noise || stats.decoding) && (
          <StatsDashboard 
            stats={stats}
          />
        )}

        {/* Final Verdict */}
        <VerdictPanel 
          isSuccess={experiment.isSuccess}
          originalData={experiment.originalData}
          recoveredData={experiment.decodedData}
          errorMessage={experiment.errorMessage}
        />

        {/* Spooky Instructions */}
        {stage === 'setup' && !isRunning && (
          <section className="intro-panel lab-surface">
            <h2>🧟 Welcome to the Mutation Lab 🧬</h2>
            <p className="spooky-text">
              Witness the HORROR of DNA corruption... and the MIRACLE of error correction!
            </p>
            <div className="experiment-steps">
              <div className="step">
                <span className="step-num">1️⃣</span>
                <span>Encode message into DNA strands</span>
              </div>
              <div className="step">
                <span className="step-num">2️⃣</span>
                <span>MUTATE with substitution errors & dropout</span>
              </div>
              <div className="step">
                <span className="step-num">3️⃣</span>
                <span>Watch consensus voting HEAL the mutations!</span>
              </div>
              <div className="step">
                <span className="step-num">4️⃣</span>
                <span>Verify BIT-PERFECT recovery</span>
              </div>
            </div>
            <p className="warning-text">
              ⚠️ ALL SIMULATED - No actual DNA was harmed in this experiment ⚠️
            </p>
          </section>
        )}

        {/* Stage Indicator */}
        {stage !== 'setup' && (
          <div className="stage-indicator">
            {stage === 'encoding' && '🧬 ENCODING...'}
            {stage === 'mutating' && '☣️ MUTATING...'}
            {stage === 'decoding' && '⚡ DECODING...'}
            {stage === 'verdict' && (experiment.isSuccess ? '✅ SUCCESS' : '❌ FAILED')}
          </div>
        )}
      </main>
    </div>
  );
}

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

function countDifferences(original: string[], mutated: string[]): number {
  let diffs = 0;
  const minLen = Math.min(original.length, mutated.length);
  for (let i = 0; i < minLen; i++) {
    const orig = original[i];
    const mut = mutated[i];
    const len = Math.min(orig.length, mut.length);
    for (let j = 0; j < len; j++) {
      if (orig[j] !== mut[j]) diffs++;
    }
  }
  return diffs;
}

export default App;

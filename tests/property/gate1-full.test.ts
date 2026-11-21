/**
 * Gate 1 Full Pipeline Test
 * 2KB data through complete encode → noise → decode pipeline
 */

import { describe, it, expect } from 'vitest';
import { encodeWithMetadata } from '../../src/codec/encoder';
import { decodeWithMetadata } from '../../src/codec/decoder';
import { simulateNoise } from '../../src/noise/simulator';

describe('Gate 1: Full Pipeline', () => {
  /**
   * Create deterministic test data
   */
  function createTestData(size: number, seed: number): Uint8Array {
    const data = new Uint8Array(size);
    let state = seed;
    
    for (let i = 0; i < size; i++) {
      state = (state * 1103515245 + 12345) & 0x7fffffff;
      data[i] = state % 256;
    }
    
    return data;
  }

  it('GATE 1: 2KB lossless with 5% substitution + 3% dropout', () => {
    console.log('\n🎯 GATE 1 FULL TEST STARTING...\n');
    
    const original = createTestData(2048, 42);
    console.log(`✓ Created ${original.length} bytes of test data`);
    
    // === ENCODE ===
    const startEncode = Date.now();
    const encoded = encodeWithMetadata(original, { redundancy: 10 });
    const encodeTime = Date.now() - startEncode;
    
    console.log(`✓ Encoded to ${encoded.oligos.length} oligos in ${encodeTime}ms`);
    console.log(`  - Redundancy: ${encoded.stats.redundancyFactor}x`);
    console.log(`  - Avg screening attempts: ${encoded.stats.averageScreeningAttempts.toFixed(1)}`);
    console.log(`  - All constraints passed: ${encoded.stats.allConstraintsPassed}`);
    
    expect(encoded.stats.allConstraintsPassed).toBe(true);
    expect(encoded.oligos.length).toBe(original.length * 10);
    
    // === SIMULATE NOISE ===
    const startNoise = Date.now();
    const noisy = simulateNoise(encoded.oligos, {
      substitutionRate: 0.05,  // Gate 1 spec
      dropoutRate: 0.03,       // Gate 1 spec
      readsPerStrand: 10,      // Gate 1 spec
      seed: 12345
    });
    const noiseTime = Date.now() - startNoise;
    
    console.log(`✓ Simulated noise in ${noiseTime}ms`);
    console.log(`  - Original oligos: ${noisy.stats.originalCount}`);
    console.log(`  - Dropped: ${noisy.stats.droppedCount} (${(noisy.stats.dropoutPercent * 100).toFixed(2)}%)`);
    console.log(`  - Surviving: ${noisy.stats.survivingCount}`);
    console.log(`  - Total reads: ${noisy.stats.totalReads}`);
    console.log(`  - Substitutions injected: ${noisy.stats.substitutionsInjected}`);
    console.log(`  - Positions corrected by consensus: ${noisy.stats.positionsCorrected}`);
    console.log(`  - Effective error rate: ${(noisy.stats.effectiveErrorRate * 100).toFixed(4)}%`);
    
    expect(noisy.stats.effectiveErrorRate).toBeLessThan(0.01); // <1% after consensus
    
    // === DECODE ===
    const startDecode = Date.now();
    const decoded = decodeWithMetadata(noisy.consensus);
    const decodeTime = Date.now() - startDecode;
    
    console.log(`✓ Decoded in ${decodeTime}ms`);
    console.log(`  - Oligos received: ${decoded.stats.oligosReceived}`);
    console.log(`  - Bytes recovered: ${decoded.stats.bytesRecovered}`);
    console.log(`  - Avg copies per byte: ${decoded.stats.averageCopiesPerByte.toFixed(1)}`);
    console.log(`  - Decode success: ${decoded.success}`);
    
    expect(decoded.success).toBe(true);
    expect(decoded.data.length).toBe(original.length);
    
    // === VERIFY BIT-PERFECT ===
    expect(decoded.data).toEqual(original);
    
    console.log(`\n🎉 GATE 1 TEST PASSED! BIT-PERFECT RECOVERY!\n`);
    console.log(`Total time: ${encodeTime + noiseTime + decodeTime}ms`);
  });

  it('GATE 1: 100 trials - OFFICIAL VALIDATION', () => {
    const numTrials = 100;
    const results: Array<{ passed: boolean; dropped: number; effectiveError: number }> = [];
    
    console.log(`\n🎯 GATE 1 OFFICIAL: Running ${numTrials} trials with 2KB bundles...\n`);
    
    const startTime = Date.now();
    
    for (let trial = 0; trial < numTrials; trial++) {
      const original = createTestData(2048, 10000 + trial);
      
      // Encode
      const encoded = encodeWithMetadata(original, { redundancy: 10 });
      
      if (!encoded.stats.allConstraintsPassed) {
        results.push({ passed: false, dropped: 0, effectiveError: 1.0 });
        continue;
      }
      
      // Noise (Gate 1 spec: 5% sub + 3% dropout + 10 reads)
      const noisy = simulateNoise(encoded.oligos, {
        substitutionRate: 0.05,
        dropoutRate: 0.03,
        readsPerStrand: 10,
        seed: 50000 + trial
      });
      
      // Decode
      const decoded = decodeWithMetadata(noisy.consensus);
      
      // Verify bit-perfect
      const passed = decoded.success && 
                     decoded.data.length === original.length &&
                     decoded.data.every((byte, i) => byte === original[i]);
      
      results.push({
        passed,
        dropped: noisy.stats.droppedCount,
        effectiveError: noisy.stats.effectiveErrorRate
      });
      
      if ((trial + 1) % 10 === 0) {
        const passedSoFar = results.filter(r => r.passed).length;
        console.log(`  Progress: ${trial + 1}/${numTrials} (${passedSoFar}/${trial + 1} passed)`);
      }
    }
    
    const elapsed = Date.now() - startTime;
    const passedCount = results.filter(r => r.passed).length;
    const avgDropped = results.reduce((sum, r) => sum + r.dropped, 0) / results.length;
    const avgError = results.reduce((sum, r) => sum + r.effectiveError, 0) / results.length;
    
    console.log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
    console.log(`🎯 GATE 1 RESULTS:`);
    console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
    console.log(`Trials:           ${numTrials}`);
    console.log(`Passed:           ${passedCount}/${numTrials} (${(passedCount / numTrials * 100).toFixed(1)}%)`);
    console.log(`Failed:           ${numTrials - passedCount}`);
    console.log(`Avg dropout:      ${avgDropped.toFixed(0)} oligos (${(avgDropped / 20480 * 100).toFixed(2)}%)`);
    console.log(`Avg eff. error:   ${(avgError * 100).toFixed(4)}%`);
    console.log(`Total time:       ${elapsed}ms (${(elapsed / numTrials).toFixed(0)}ms/trial)`);
    console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`);
    
    if (passedCount === numTrials) {
      console.log(`🏆🏆🏆 GATE 1 PASSED: ${numTrials}/${numTrials} LOSSLESS! 🏆🏆🏆\n`);
    } else {
      console.log(`❌ GATE 1 FAILED: Only ${passedCount}/${numTrials} passed\n`);
    }
    
    // Gate 1 requirement: 100/100 must pass
    expect(passedCount).toBe(numTrials);
  });

  it('GATE 1: Stress test with higher dropout', () => {
    const original = createTestData(1024, 999);
    
    const encoded = encodeWithMetadata(original, { redundancy: 10 });
    
    // Higher dropout (5%) - still should pass with 10x redundancy
    const noisy = simulateNoise(encoded.oligos, {
      substitutionRate: 0.05,
      dropoutRate: 0.05,  // Increased
      readsPerStrand: 10,
      seed: 7777
    });
    
    const decoded = decodeWithMetadata(noisy.consensus);
    
    expect(decoded.success).toBe(true);
    expect(decoded.data).toEqual(original);
    
    console.log(`✓ Survived ${noisy.stats.droppedCount} dropouts (${(noisy.stats.droppedCount / noisy.stats.originalCount * 100).toFixed(1)}%)`);
  });
});

/**
 * Comprehensive 100-Trial Property Tests
 * Validates system robustness across random conditions
 */

import { describe, it, expect } from 'vitest';
import * as path from 'path';
import * as crypto from 'crypto';
import {
  encodeGitRepo,
  estimateEncoding
} from '../../src/codec/encoder-v2';
import {
  decodeGitBundle
} from '../../src/codec/decoder-v2';
import { simulateNoise } from '../../src/noise/simulator';
import type { OligoV2 } from '../../src/codec/encoder-v2';

describe('100-Trial Property Tests', () => {
  const testRepoPath = path.join(process.cwd(), 'test-repos', 'test-repo');
  
  it('100 trials: varying dropout rates (0-5%)', async () => {
    console.log(`\n${'='.repeat(70)}`);
    console.log(`🧪 PROPERTY TEST: 100 Trials with Varying Dropout`);
    console.log(`${'='.repeat(70)}\n`);
    
    // Encode ONCE and reuse
    console.log(`Encoding test repository once...`);
    const encoded = await encodeGitRepo(testRepoPath, { redundancy: 1.5 });
    console.log(`✓ Encoded to ${encoded.oligos.length} oligos\n`);
    
    const results: Array<{
      trial: number;
      dropoutRate: number;
      actualDropped: number;
      success: boolean;
      gitVerified: boolean;
    }> = [];
    
    const startTime = Date.now();
    
    for (let trial = 0; trial < 100; trial++) {
      // Vary dropout rate: 0% to 5%
      const dropoutRate = (trial % 50) / 1000; // 0.000 to 0.050
      
      // Convert to old format
      const oligosOld = encoded.oligos.map(o => ({
        index: o.index,
        sequence: o.sequence,
        payload: o.payload,
        salt: o.salt,
        length: o.length
      }));
      
      // Simulate noise
      const noisy = simulateNoise(oligosOld, {
        substitutionRate: 0.05,
        dropoutRate,
        readsPerStrand: 10,
        seed: 10000 + trial
      });
      
      // Convert back
      const noisyV2: OligoV2[] = noisy.consensus.map(o => {
        const orig = encoded.oligos.find(orig => orig.index === o.index);
        return {
          ...o,
          shardIndex: orig?.shardIndex ?? o.index,
          isParityShard: orig?.isParityShard ?? false
        };
      });
      
      // Decode
      const decoded = await decodeGitBundle(noisyV2, {
        rsConfig: encoded.rsConfig,
        chunkMap: encoded.chunkMap,
        bundleSize: encoded.bundleInfo.size
      });
      
      results.push({
        trial,
        dropoutRate,
        actualDropped: noisy.stats.droppedCount,
        success: decoded.success,
        gitVerified: decoded.stats.gitVerificationPassed
      });
      
      if ((trial + 1) % 10 === 0) {
        const passedSoFar = results.filter(r => r.success).length;
        console.log(`  Progress: ${trial + 1}/100 (${passedSoFar}/${trial + 1} passed)`);
      }
    }
    
    const elapsed = Date.now() - startTime;
    
    // Analyze results
    const passed = results.filter(r => r.success).length;
    const gitVerified = results.filter(r => r.gitVerified).length;
    const avgDropped = results.reduce((sum, r) => sum + r.actualDropped, 0) / results.length;
    
    console.log(`\n${'='.repeat(70)}`);
    console.log(`RESULTS:`);
    console.log(`${'='.repeat(70)}`);
    console.log(`Trials: 100`);
    console.log(`Passed: ${passed}/100 (${passed}%)`);
    console.log(`Git verified: ${gitVerified}/100 (${gitVerified}%)`);
    console.log(`Avg dropped: ${avgDropped.toFixed(1)} oligos`);
    console.log(`Time: ${elapsed}ms (${(elapsed / 100).toFixed(0)}ms/trial)`);
    console.log(`${'='.repeat(70)}\n`);
    
    // Assertions
    expect(passed).toBeGreaterThanOrEqual(95); // 95% success rate minimum
    expect(gitVerified).toBeGreaterThanOrEqual(95);
  }, 120000); // 2 minute timeout
  
  it('100 trials: varying substitution rates (0-10%)', async () => {
    console.log(`\n${'='.repeat(70)}`);
    console.log(`🧪 PROPERTY TEST: 100 Trials with Varying Substitution`);
    console.log(`${'='.repeat(70)}\n`);
    
    // Encode once
    console.log(`Encoding test repository once...`);
    const encoded = await encodeGitRepo(testRepoPath, { redundancy: 1.5 });
    console.log(`✓ Encoded to ${encoded.oligos.length} oligos\n`);
    
    const results: Array<{
      trial: number;
      subRate: number;
      effectiveError: number;
      success: boolean;
    }> = [];
    
    for (let trial = 0; trial < 100; trial++) {
      // Vary substitution: 0% to 10%
      const subRate = (trial % 100) / 1000; // 0.000 to 0.100
      
      const oligosOld = encoded.oligos.map(o => ({
        index: o.index,
        sequence: o.sequence,
        payload: o.payload,
        salt: o.salt,
        length: o.length
      }));
      
      const noisy = simulateNoise(oligosOld, {
        substitutionRate: subRate,
        dropoutRate: 0.01, // Fixed low dropout
        readsPerStrand: 10,
        seed: 20000 + trial
      });
      
      const noisyV2: OligoV2[] = noisy.consensus.map(o => {
        const orig = encoded.oligos.find(orig => orig.index === o.index);
        return {
          ...o,
          shardIndex: orig?.shardIndex ?? o.index,
          isParityShard: orig?.isParityShard ?? false
        };
      });
      
      const decoded = await decodeGitBundle(noisyV2, {
        rsConfig: encoded.rsConfig,
        chunkMap: encoded.chunkMap,
        bundleSize: encoded.bundleInfo.size
      });
      
      results.push({
        trial,
        subRate,
        effectiveError: noisy.stats.effectiveErrorRate,
        success: decoded.success
      });
      
      if ((trial + 1) % 10 === 0) {
        const passedSoFar = results.filter(r => r.success).length;
        console.log(`  Progress: ${trial + 1}/100 (${passedSoFar}/${trial + 1} passed)`);
      }
    }
    
    const passed = results.filter(r => r.success).length;
    const avgEffective = results.reduce((sum, r) => sum + r.effectiveError, 0) / results.length;
    
    console.log(`\n${'='.repeat(70)}`);
    console.log(`RESULTS:`);
    console.log(`${'='.repeat(70)}`);
    console.log(`Passed: ${passed}/100 (${passed}%)`);
    console.log(`Avg effective error: ${(avgEffective * 100).toFixed(4)}%`);
    console.log(`${'='.repeat(70)}\n`);
    
    expect(passed).toBeGreaterThanOrEqual(95);
  }, 120000);
  
  it('stress test: maximum RS capacity', async () => {
    console.log(`\n${'='.repeat(70)}`);
    console.log(`🧪 STRESS TEST: Maximum RS Capacity`);
    console.log(`${'='.repeat(70)}\n`);
    
    const encoded = await encodeGitRepo(testRepoPath, { redundancy: 1.3 }); // Lower redundancy
    
    const maxErasures = encoded.rsConfig.parityShards;
    console.log(`RS capacity: ${maxErasures} erasures`);
    
    // Test at various percentages of capacity
    const capacityTests = [0.5, 0.7, 0.9, 0.95];
    
    for (const pct of capacityTests) {
      const dropoutRate = (maxErasures * pct) / encoded.oligos.length;
      
      console.log(`\nTesting at ${(pct * 100).toFixed(0)}% capacity (${(dropoutRate * 100).toFixed(1)}% dropout)...`);
      
      const oligosOld = encoded.oligos.map(o => ({
        index: o.index,
        sequence: o.sequence,
        payload: o.payload,
        salt: o.salt,
        length: o.length
      }));
      
      const noisy = simulateNoise(oligosOld, {
        substitutionRate: 0.0,
        dropoutRate: Math.min(dropoutRate, 0.15), // Cap at 15%
        readsPerStrand: 10,
        seed: 30000
      });
      
      const noisyV2: OligoV2[] = noisy.consensus.map(o => {
        const orig = encoded.oligos.find(orig => orig.index === o.index);
        return {
          ...o,
          shardIndex: orig?.shardIndex ?? o.index,
          isParityShard: orig?.isParityShard ?? false
        };
      });
      
      const decoded = await decodeGitBundle(noisyV2, {
        rsConfig: encoded.rsConfig,
        chunkMap: encoded.chunkMap,
        bundleSize: encoded.bundleInfo.size
      });
      
      console.log(`  Dropped: ${noisy.stats.droppedCount} oligos`);
      console.log(`  Result: ${decoded.success ? '✅ SUCCESS' : '❌ FAILED'}`);
      
      if (pct <= 0.9) {
        // Should succeed at 90% capacity or less
        expect(decoded.success).toBe(true);
      }
    }
  });
  
  it('performance benchmark: encode/decode speed', async () => {
    console.log(`\n${'='.repeat(70)}`);
    console.log(`⚡ PERFORMANCE BENCHMARK`);
    console.log(`${'='.repeat(70)}\n`);
    
    const trials = 10;
    const encodeTimes: number[] = [];
    const decodeTimes: number[] = [];
    
    for (let i = 0; i < trials; i++) {
      // Encode
      const encodeStart = Date.now();
      const encoded = await encodeGitRepo(testRepoPath, { redundancy: 1.5 });
      const encodeTime = Date.now() - encodeStart;
      encodeTimes.push(encodeTime);
      
      // Decode (no noise)
      const decodeStart = Date.now();
      await decodeGitBundle(encoded.oligos, {
        rsConfig: encoded.rsConfig,
        chunkMap: encoded.chunkMap,
        bundleSize: encoded.bundleInfo.size
      });
      const decodeTime = Date.now() - decodeStart;
      decodeTimes.push(decodeTime);
    }
    
    const avgEncode = encodeTimes.reduce((a, b) => a + b, 0) / trials;
    const avgDecode = decodeTimes.reduce((a, b) => a + b, 0) / trials;
    
    console.log(`Encode (avg): ${avgEncode.toFixed(0)}ms`);
    console.log(`Decode (avg): ${avgDecode.toFixed(0)}ms`);
    console.log(`Total (avg): ${(avgEncode + avgDecode).toFixed(0)}ms`);
    console.log(`\nThroughput: ${(605 / (avgEncode / 1000)).toFixed(0)} bytes/sec`);
    
    // Should be reasonably fast
    expect(avgEncode).toBeLessThan(1000); // < 1 second
    expect(avgDecode).toBeLessThan(500); // < 0.5 seconds
  });
});

/**
 * Simple benchmark without consensus (faster execution)
 */

import { createSimpleBundle } from '../git/simple-bundle';
import { encodeGitBundle } from '../codec/encoder-v2';
import { decodeGitBundle } from '../codec/decoder-v2';
import type { OligoV2 } from '../codec/encoder-v2';

export interface SimpleBenchmarkConfig {
  repoPath: string;
  trials: number;
  dropoutRate: number;
}

/**
 * Simple benchmark: RS with erasure hints (missing shards)
 */
export async function runSimpleBenchmark(config: SimpleBenchmarkConfig) {
  console.log(`\n${'='.repeat(70)}`);
  console.log(`🏁 SIMPLE BENCHMARK`);
  console.log(`${'='.repeat(70)}`);
  console.log(`Trials: ${config.trials}`);
  console.log(`Dropout rate: ${(config.dropoutRate * 100).toFixed(1)}%\n`);
  
  // Create bundle once
  const bundleInfo = createSimpleBundle(config.repoPath);
  console.log(`Bundle size: ${bundleInfo.size} bytes`);
  
  // Encode once
  const encodeResult = encodeGitBundle(bundleInfo.data, { redundancy: 1.5 }, bundleInfo);
  console.log(`Encoded to ${encodeResult.oligos.length} oligos\n`);
  
  let successCount = 0;
  let totalRescues = 0;
  
  for (let trial = 0; trial < config.trials; trial++) {
    // Simulate dropout
    const damaged = simulateDropout(encodeResult.oligos, config.dropoutRate);
    
    // Decode with hash-guided rescue
    const decodeResult = await decodeGitBundle(damaged, {
      rsConfig: encodeResult.rsConfig,
      chunkMap: encodeResult.chunkMap,
      bundleSize: bundleInfo.size,
      maxRetries: 2
    });
    
    if (decodeResult.success && decodeResult.stats.gitVerificationPassed) {
      successCount++;
      totalRescues += decodeResult.stats.hashGuidedRescues;
    }
    
    process.stdout.write(`\rTrial ${trial + 1}/${config.trials}: ${successCount} successes`);
  }
  
  console.log(`\n`);
  console.log(`${'='.repeat(70)}`);
  console.log(`📊 RESULTS`);
  console.log(`${'='.repeat(70)}`);
  console.log(`Success rate: ${(successCount / config.trials * 100).toFixed(1)}% (${successCount}/${config.trials})`);
  console.log(`Hash-guided rescues: ${totalRescues}`);
  console.log(`Average erasures detected: ${(encodeResult.oligos.length * config.dropoutRate).toFixed(1)} shards`);
}

/**
 * Simulate dropout only (no substitution)
 */
function simulateDropout(oligos: OligoV2[], dropoutRate: number): OligoV2[] {
  return oligos.filter(() => Math.random() >= dropoutRate);
}

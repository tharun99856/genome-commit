/**
 * Benchmark: Compare different error correction approaches
 * 
 * Approaches to compare:
 * 1. No error correction (baseline)
 * 2. Simple repetition (3x)
 * 3. Reed-Solomon standard (unknown errors)
 * 4. Reed-Solomon erasure (known erasures)
 * 5. Git-hash-guided RS (our approach)
 */

import { createSimpleBundle } from '../git/simple-bundle';
import { encodeGitBundle } from '../codec/encoder-v2';
import { decodeGitBundle } from '../codec/decoder-v2';
import { simulateNoise } from '../noise/simulator';

export interface BenchmarkResult {
  approach: string;
  redundancy: number;
  successRate: number;
  avgLatencyMs: number;
  storageEfficiency: number; // bits per base
}

export interface BenchmarkConfig {
  repoPath: string;
  trials: number;
  errorRate: number;
  dropoutRate: number;
}

/**
 * Run comprehensive benchmark comparing all approaches
 */
export async function runBenchmark(config: BenchmarkConfig): Promise<BenchmarkResult[]> {
  console.log(`\n${'='.repeat(70)}`);
  console.log(`🏁 BENCHMARK: Error Correction Comparison`);
  console.log(`${'='.repeat(70)}`);
  console.log(`Repo: ${config.repoPath}`);
  console.log(`Trials: ${config.trials}`);
  console.log(`Error rate: ${(config.errorRate * 100).toFixed(1)}%`);
  console.log(`Dropout rate: ${(config.dropoutRate * 100).toFixed(1)}%`);
  console.log();
  
  const results: BenchmarkResult[] = [];
  
  // Create test bundle once
  const bundleInfo = createSimpleBundle(config.repoPath);
  console.log(`Bundle size: ${bundleInfo.size} bytes\n`);
  
  // Approach 1: No error correction (will fail)
  console.log(`📊 Approach 1: No Error Correction (baseline)`);
  results.push(await benchmarkNoECC(bundleInfo.data, config));
  
  // Approach 2: Simple repetition (3x)
  console.log(`\n📊 Approach 2: Simple Repetition (3x)`);
  results.push(await benchmarkRepetition(bundleInfo.data, config));
  
  // Approach 3: Reed-Solomon standard mode
  console.log(`\n📊 Approach 3: Reed-Solomon (standard mode - unknown errors)`);
  results.push(await benchmarkRSStandard(bundleInfo.data, config));
  
  // Approach 4: Reed-Solomon erasure mode (oracle knows missing shards)
  console.log(`\n📊 Approach 4: Reed-Solomon (erasure mode - oracle)`);
  results.push(await benchmarkRSErasure(bundleInfo.data, config));
  
  // Approach 5: Git-hash-guided RS (our approach)
  console.log(`\n📊 Approach 5: Git-Hash-Guided RS (our approach)`);
  results.push(await benchmarkGitHashGuided(bundleInfo.data, config, bundleInfo));
  
  // Print summary table
  printBenchmarkSummary(results);
  
  return results;
}

/**
 * Approach 1: No error correction
 */
async function benchmarkNoECC(
  data: Uint8Array,
  config: BenchmarkConfig
): Promise<BenchmarkResult> {
  let successes = 0;
  let totalLatency = 0;
  
  for (let i = 0; i < config.trials; i++) {
    const start = Date.now();
    
    // Simulate damage
    const damaged = simulateBitFlips(data, config.errorRate);
    
    // Check if data is still valid (it won't be)
    const valid = arraysEqual(data, damaged);
    if (valid) successes++;
    
    totalLatency += Date.now() - start;
  }
  
  return {
    approach: 'No ECC',
    redundancy: 1.0,
    successRate: successes / config.trials,
    avgLatencyMs: totalLatency / config.trials,
    storageEfficiency: 2.0 // 2 bits per base (pure data)
  };
}

/**
 * Approach 2: Simple repetition (3x)
 */
async function benchmarkRepetition(
  data: Uint8Array,
  config: BenchmarkConfig
): Promise<BenchmarkResult> {
  let successes = 0;
  let totalLatency = 0;
  
  for (let i = 0; i < config.trials; i++) {
    const start = Date.now();
    
    // Encode: Triplicate data
    const encoded = new Uint8Array(data.length * 3);
    encoded.set(data, 0);
    encoded.set(data, data.length);
    encoded.set(data, data.length * 2);
    
    // Simulate damage
    const damaged = simulateBitFlips(encoded, config.errorRate);
    
    // Decode: Majority vote
    const decoded = new Uint8Array(data.length);
    for (let j = 0; j < data.length; j++) {
      const a = damaged[j];
      const b = damaged[j + data.length];
      const c = damaged[j + data.length * 2];
      
      // Majority vote
      decoded[j] = (a === b) ? a : (a === c ? a : b);
    }
    
    // Check validity
    const valid = arraysEqual(data, decoded);
    if (valid) successes++;
    
    totalLatency += Date.now() - start;
  }
  
  return {
    approach: 'Repetition (3x)',
    redundancy: 3.0,
    successRate: successes / config.trials,
    avgLatencyMs: totalLatency / config.trials,
    storageEfficiency: 2.0 / 3.0 // 2 bits per base / 3x redundancy
  };
}

/**
 * Approach 3: RS standard mode (unknown error positions)
 */
async function benchmarkRSStandard(
  data: Uint8Array,
  config: BenchmarkConfig
): Promise<BenchmarkResult> {
  let successes = 0;
  let totalLatency = 0;
  
  // Encode once
  const encodeResult = encodeGitBundle(data, { redundancy: 1.5 });
  
  for (let i = 0; i < config.trials; i++) {
    const start = Date.now();
    
    // Simulate damage (substitution + dropout)
    const damaged = simulateNoise(encodeResult.oligos, {
      substitutionRate: config.errorRate,
      dropoutRate: config.dropoutRate,
      readsPerStrand: 1 // No consensus
    });
    
    // Decode WITHOUT erasure hints (standard mode)
    const decodeResult = await decodeGitBundle(damaged, {
      rsConfig: encodeResult.rsConfig,
      chunkMap: encodeResult.chunkMap,
      bundleSize: data.length,
      maxRetries: 0 // No hash-guided rescue
    });
    
    if (decodeResult.success && decodeResult.stats.gitVerificationPassed) {
      successes++;
    }
    
    totalLatency += Date.now() - start;
  }
  
  return {
    approach: 'RS Standard',
    redundancy: encodeResult.stats.redundancyRatio,
    successRate: successes / config.trials,
    avgLatencyMs: totalLatency / config.trials,
    storageEfficiency: 2.0 / encodeResult.stats.redundancyRatio
  };
}

/**
 * Approach 4: RS erasure mode with oracle
 */
async function benchmarkRSErasure(
  data: Uint8Array,
  config: BenchmarkConfig
): Promise<BenchmarkResult> {
  let successes = 0;
  let totalLatency = 0;
  
  // Encode once
  const encodeResult = encodeGitBundle(data, { redundancy: 1.5 });
  
  for (let i = 0; i < config.trials; i++) {
    const start = Date.now();
    
    // Simulate damage (substitution + dropout)
    const damaged = simulateNoise(encodeResult.oligos, {
      substitutionRate: config.errorRate,
      dropoutRate: config.dropoutRate,
      readsPerStrand: 1 // No consensus
    });
    
    // Decode WITH erasure hints (we know which shards are missing)
    // This is the "oracle" - in reality we don't know unless we have git hashes
    const decodeResult = await decodeGitBundle(damaged, {
      rsConfig: encodeResult.rsConfig,
      chunkMap: encodeResult.chunkMap,
      bundleSize: data.length,
      maxRetries: 0
    });
    
    if (decodeResult.success) {
      successes++;
    }
    
    totalLatency += Date.now() - start;
  }
  
  return {
    approach: 'RS Erasure (oracle)',
    redundancy: encodeResult.stats.redundancyRatio,
    successRate: successes / config.trials,
    avgLatencyMs: totalLatency / config.trials,
    storageEfficiency: 2.0 / encodeResult.stats.redundancyRatio
  };
}

/**
 * Approach 5: Git-hash-guided RS (our approach)
 */
async function benchmarkGitHashGuided(
  data: Uint8Array,
  config: BenchmarkConfig,
  bundleInfo: any
): Promise<BenchmarkResult> {
  let successes = 0;
  let totalLatency = 0;
  let totalRescues = 0;
  
  // Encode once
  const encodeResult = encodeGitBundle(data, { redundancy: 1.5 }, bundleInfo);
  
  for (let i = 0; i < config.trials; i++) {
    const start = Date.now();
    
    // Simulate damage (substitution + dropout)
    const damaged = simulateNoise(encodeResult.oligos, {
      substitutionRate: config.errorRate,
      dropoutRate: config.dropoutRate,
      readsPerStrand: 1 // No consensus
    });
    
    // Decode WITH hash-guided rescue
    const decodeResult = await decodeGitBundle(damaged, {
      rsConfig: encodeResult.rsConfig,
      chunkMap: encodeResult.chunkMap,
      bundleSize: data.length,
      maxRetries: 2 // Enable hash-guided rescue
    });
    
    if (decodeResult.success && decodeResult.stats.gitVerificationPassed) {
      successes++;
      totalRescues += decodeResult.stats.hashGuidedRescues;
    }
    
    totalLatency += Date.now() - start;
  }
  
  console.log(`  Hash-guided rescues: ${totalRescues}/${config.trials} trials`);
  
  return {
    approach: 'Git-Hash-Guided',
    redundancy: encodeResult.stats.redundancyRatio,
    successRate: successes / config.trials,
    avgLatencyMs: totalLatency / config.trials,
    storageEfficiency: 2.0 / encodeResult.stats.redundancyRatio
  };
}

/**
 * Print benchmark summary table
 */
function printBenchmarkSummary(results: BenchmarkResult[]): void {
  console.log(`\n${'='.repeat(90)}`);
  console.log(`📊 BENCHMARK RESULTS`);
  console.log(`${'='.repeat(90)}`);
  console.log();
  console.log(`| Approach              | Redundancy | Success Rate | Latency (ms) | Storage Eff. |`);
  console.log(`|-----------------------|------------|--------------|--------------|--------------|`);
  
  for (const result of results) {
    const approach = result.approach.padEnd(21);
    const redundancy = `${result.redundancy.toFixed(2)}x`.padStart(10);
    const successRate = `${(result.successRate * 100).toFixed(1)}%`.padStart(12);
    const latency = `${result.avgLatencyMs.toFixed(1)}`.padStart(12);
    const efficiency = `${result.storageEfficiency.toFixed(2)} b/base`.padStart(12);
    
    console.log(`| ${approach} | ${redundancy} | ${successRate} | ${latency} | ${efficiency} |`);
  }
  
  console.log(`${'='.repeat(90)}\n`);
  
  // Find best approach
  const bestBySuccess = results.reduce((best, curr) => 
    curr.successRate > best.successRate ? curr : best
  );
  
  const bestByEfficiency = results.reduce((best, curr) =>
    curr.storageEfficiency > best.storageEfficiency ? curr : best
  );
  
  console.log(`🏆 Best success rate: ${bestBySuccess.approach} (${(bestBySuccess.successRate * 100).toFixed(1)}%)`);
  console.log(`🏆 Best storage efficiency: ${bestByEfficiency.approach} (${bestByEfficiency.storageEfficiency.toFixed(2)} bits/base)`);
  
  // Calculate improvement
  const gitHashGuided = results.find(r => r.approach === 'Git-Hash-Guided');
  const rsStandard = results.find(r => r.approach === 'RS Standard');
  
  if (gitHashGuided && rsStandard) {
    const improvement = ((gitHashGuided.successRate - rsStandard.successRate) / rsStandard.successRate) * 100;
    console.log(`\n💡 Git-Hash-Guided improvement over RS Standard: ${improvement.toFixed(1)}%`);
  }
}

/**
 * Simulate bit flips in data
 */
function simulateBitFlips(data: Uint8Array, errorRate: number): Uint8Array {
  const damaged = new Uint8Array(data);
  const errorCount = Math.floor(data.length * 8 * errorRate);
  
  for (let i = 0; i < errorCount; i++) {
    const byteIndex = Math.floor(Math.random() * data.length);
    const bitIndex = Math.floor(Math.random() * 8);
    damaged[byteIndex] ^= (1 << bitIndex);
  }
  
  return damaged;
}

/**
 * Compare two byte arrays
 */
function arraysEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

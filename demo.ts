/**
 * Quick demo script
 */

import { encodeGitRepo } from './src/codec/encoder-v2';
import { decodeGitBundle } from './src/codec/decoder-v2';
import { simulateNoise } from './src/noise/simulator';
import type { OligoV2 } from './src/codec/encoder-v2';

async function demo() {
  console.log(`\n${'='.repeat(70)}`);
  console.log(`🧬 GENOME COMMIT - DEMO`);
  console.log(`${'='.repeat(70)}\n`);
  
  // Encode
  console.log(`Step 1: Encoding git repo...`);
  const encoded = await encodeGitRepo('./test-repos/test-repo', { redundancy: 1.5 });
  
  console.log(`✅ Encoded ${encoded.bundleInfo.size} bytes → ${encoded.oligos.length} oligos`);
  console.log(`   RS: ${encoded.rsConfig.dataShards} data + ${encoded.rsConfig.parityShards} parity shards\n`);
  
  // Damage
  console.log(`Step 2: Simulating 5% substitution + 3% dropout...`);
  const oligosOld = encoded.oligos.map(o => ({
    index: o.index,
    sequence: o.sequence,
    payload: o.payload,
    salt: o.salt,
    length: o.length
  }));
  
  const noisy = simulateNoise(oligosOld, {
    substitutionRate: 0.05,
    dropoutRate: 0.03,
    readsPerStrand: 10,
    seed: 42
  });
  
  console.log(`✅ Damaged: ${noisy.stats.droppedCount} oligos lost, ${noisy.stats.survivingCount} surviving\n`);
  
  // Recover
  console.log(`Step 3: Recovering with RS erasure decoding...`);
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
  
  console.log(`\n${'='.repeat(70)}`);
  console.log(`RESULTS:`);
  console.log(`${'='.repeat(70)}`);
  console.log(`Recovery: ${decoded.success ? '✅ SUCCESS' : '❌ FAILED'}`);
  console.log(`Git verification: ${decoded.stats.gitVerificationPassed ? '✅ PASSED' : '❌ FAILED'}`);
  console.log(`First pass: ${decoded.stats.firstPassSuccess ? '✅' : '❌'}`);
  console.log(`Shards recovered: ${decoded.stats.shardsRecovered}`);
  console.log(`${'='.repeat(70)}\n`);
  
  if (decoded.success) {
    console.log(`🏆 Perfect recovery! Git repository intact despite DNA damage!\n`);
  }
}

demo().catch(console.error);

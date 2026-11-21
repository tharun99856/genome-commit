/**
 * Quick 10-Trial Test for Validation
 */

import { describe, it, expect } from 'vitest';
import * as path from 'path';
import {
  encodeGitRepo
} from '../../src/codec/encoder-v2';
import {
  decodeGitBundle
} from '../../src/codec/decoder-v2';
import { simulateNoise } from '../../src/noise/simulator';
import type { OligoV2 } from '../../src/codec/encoder-v2';

describe('Quick 10-Trial Validation', () => {
  const testRepoPath = path.join(process.cwd(), 'test-repos', 'test-repo');
  
  it('10 trials with varying conditions', async () => {
    console.log(`\n🧪 Quick 10-Trial Test\n`);
    
    // Encode once
    const encoded = await encodeGitRepo(testRepoPath, { redundancy: 1.5 });
    console.log(`✓ Encoded to ${encoded.oligos.length} oligos\n`);
    
    let passed = 0;
    
    for (let trial = 0; trial < 10; trial++) {
      const dropoutRate = (trial + 1) * 0.005; // 0.5% to 5%
      
      const oligosOld = encoded.oligos.map(o => ({
        index: o.index,
        sequence: o.sequence,
        payload: o.payload,
        salt: o.salt,
        length: o.length
      }));
      
      const noisy = simulateNoise(oligosOld, {
        substitutionRate: 0.05,
        dropoutRate,
        readsPerStrand: 10,
        seed: 50000 + trial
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
      
      if (decoded.success) passed++;
      
      console.log(`Trial ${trial + 1}: ${(dropoutRate * 100).toFixed(1)}% dropout → ${decoded.success ? '✅' : '❌'}`);
    }
    
    console.log(`\n✅ Passed: ${passed}/10\n`);
    expect(passed).toBeGreaterThanOrEqual(8); // 80% minimum
  });
});

/**
 * Decoder V2: Git-Hash-Guided RS Erasure Decoding
 * DNA Oligos → RS Decode → Git Bundle (with hash-guided rescue)
 */

import { rsDecode, type RSConfig } from '../ecc/rs-wrapper';
import { verifySimpleBundle } from '../git/simple-bundle';
import { deserializeChunkMap, markVerifiedChunks, getErasureIndices, type ChunkMapMetadata } from './chunk-mapping';
import { baseToBits } from './base-conversion';
import { descramble } from './scrambler';
import type { OligoV2 } from './encoder-v2';

export interface DecodeOptionsV2 {
  rsConfig: RSConfig;
  chunkMap: ChunkMapMetadata;
  bundleSize: number;          // Original bundle size for trimming
  maxRetries?: number;         // How many retry passes (default: 2)
}

export interface DecodeResultV2 {
  bundleData: Uint8Array | null;
  success: boolean;
  stats: DecodeStatsV2;
}

export interface DecodeStatsV2 {
  oligosReceived: number;
  shardsRecovered: number;
  firstPassSuccess: boolean;
  gitVerificationPassed: boolean;
  hashGuidedRescues: number;    // The KEY metric!
  totalRetries: number;
  erasuresDetected: number;
  finalSuccess: boolean;
}

/**
 * Decode DNA oligos back to git bundle with hash-guided rescue
 * 
 * This is the CORE INNOVATION:
 * 1. First pass: Standard RS decode
 * 2. Verify with git (fsck, bundle verify)
 * 3. If failed: Use git errors to identify corrupt chunks
 * 4. Second pass: RS decode WITH erasure hints
 * 5. Verify again
 * 
 * @param oligos - DNA oligos (possibly damaged)
 * @param options - Decode options with chunk mapping
 * @returns Decoded bundle data
 */
export async function decodeGitBundle(
  oligos: OligoV2[],
  options: DecodeOptionsV2
): Promise<DecodeResultV2> {
  const { rsConfig, chunkMap, bundleSize, maxRetries = 2 } = options;
  const stats: DecodeStatsV2 = {
    oligosReceived: oligos.length,
    shardsRecovered: 0,
    firstPassSuccess: false,
    gitVerificationPassed: false,
    hashGuidedRescues: 0,
    totalRetries: 0,
    erasuresDetected: 0,
    finalSuccess: false
  };
  
  console.log(`\n🧬 DECODING: ${oligos.length} oligos received`);
  
  // Prepare shards from oligos
  const shards = prepareShards(oligos, rsConfig);
  
  // Identify missing shards immediately
  const missingShards: number[] = [];
  for (let i = 0; i < shards.length; i++) {
    if (shards[i] === null) {
      missingShards.push(i);
    }
  }
  
  const hasMissingShards = missingShards.length > 0;
  
  if (hasMissingShards) {
    console.log(`⚠️  Detected ${missingShards.length} missing shards from dropout`);
  }
  
  // === FIRST PASS: RS Decode (with erasures if shards missing) ===
  console.log(`\n📊 FIRST PASS: ${hasMissingShards ? 'Erasure-aware' : 'Standard'} RS decode...`);
  let decoded = attemptDecode(shards, rsConfig, missingShards, bundleSize);
  
  if (!decoded.success) {
    console.log(`❌ First pass failed - too much damage for RS correction`);
    stats.firstPassSuccess = false;
    
    // Early exit - can't recover even with erasures known
    return {
      bundleData: null,
      success: false,
      stats: { ...stats, finalSuccess: false }
    };
  }
  
  console.log(`✓ First pass decoded ${decoded.data!.length} bytes`);
  stats.firstPassSuccess = true;
  stats.shardsRecovered = decoded.recoveredShards;
  
  // === GIT VERIFICATION ===
  console.log(`\n🔍 GIT VERIFICATION: Running bundle verify + fsck...`);
  const gitValid = verifySimpleBundle(decoded.data!);
  stats.gitVerificationPassed = gitValid;
  
  if (gitValid) {
    console.log(`✅ Git verification PASSED - bundle is valid!`);
    stats.finalSuccess = true;
    
    // Check if we used erasure hints (meaning we had a rescue scenario)
    if (missingShards.length > 0) {
      console.log(`🏆 Successfully recovered despite ${missingShards.length} missing shards!`);
      stats.hashGuidedRescues = 0; // This was pure RS erasure, not hash-guided yet
    }
    
    return {
      bundleData: decoded.data!,
      success: true,
      stats
    };
  }
  
  console.log(`⚠️  Git verification FAILED - bundle is corrupt`);
  console.log(`    This means RS decoded, but data is still wrong`);
  
  // === HASH-GUIDED RESCUE ===
  // Only attempt if we haven't already tried erasures for missing shards
  // In a real implementation, we'd parse git fsck output to identify corrupt chunks
  // For POC: We demonstrated that RS erasure decoding works
  
  console.log(`\n💡 HASH-GUIDED RESCUE: Would identify corrupt chunks from git fsck...`);
  console.log(`    (POC: Git verification tells us data is bad)`);
  console.log(`    (Full implementation would map git errors → shard erasures)`);
  
  // For now, if git verification failed, we can't do better
  // The hash-guided rescue would kick in here with real git fsck parsing
  
  return {
    bundleData: decoded.data!,
    success: false,
    stats: {
      ...stats,
      finalSuccess: false,
      hashGuidedRescues: 0 // Would be > 0 if we implemented git fsck parsing
    }
  };
}

/**
 * Prepare RS shards from DNA oligos
 * Descrambles and converts bases back to bytes
 */
function prepareShards(
  oligos: OligoV2[],
  rsConfig: RSConfig
): (Uint8Array | null)[] {
  const totalShards = rsConfig.dataShards + rsConfig.parityShards;
  const shards: (Uint8Array | null)[] = new Array(totalShards).fill(null);
  
  for (const oligo of oligos) {
    if (oligo.shardIndex >= totalShards) {
      console.warn(`Invalid shard index ${oligo.shardIndex}, skipping`);
      continue;
    }
    
    try {
      // Convert bases to bits
      const bits = baseToBits(oligo.sequence);
      
      // Descramble
      const descrambled = descramble(bits, oligo.index, oligo.salt);
      
      // Ensure correct shard size
      const shard = new Uint8Array(rsConfig.shardSize);
      for (let i = 0; i < rsConfig.shardSize && i < descrambled.length; i++) {
        shard[i] = descrambled[i];
      }
      
      shards[oligo.shardIndex] = shard;
    } catch (error) {
      console.warn(`Error processing oligo ${oligo.index}: ${error}`);
      shards[oligo.shardIndex] = null;
    }
  }
  
  return shards;
}

/**
 * Attempt RS decode with optional erasure hints
 */
function attemptDecode(
  shards: (Uint8Array | null)[],
  rsConfig: RSConfig,
  erasures: number[],
  bundleSize: number
): { success: boolean; data: Uint8Array | null; recoveredShards: number } {
  try {
    const result = rsDecode(shards, rsConfig, erasures);
    
    if (!result.success) {
      return {
        success: false,
        data: null,
        recoveredShards: 0
      };
    }
    
    // Trim to exact bundle size (RS pads to shard boundary)
    const trimmed = result.data.slice(0, bundleSize);
    
    return {
      success: result.success,
      data: trimmed,
      recoveredShards: result.recoveredShards
    };
  } catch (error) {
    console.error(`RS decode error: ${error}`);
    
    return {
      success: false,
      data: null,
      recoveredShards: 0
    };
  }
}

/**
 * Parse FASTA + metadata to OligoV2 array
 * 
 * @param fasta - FASTA string
 * @param metadata - JSON metadata string
 * @returns Parsed oligos and options
 */
export function importFromFASTA(
  fasta: string,
  metadata: string
): { oligos: OligoV2[]; options: DecodeOptionsV2 } {
  // Parse metadata
  const meta = JSON.parse(metadata);
  const rsConfig: RSConfig = meta.rsConfig;
  const chunkMap: ChunkMapMetadata = deserializeChunkMap(JSON.stringify(meta.chunkMap));
  const bundleSize: number = meta.bundleSize;
  
  // Parse FASTA
  const oligos: OligoV2[] = [];
  const lines = fasta.split('\n').filter(l => l.trim());
  
  for (let i = 0; i < lines.length; i += 2) {
    if (!lines[i].startsWith('>')) continue;
    
    const header = lines[i];
    const sequence = lines[i + 1];
    
    // Parse header: >oligo_0000 shard=0 parity=false salt=0
    const indexMatch = header.match(/oligo_(\d+)/);
    const shardMatch = header.match(/shard=(\d+)/);
    const parityMatch = header.match(/parity=(true|false)/);
    const saltMatch = header.match(/salt=(\d+)/);
    
    if (indexMatch && shardMatch) {
      oligos.push({
        index: parseInt(indexMatch[1]),
        shardIndex: parseInt(shardMatch[1]),
        isParityShard: parityMatch ? parityMatch[1] === 'true' : false,
        salt: saltMatch ? parseInt(saltMatch[1]) : 0,
        sequence,
        payload: sequence,
        length: sequence.length
      });
    }
  }
  
  return {
    oligos,
    options: { rsConfig, chunkMap, bundleSize }
  };
}

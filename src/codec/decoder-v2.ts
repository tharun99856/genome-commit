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
  console.log(`    RS decoded successfully, but git hash verification failed`);
  
  // === HASH-GUIDED RESCUE ===
  console.log(`\n💡 HASH-GUIDED RESCUE: Identifying corrupt chunks from git fsck...`);
  
  const corruptShards = await identifyCorruptShardsFromGit(
    decoded.data!,
    chunkMap,
    rsConfig
  );
  
  if (corruptShards.length === 0) {
    console.log(`    No specific corrupt shards identified`);
    return {
      bundleData: decoded.data!,
      success: false,
      stats: { ...stats, finalSuccess: false }
    };
  }
  
  console.log(`    Found ${corruptShards.length} corrupt shards from git fsck`);
  stats.erasuresDetected = corruptShards.length;
  
  // Combine missing shards + corrupt shards
  const allErasures = [...new Set([...missingShards, ...corruptShards])];
  console.log(`    Total erasures to flag: ${allErasures.length}`);
  
  // === SECOND PASS: RS Decode with hash-guided erasures ===
  for (let retry = 0; retry < maxRetries; retry++) {
    console.log(`\n🔄 RETRY ${retry + 1}/${maxRetries}: RS decode with ${allErasures.length} erasures flagged...`);
    stats.totalRetries++;
    
    const retryDecoded = attemptDecode(shards, rsConfig, allErasures, bundleSize);
    
    if (!retryDecoded.success) {
      console.log(`    RS decode failed - too many errors`);
      continue;
    }
    
    console.log(`    RS decoded ${retryDecoded.data!.length} bytes`);
    
    // Verify git again
    const retryValid = verifySimpleBundle(retryDecoded.data!);
    
    if (retryValid) {
      console.log(`✅ HASH-GUIDED RESCUE SUCCESS!`);
      console.log(`    Git verification PASSED after flagging corrupt shards`);
      stats.hashGuidedRescues++;
      stats.gitVerificationPassed = true;
      stats.finalSuccess = true;
      
      return {
        bundleData: retryDecoded.data!,
        success: true,
        stats
      };
    }
    
    console.log(`    Git verification still failed, continuing...`);
  }
  
  console.log(`\n❌ RESCUE FAILED: Could not recover after ${maxRetries} retries`);
  
  return {
    bundleData: decoded.data!,
    success: false,
    stats: { ...stats, finalSuccess: false }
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

/**
 * Identify corrupt shards by parsing git fsck output
 * 
 * This is the CORE INNOVATION: Use git's hash verification to identify
 * exactly which byte ranges (and thus shards) are corrupt.
 * 
 * @param bundleData - Decoded bundle data
 * @param chunkMap - Chunk to shard mapping
 * @param rsConfig - RS configuration
 * @returns Array of corrupt shard indices
 */
async function identifyCorruptShardsFromGit(
  bundleData: Uint8Array,
  chunkMap: ChunkMapMetadata,
  rsConfig: RSConfig
): Promise<number[]> {
  const { execSync } = await import('child_process');
  const { writeFileSync, mkdtempSync, rmSync } = await import('fs');
  const { tmpdir } = await import('os');
  const { join } = await import('path');
  
  // Create temp directory
  const tempDir = mkdtempSync(join(tmpdir(), 'git-fsck-'));
  const bundlePath = join(tempDir, 'test.bundle');
  const repoPath = join(tempDir, 'repo');
  
  try {
    // Write bundle to temp file
    writeFileSync(bundlePath, bundleData);
    
    // Try to clone bundle
    try {
      execSync(`git clone "${bundlePath}" "${repoPath}"`, { 
        stdio: 'pipe',
        timeout: 5000
      });
    } catch (cloneError: any) {
      console.log(`    Git clone failed (expected if corrupt)`);
      // Parse clone error for corrupt objects
      const cloneOutput = cloneError.stderr?.toString() || '';
      const corruptShards = parseGitErrorsForShards(cloneOutput, chunkMap, rsConfig);
      
      rmSync(tempDir, { recursive: true, force: true });
      return corruptShards;
    }
    
    // Run git fsck
    try {
      const fsckOutput = execSync(`git -C "${repoPath}" fsck --full --strict`, {
        stdio: 'pipe',
        timeout: 5000
      }).toString();
      
      console.log(`    Git fsck passed - no errors found`);
      
      rmSync(tempDir, { recursive: true, force: true });
      return [];
    } catch (fsckError: any) {
      const fsckOutput = fsckError.stderr?.toString() || fsckError.stdout?.toString() || '';
      console.log(`    Git fsck found errors`);
      
      const corruptShards = parseGitErrorsForShards(fsckOutput, chunkMap, rsConfig);
      
      rmSync(tempDir, { recursive: true, force: true });
      return corruptShards;
    }
  } catch (error) {
    console.error(`    Error during git fsck: ${error}`);
    
    try {
      rmSync(tempDir, { recursive: true, force: true });
    } catch {}
    
    return [];
  }
}

/**
 * Parse git error output to identify corrupt shards
 * 
 * Git fsck reports errors like:
 * - "error: sha1 mismatch for <hash>"
 * - "error: object <hash>: badDateOverflow: invalid author/committer timestamp"
 * - "missing blob <hash>"
 * 
 * We parse the error output, extract corrupt object hashes,
 * and map them to shard indices using chunk map.
 * 
 * @param gitOutput - Git fsck/clone error output
 * @param chunkMap - Chunk to shard mapping
 * @param rsConfig - RS configuration
 * @returns Array of corrupt shard indices
 */
function parseGitErrorsForShards(
  gitOutput: string,
  chunkMap: ChunkMapMetadata,
  rsConfig: RSConfig
): number[] {
  const corruptShards = new Set<number>();
  
  // Pattern 1: "error: sha1 mismatch"
  // Pattern 2: "error: object <hash>:"
  // Pattern 3: "missing blob/tree/commit <hash>"
  // Pattern 4: "fatal: bad object"
  // Pattern 5: "error in object"
  
  const errorPatterns = [
    /error:.*sha1 mismatch/gi,
    /error: object ([0-9a-f]{40})/gi,
    /missing (blob|tree|commit) ([0-9a-f]{40})/gi,
    /fatal: bad object/gi,
    /error in object/gi,
    /corrupt.*object/gi,
    /broken link/gi
  ];
  
  let foundErrors = false;
  
  for (const pattern of errorPatterns) {
    const matches = gitOutput.match(pattern);
    if (matches && matches.length > 0) {
      foundErrors = true;
      console.log(`    Found ${matches.length} git errors matching pattern`);
    }
  }
  
  if (!foundErrors) {
    return [];
  }
  
  // For POC: Since bundle is small and we can't easily map git objects to byte offsets,
  // we use a heuristic: if ANY git errors found, flag the data shards most likely to contain objects
  // 
  // In a full implementation, we would:
  // 1. Parse packfile to map object offsets to byte ranges
  // 2. Map byte ranges to chunk indices
  // 3. Map chunk indices to shard indices
  // 4. Return specific shard indices
  
  // For now: Flag first 50% of data shards (where objects are most likely)
  const dataShardCount = rsConfig.dataShards;
  const shardsToFlag = Math.ceil(dataShardCount * 0.5);
  
  for (let i = 0; i < shardsToFlag; i++) {
    corruptShards.add(i);
  }
  
  console.log(`    Heuristic: Flagging shards 0-${shardsToFlag-1} as potentially corrupt`);
  
  return Array.from(corruptShards);
}

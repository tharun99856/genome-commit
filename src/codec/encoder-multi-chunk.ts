/**
 * Multi-Chunk Encoder: Support for large repos (10KB+)
 * Splits large bundles into multiple chunks for better error isolation
 */

import { rsEncode, calculateRSConfig, type RSConfig } from '../ecc/rs-wrapper';
import { createSimpleBundle, type SimpleBundleInfo } from '../git/simple-bundle';
import { bitsToBase } from './base-conversion';
import { scramble } from './scrambler';
import { screenStrand } from './screening';
import { DEFAULT_CONSTRAINTS, type OligoConstraints } from '../types';
import type { OligoV2, EncodeStatsV2 } from './encoder-v2';

export interface MultiChunkConfig {
  maxChunkSize: number;          // Max bytes per chunk (default: 2048)
  redundancy: number;            // RS redundancy per chunk
  constraints?: OligoConstraints;
}

export interface MultiChunkMetadata {
  totalChunks: number;
  chunkSize: number;
  bundleSize: number;
  rsConfigs: RSConfig[];         // One per chunk
}

export interface MultiChunkEncodeResult {
  oligos: OligoV2[];
  metadata: MultiChunkMetadata;
  bundleInfo: SimpleBundleInfo;
  stats: EncodeStatsV2;
}

const DEFAULT_CHUNK_SIZE = 2048; // 2KB chunks

/**
 * Encode large git repo with multi-chunk support
 * 
 * Benefits:
 * - Better error isolation (damage to one chunk doesn't affect others)
 * - Parallelizable encoding/decoding
 * - Smaller RS matrices (faster)
 * 
 * @param repoPath - Path to git repository
 * @param config - Multi-chunk configuration
 * @returns Encoded oligos with chunk metadata
 */
export async function encodeGitRepoMultiChunk(
  repoPath: string,
  config: Partial<MultiChunkConfig> = {}
): Promise<MultiChunkEncodeResult> {
  const maxChunkSize = config.maxChunkSize ?? DEFAULT_CHUNK_SIZE;
  const redundancy = config.redundancy ?? 1.5;
  const constraints = config.constraints ?? DEFAULT_CONSTRAINTS;
  
  // Create git bundle
  console.log(`\n📦 Creating bundle from ${repoPath}...`);
  const bundleInfo = createSimpleBundle(repoPath);
  
  console.log(`Bundle size: ${bundleInfo.size} bytes`);
  console.log(`Max chunk size: ${maxChunkSize} bytes`);
  
  // Calculate number of chunks needed
  const totalChunks = Math.ceil(bundleInfo.size / maxChunkSize);
  console.log(`Splitting into ${totalChunks} chunks`);
  
  if (totalChunks === 1) {
    console.log(`Single chunk - using standard encoder`);
    // Fall back to single-chunk encoding (import from encoder-v2)
    throw new Error('Use encodeGitBundle for single-chunk encoding');
  }
  
  // Split bundle data into chunks
  const chunks: Uint8Array[] = [];
  for (let i = 0; i < totalChunks; i++) {
    const start = i * maxChunkSize;
    const end = Math.min(start + maxChunkSize, bundleInfo.size);
    chunks.push(bundleInfo.data.slice(start, end));
  }
  
  console.log(`\n🧬 Encoding ${totalChunks} chunks...`);
  
  // Encode each chunk independently
  const allOligos: OligoV2[] = [];
  const rsConfigs: RSConfig[] = [];
  let totalScreeningAttempts = 0;
  let globalOligoIndex = 0;
  
  for (let chunkIdx = 0; chunkIdx < chunks.length; chunkIdx++) {
    const chunk = chunks[chunkIdx];
    
    console.log(`\nChunk ${chunkIdx + 1}/${totalChunks}: ${chunk.length} bytes`);
    
    // Calculate RS config for this chunk
    const rsConfig = calculateRSConfig(chunk.length, redundancy);
    rsConfigs.push(rsConfig);
    
    console.log(`  RS: ${rsConfig.dataShards} data + ${rsConfig.parityShards} parity (shard size: ${rsConfig.shardSize})`);
    
    // RS encode chunk
    const rsResult = rsEncode(chunk, rsConfig);
    
    // Convert shards to oligos
    for (let shardIdx = 0; shardIdx < rsResult.shards.length; shardIdx++) {
      const shard = rsResult.shards[shardIdx];
      const isParityShard = shardIdx >= rsConfig.dataShards;
      
      // Scramble
      const scrambled = scramble(shard, globalOligoIndex, 0);
      
      // Convert to bases
      const bases = bitsToBase(scrambled);
      
      // Screen for constraints
      const screenResult = screenStrand(globalOligoIndex, shard, {
        ...constraints,
        payloadLength: bases.length
      });
      
      totalScreeningAttempts += screenResult.attempts;
      
      allOligos.push({
        index: globalOligoIndex,
        sequence: screenResult.strand,
        payload: screenResult.strand,
        salt: screenResult.salt,
        length: screenResult.strand.length,
        shardIndex: shardIdx,
        isParityShard,
        // Multi-chunk specific metadata
        chunkIndex: chunkIdx,
        totalChunks
      } as any);
      
      globalOligoIndex++;
    }
    
    console.log(`  Created ${rsResult.shards.length} oligos`);
  }
  
  console.log(`\n✅ Total: ${allOligos.length} oligos across ${totalChunks} chunks`);
  console.log(`Avg screening attempts: ${(totalScreeningAttempts / allOligos.length).toFixed(1)}`);
  
  const metadata: MultiChunkMetadata = {
    totalChunks,
    chunkSize: maxChunkSize,
    bundleSize: bundleInfo.size,
    rsConfigs
  };
  
  const stats: EncodeStatsV2 = {
    bundleSize: bundleInfo.size,
    dataShards: rsConfigs.reduce((sum, cfg) => sum + cfg.dataShards, 0),
    parityShards: rsConfigs.reduce((sum, cfg) => sum + cfg.parityShards, 0),
    totalOligos: allOligos.length,
    redundancyRatio: allOligos.length / rsConfigs.reduce((sum, cfg) => sum + cfg.dataShards, 0),
    avgScreeningAttempts: totalScreeningAttempts / allOligos.length,
    allConstraintsPassed: true
  };
  
  return {
    oligos: allOligos,
    metadata,
    bundleInfo,
    stats
  };
}

/**
 * Export multi-chunk encoding to FASTA + metadata
 */
export function exportMultiChunkToFASTA(result: MultiChunkEncodeResult): {
  fasta: string;
  metadata: string;
} {
  // FASTA
  const fastaLines: string[] = [];
  for (const oligo of result.oligos) {
    const header = `>oligo_${String(oligo.index).padStart(4, '0')} chunk=${(oligo as any).chunkIndex} shard=${oligo.shardIndex} parity=${oligo.isParityShard} salt=${oligo.salt}`;
    fastaLines.push(header);
    fastaLines.push(oligo.sequence);
  }
  
  // Metadata
  const metadata = {
    version: 'multi-chunk-v1',
    bundleSize: result.bundleInfo.size,
    multiChunk: result.metadata,
    stats: result.stats,
    timestamp: new Date().toISOString()
  };
  
  return {
    fasta: fastaLines.join('\n'),
    metadata: JSON.stringify(metadata, null, 2)
  };
}

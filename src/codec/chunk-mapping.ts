/**
 * Chunk Mapping for Git-Hash-Guided RS Erasure
 * Maps bundle data chunks to RS shards for targeted error detection
 */

import { RSConfig } from '../ecc/rs-wrapper';

export interface ChunkMap {
  chunkId: number;
  byteStart: number;
  byteEnd: number;
  shardIndices: number[];    // Which RS shards contain this chunk
  verified: boolean;         // Set after git verification
}

export interface ChunkMapMetadata {
  totalChunks: number;
  chunkSize: number;
  bundleSize: number;
  rsConfig: RSConfig;
  chunks: ChunkMap[];
}

/**
 * Create chunk mapping for a bundle
 * Divides data into logical chunks that can be independently verified
 * 
 * @param bundleSize - Total bundle size in bytes
 * @param chunkSize - Target size per chunk (default: 1KB)
 * @param rsConfig - RS configuration
 * @returns Chunk mapping metadata
 */
export function createChunkMap(
  bundleSize: number,
  chunkSize: number = 1024,
  rsConfig: RSConfig
): ChunkMapMetadata {
  const numChunks = Math.ceil(bundleSize / chunkSize);
  const chunks: ChunkMap[] = [];
  
  // Calculate how data maps to RS shards
  const totalDataBytes = rsConfig.dataShards * rsConfig.shardSize;
  const bytesPerShard = rsConfig.shardSize;
  
  for (let i = 0; i < numChunks; i++) {
    const byteStart = i * chunkSize;
    const byteEnd = Math.min((i + 1) * chunkSize, bundleSize);
    
    // Determine which shards contain this chunk's data
    const startShard = Math.floor(byteStart / bytesPerShard);
    const endShard = Math.floor((byteEnd - 1) / bytesPerShard);
    
    const shardIndices: number[] = [];
    for (let s = startShard; s <= endShard && s < rsConfig.dataShards; s++) {
      shardIndices.push(s);
    }
    
    chunks.push({
      chunkId: i,
      byteStart,
      byteEnd,
      shardIndices,
      verified: false
    });
  }
  
  return {
    totalChunks: numChunks,
    chunkSize,
    bundleSize,
    rsConfig,
    chunks
  };
}

/**
 * Mark chunks as verified or failed based on git fsck results
 * 
 * @param chunkMap - Chunk mapping
 * @param verifiedChunks - Array of chunk IDs that passed verification
 */
export function markVerifiedChunks(
  chunkMap: ChunkMapMetadata,
  verifiedChunks: number[]
): void {
  const verifiedSet = new Set(verifiedChunks);
  
  for (const chunk of chunkMap.chunks) {
    chunk.verified = verifiedSet.has(chunk.chunkId);
  }
}

/**
 * Get erasure indices from failed chunks
 * Maps failed chunks → corrupt shard indices for RS decoder
 * 
 * @param chunkMap - Chunk mapping with verification status
 * @returns Array of shard indices to mark as erasures
 */
export function getErasureIndices(chunkMap: ChunkMapMetadata): number[] {
  const erasures = new Set<number>();
  
  // For each failed chunk, mark its shards as erasures
  for (const chunk of chunkMap.chunks) {
    if (!chunk.verified) {
      for (const shardIdx of chunk.shardIndices) {
        erasures.add(shardIdx);
      }
    }
  }
  
  return Array.from(erasures).sort((a, b) => a - b);
}

/**
 * Verify a specific chunk of bundle data
 * In practice, this would extract the chunk and test it with git
 * For now, returns a placeholder
 * 
 * @param bundleData - Full bundle bytes
 * @param chunk - Chunk to verify
 * @returns true if chunk passes git verification
 */
export function verifyChunk(
  bundleData: Uint8Array,
  chunk: ChunkMap
): boolean {
  // Extract chunk bytes
  const chunkBytes = bundleData.slice(chunk.byteStart, chunk.byteEnd);
  
  // For POC: we'll verify the whole bundle, not individual chunks
  // This function exists for API completeness
  // Real implementation would test chunk integrity somehow
  
  return chunkBytes.length === (chunk.byteEnd - chunk.byteStart);
}

/**
 * Calculate statistics about chunk mapping efficiency
 * 
 * @param chunkMap - Chunk mapping
 * @returns Statistics object
 */
export function getChunkMapStats(chunkMap: ChunkMapMetadata): {
  totalChunks: number;
  averageShardsPerChunk: number;
  maxShardsPerChunk: number;
  verifiedChunks: number;
  failedChunks: number;
  erasureCount: number;
} {
  const shardCounts = chunkMap.chunks.map(c => c.shardIndices.length);
  const verified = chunkMap.chunks.filter(c => c.verified).length;
  const failed = chunkMap.chunks.length - verified;
  
  return {
    totalChunks: chunkMap.totalChunks,
    averageShardsPerChunk: shardCounts.reduce((a, b) => a + b, 0) / shardCounts.length,
    maxShardsPerChunk: Math.max(...shardCounts),
    verifiedChunks: verified,
    failedChunks: failed,
    erasureCount: getErasureIndices(chunkMap).length
  };
}

/**
 * Serialize chunk map to JSON for storage
 * 
 * @param chunkMap - Chunk mapping
 * @returns JSON string
 */
export function serializeChunkMap(chunkMap: ChunkMapMetadata): string {
  return JSON.stringify(chunkMap, null, 2);
}

/**
 * Deserialize chunk map from JSON
 * 
 * @param json - JSON string
 * @returns Chunk mapping
 */
export function deserializeChunkMap(json: string): ChunkMapMetadata {
  return JSON.parse(json);
}

/**
 * Create a simple chunk map for testing
 * One chunk = one RS encode operation
 * 
 * @param bundleSize - Bundle size
 * @param rsConfig - RS config
 * @returns Single-chunk mapping
 */
export function createSimpleChunkMap(
  bundleSize: number,
  rsConfig: RSConfig
): ChunkMapMetadata {
  const totalDataBytes = rsConfig.dataShards * rsConfig.shardSize;
  
  // Single chunk covering all data shards
  const chunks: ChunkMap[] = [{
    chunkId: 0,
    byteStart: 0,
    byteEnd: Math.min(bundleSize, totalDataBytes),
    shardIndices: Array.from({ length: rsConfig.dataShards }, (_, i) => i),
    verified: false
  }];
  
  return {
    totalChunks: 1,
    chunkSize: totalDataBytes,
    bundleSize,
    rsConfig,
    chunks
  };
}

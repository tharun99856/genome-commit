/**
 * Reed-Solomon Erasure Coding Wrapper
 * Uses wasm-reed-solomon-erasure for production-grade error correction
 */

import { encode, reconstruct } from 'wasm-reed-solomon-erasure';

export interface RSConfig {
  dataShards: number;     // k: number of data shards
  parityShards: number;   // n-k: number of parity shards
  shardSize: number;      // bytes per shard
}

export interface RSEncodeResult {
  shards: Uint8Array[];         // All shards (data + parity)
  dataShards: Uint8Array[];     // Just data shards
  parityShards: Uint8Array[];   // Just parity shards
  config: RSConfig;
}

export interface RSDecodeResult {
  data: Uint8Array;
  recoveredShards: number;
  success: boolean;
}

/**
 * Encode data into Reed-Solomon shards
 * 
 * @param data - Input data to encode
 * @param config - RS configuration
 * @returns Encoded shards (data + parity)
 */
export function rsEncode(data: Uint8Array, config: RSConfig): RSEncodeResult {
  const { dataShards, parityShards, shardSize } = config;
  
  // Split data into data shards
  const dataShardList: Uint8Array[] = [];
  
  for (let i = 0; i < dataShards; i++) {
    const shard = new Uint8Array(shardSize);
    const offset = i * shardSize;
    
    // Copy data, padding with zeros if needed
    for (let j = 0; j < shardSize; j++) {
      const dataIdx = offset + j;
      shard[j] = dataIdx < data.length ? data[dataIdx] : 0;
    }
    
    dataShardList.push(shard);
  }
  
  // Encode to generate parity shards
  const allShards = encode(dataShardList, parityShards);
  
  // Split into data and parity
  const dataShardsOut = allShards.slice(0, dataShards);
  const parityShardsOut = allShards.slice(dataShards);
  
  return {
    shards: allShards,
    dataShards: dataShardsOut,
    parityShards: parityShardsOut,
    config
  };
}

/**
 * Decode Reed-Solomon shards back to original data
 * 
 * @param shards - Array of shards (use null for missing shards)
 * @param config - RS configuration (must match encoding)
 * @param erasureIndices - Known bad shard indices (optional but recommended)
 * @returns Decoded data
 */
export function rsDecode(
  shards: (Uint8Array | null)[],
  config: RSConfig,
  erasureIndices?: number[]
): RSDecodeResult {
  const { dataShards, parityShards, shardSize } = config;
  
  if (shards.length !== dataShards + parityShards) {
    throw new Error(
      `Expected ${dataShards + parityShards} shards, got ${shards.length}`
    );
  }
  
  // Convert null shards to empty Uint8Array for the library
  const shardsForDecode = shards.map(s => s ?? new Uint8Array());
  
  // Build erasure indices if not provided
  const erasures = erasureIndices ?? shards
    .map((s, i) => s === null || s.length === 0 ? i : -1)
    .filter(i => i !== -1);
  
  try {
    // Reconstruct using erasure hints
    const recovered = reconstruct(
      shardsForDecode,
      parityShards,
      new Uint32Array(erasures)
    );
    
    // Flatten data shards back to original data
    const output: number[] = [];
    for (let i = 0; i < dataShards; i++) {
      for (let j = 0; j < shardSize; j++) {
        output.push(recovered[i][j]);
      }
    }
    
    return {
      data: new Uint8Array(output),
      recoveredShards: erasures.length,
      success: true
    };
  } catch (error) {
    return {
      data: new Uint8Array(0),
      recoveredShards: 0,
      success: false
    };
  }
}

/**
 * Calculate optimal shard configuration for given data size
 * Based on DNA Fountain approach: ~32 bytes payload per oligo
 * 
 * @param dataSize - Size of data in bytes
 * @param targetRedundancy - Desired redundancy ratio (e.g., 1.5 = 50% overhead)
 * @returns Recommended RS configuration
 */
export function calculateRSConfig(
  dataSize: number,
  targetRedundancy: number = 1.5
): RSConfig {
  // Target ~32 bytes per shard (DNA Fountain sweet spot)
  const targetShardSize = 32;
  
  // Calculate number of data shards needed
  const dataShards = Math.ceil(dataSize / targetShardSize);
  
  // Calculate parity shards for target redundancy
  // redundancy = total / data = (data + parity) / data
  // parity = data * (redundancy - 1)
  const parityShards = Math.ceil(dataShards * (targetRedundancy - 1));
  
  return {
    dataShards,
    parityShards,
    shardSize: targetShardSize
  };
}

/**
 * Calculate correction capacity
 * 
 * @param config - RS configuration
 * @returns Maximum errors/erasures that can be corrected
 */
export function getCorrectionCapacity(config: RSConfig): {
  maxErrors: number;
  maxErasures: number;
} {
  const { parityShards } = config;
  
  return {
    maxErrors: Math.floor(parityShards / 2),
    maxErasures: parityShards
  };
}

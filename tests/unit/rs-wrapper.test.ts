/**
 * Tests for Reed-Solomon wrapper
 */

import { describe, it, expect } from 'vitest';
import {
  rsEncode,
  rsDecode,
  calculateRSConfig,
  getCorrectionCapacity
} from '../../src/ecc/rs-wrapper';

describe('RS Wrapper', () => {
  describe('rsEncode', () => {
    it('encodes data into shards', () => {
      const data = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]);
      const config = {
        dataShards: 2,
        parityShards: 2,
        shardSize: 4
      };
      
      const result = rsEncode(data, config);
      
      expect(result.shards.length).toBe(4); // 2 data + 2 parity
      expect(result.dataShards.length).toBe(2);
      expect(result.parityShards.length).toBe(2);
      expect(result.shards[0].length).toBe(4); // shard size
    });
    
    it('pads data with zeros when needed', () => {
      const data = new Uint8Array([1, 2, 3]); // Only 3 bytes
      const config = {
        dataShards: 2,
        parityShards: 1,
        shardSize: 4 // Needs 8 bytes total
      };
      
      const result = rsEncode(data, config);
      
      expect(result.dataShards[0]).toEqual(new Uint8Array([1, 2, 3, 0]));
      expect(result.dataShards[1]).toEqual(new Uint8Array([0, 0, 0, 0]));
    });
  });
  
  describe('rsDecode', () => {
    it('decodes shards back to original data', () => {
      const original = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]);
      const config = {
        dataShards: 2,
        parityShards: 2,
        shardSize: 4
      };
      
      const encoded = rsEncode(original, config);
      const decoded = rsDecode(encoded.shards, config);
      
      expect(decoded.success).toBe(true);
      expect(decoded.data).toEqual(original);
    });
    
    it('recovers from missing shard (erasure)', () => {
      const original = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]);
      const config = {
        dataShards: 2,
        parityShards: 2,
        shardSize: 4
      };
      
      const encoded = rsEncode(original, config);
      
      // Lose one data shard
      const corrupted = [...encoded.shards];
      corrupted[0] = null;
      
      const decoded = rsDecode(corrupted, config, [0]);
      
      expect(decoded.success).toBe(true);
      expect(decoded.recoveredShards).toBe(1);
      expect(decoded.data).toEqual(original);
    });
    
    it('recovers from multiple missing shards', () => {
      const original = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]);
      const config = {
        dataShards: 2,
        parityShards: 2,
        shardSize: 4
      };
      
      const encoded = rsEncode(original, config);
      
      // Lose two shards (within capacity)
      const corrupted = [...encoded.shards];
      corrupted[0] = null;
      corrupted[2] = null;
      
      const decoded = rsDecode(corrupted, config, [0, 2]);
      
      expect(decoded.success).toBe(true);
      expect(decoded.recoveredShards).toBe(2);
      expect(decoded.data).toEqual(original);
    });
    
    it('fails when too many shards are missing', () => {
      const original = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]);
      const config = {
        dataShards: 2,
        parityShards: 2,
        shardSize: 4
      };
      
      const encoded = rsEncode(original, config);
      
      // Lose too many (3 out of 4, exceeds capacity)
      const corrupted = [...encoded.shards];
      corrupted[0] = null;
      corrupted[1] = null;
      corrupted[2] = null;
      
      const decoded = rsDecode(corrupted, config, [0, 1, 2]);
      
      expect(decoded.success).toBe(false);
    });
  });
  
  describe('calculateRSConfig', () => {
    it('calculates config for small data', () => {
      const config = calculateRSConfig(1024, 1.5); // 1KB, 50% overhead
      
      expect(config.dataShards).toBeGreaterThan(0);
      expect(config.parityShards).toBeGreaterThan(0);
      expect(config.shardSize).toBe(32); // DNA Fountain standard
      
      const redundancy = (config.dataShards + config.parityShards) / config.dataShards;
      expect(redundancy).toBeCloseTo(1.5, 0.2); // Within 20%
    });
    
    it('scales for larger data', () => {
      const small = calculateRSConfig(1024, 1.5);
      const large = calculateRSConfig(10240, 1.5);
      
      expect(large.dataShards).toBeGreaterThan(small.dataShards);
      expect(large.parityShards).toBeGreaterThan(small.parityShards);
    });
  });
  
  describe('getCorrectionCapacity', () => {
    it('calculates error correction capacity', () => {
      const config = {
        dataShards: 111,
        parityShards: 144,
        shardSize: 32
      };
      
      const capacity = getCorrectionCapacity(config);
      
      expect(capacity.maxErrors).toBe(72); // parity / 2
      expect(capacity.maxErasures).toBe(144); // parity
    });
    
    it('shows erasures are 2x more efficient', () => {
      const config = {
        dataShards: 10,
        parityShards: 6,
        shardSize: 32
      };
      
      const capacity = getCorrectionCapacity(config);
      
      expect(capacity.maxErasures).toBe(capacity.maxErrors * 2);
    });
  });
  
  describe('Integration: realistic scenario', () => {
    it('handles 2KB data with RS(111, 144) equivalent', () => {
      const data = new Uint8Array(2048);
      for (let i = 0; i < data.length; i++) {
        data[i] = i % 256;
      }
      
      // Configure for ~32 byte shards (DNA Fountain)
      const config = calculateRSConfig(2048, 1.5);
      
      const encoded = rsEncode(data, config);
      
      // Verify we can recover with some losses
      const corrupted = [...encoded.shards];
      const lossCount = Math.min(10, config.parityShards);
      
      for (let i = 0; i < lossCount; i++) {
        corrupted[i] = null;
      }
      
      const erasures = Array.from({ length: lossCount }, (_, i) => i);
      const decoded = rsDecode(corrupted, config, erasures);
      
      expect(decoded.success).toBe(true);
      
      // Verify first portion matches (accounting for padding)
      for (let i = 0; i < data.length; i++) {
        expect(decoded.data[i]).toBe(data[i]);
      }
    });
  });
});

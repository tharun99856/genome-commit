/**
 * Tests for Git Bundle integration
 */

import { describe, it, expect, beforeAll } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import {
  createBundle,
  parseBundle,
  verifyBundle,
  verifyObjectHash,
  cloneBundle
} from '../../src/git/bundle';

describe('Git Bundle', () => {
  const testRepoPath = path.join(process.cwd(), 'test-repos', 'test-repo');
  const testBundlePath = path.join(process.cwd(), 'test-repos', 'test-bundle.bundle');
  
  describe('createBundle', () => {
    it('creates a bundle from a git repository', async () => {
      const bundle = await createBundle(testRepoPath);
      
      expect(bundle.size).toBeGreaterThan(0);
      expect(bundle.data).toBeInstanceOf(Uint8Array);
      expect(bundle.refs).toBeDefined();
      expect(Object.keys(bundle.refs).length).toBeGreaterThan(0);
    });
    
    it('extracts objects from bundle', async () => {
      const bundle = await createBundle(testRepoPath);
      
      expect(bundle.objects).toBeInstanceOf(Array);
      expect(bundle.objects.length).toBeGreaterThan(0);
      
      // Should have at least one commit object
      const commits = bundle.objects.filter(o => o.type === 'commit');
      expect(commits.length).toBeGreaterThan(0);
    });
    
    it('includes object hashes for verification', async () => {
      const bundle = await createBundle(testRepoPath);
      
      for (const obj of bundle.objects) {
        expect(obj.id).toBeDefined();
        expect(obj.hash).toBeDefined();
        expect(obj.id.length).toBe(40); // SHA-1 hex
        expect(obj.hash.length).toBe(40);
      }
    });
  });
  
  describe('parseBundle', () => {
    it('parses existing bundle file', async () => {
      const bundleData = fs.readFileSync(testBundlePath);
      const bundle = await parseBundle(bundleData, testBundlePath);
      
      expect(bundle.size).toBe(bundleData.length);
      expect(bundle.objects.length).toBeGreaterThan(0);
      expect(Object.keys(bundle.refs).length).toBeGreaterThan(0);
    });
    
    it('extracts refs correctly', async () => {
      const bundleData = fs.readFileSync(testBundlePath);
      const bundle = await parseBundle(bundleData, testBundlePath);
      
      // Should have at least refs/heads/master
      const refNames = Object.keys(bundle.refs);
      expect(refNames.some(name => name.includes('refs/heads'))).toBe(true);
      
      // Refs should point to valid commit hashes
      for (const hash of Object.values(bundle.refs)) {
        expect(hash).toMatch(/^[a-f0-9]{40}$/);
      }
    });
  });
  
  describe('verifyBundle', () => {
    it('verifies valid bundle', async () => {
      const valid = await verifyBundle(testBundlePath);
      expect(valid).toBe(true);
    });
    
    it('rejects invalid bundle', async () => {
      const fakePath = path.join(process.cwd(), 'nonexistent.bundle');
      const valid = await verifyBundle(fakePath);
      expect(valid).toBe(false);
    });
  });
  
  describe('verifyObjectHash', () => {
    it('verifies correct object hash', async () => {
      const bundle = await createBundle(testRepoPath);
      
      for (const obj of bundle.objects) {
        const valid = verifyObjectHash(obj);
        expect(valid).toBe(true);
      }
    });
    
    it('detects corrupted object', async () => {
      const bundle = await createBundle(testRepoPath);
      
      if (bundle.objects.length > 0) {
        const obj = { ...bundle.objects[0] };
        
        // Corrupt the content
        obj.content = new Uint8Array([...obj.content]);
        if (obj.content.length > 0) {
          obj.content[0] = obj.content[0] ^ 0xFF;
        }
        
        const valid = verifyObjectHash(obj);
        expect(valid).toBe(false);
      }
    });
  });
  
  describe('cloneBundle', () => {
    it('clones bundle to directory', async () => {
      const outputDir = path.join(process.cwd(), 'test-repos', 'cloned-repo');
      
      // Clean up if exists
      if (fs.existsSync(outputDir)) {
        fs.rmSync(outputDir, { recursive: true });
      }
      
      const success = await cloneBundle(testBundlePath, outputDir);
      
      expect(success).toBe(true);
      expect(fs.existsSync(outputDir)).toBe(true);
      expect(fs.existsSync(path.join(outputDir, '.git'))).toBe(true);
      
      // Clean up
      fs.rmSync(outputDir, { recursive: true });
    });
  });
  
  describe('Integration: round-trip', () => {
    it('creates, parses, and verifies bundle', async () => {
      // Create bundle
      const created = await createBundle(testRepoPath);
      expect(created.objects.length).toBeGreaterThan(0);
      
      // Parse the same bundle
      const parsed = await parseBundle(created.data);
      expect(parsed.objects.length).toBe(created.objects.length);
      
      // Verify all object hashes
      for (const obj of parsed.objects) {
        expect(verifyObjectHash(obj)).toBe(true);
      }
    });
    
    it('bundle size is reasonable for small repo', async () => {
      const bundle = await createBundle(testRepoPath);
      
      // Small test repo should be < 10KB
      expect(bundle.size).toBeLessThan(10 * 1024);
      
      // Should have compact representation
      console.log(`Bundle size: ${bundle.size} bytes`);
      console.log(`Objects: ${bundle.objects.length}`);
      console.log(`Refs: ${Object.keys(bundle.refs).length}`);
    });
  });
});

/**
 * Simplified Git Bundle Integration
 * Focus on bundle-as-payload, not deep object extraction
 */

import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

export interface SimpleBundleInfo {
  size: number;
  data: Uint8Array;
  valid: boolean;
  refs: string[];  // Just ref names, not full objects
}

/**
 * Create a git bundle from a repository
 * 
 * @param repoPath - Path to git repository
 * @param outputPath - Where to save bundle (optional)
 * @returns Bundle data
 */
export function createSimpleBundle(
  repoPath: string,
  outputPath?: string
): SimpleBundleInfo {
  const absoluteRepoPath = path.resolve(repoPath);
  const bundlePath = outputPath || path.join(path.dirname(absoluteRepoPath), `temp-bundle-${Date.now()}.bundle`);
  
  try {
    // Create bundle with all refs
    execSync(`git bundle create "${bundlePath}" --all`, {
      cwd: absoluteRepoPath,
      stdio: 'pipe'
    });
    
    // Read bundle file
    const bundleData = fs.readFileSync(bundlePath);
    
    // Extract refs from bundle header
    const bundleText = bundleData.toString('utf-8', 0, Math.min(2048, bundleData.length));
    const refMatches = bundleText.match(/refs\/[^\s\n]+/g) || [];
    
    // Clean up temp file if not specified
    if (!outputPath) {
      try {
        fs.unlinkSync(bundlePath);
      } catch {}
    }
    
    return {
      size: bundleData.length,
      data: bundleData,
      valid: true,
      refs: [...new Set(refMatches)]
    };
  } catch (error) {
    throw new Error(`Failed to create bundle: ${error}`);
  }
}

/**
 * Verify a git bundle can be cloned and passes fsck
 * 
 * @param bundleData - Bundle file bytes
 * @returns true if valid
 */
export function verifySimpleBundle(bundleData: Uint8Array): boolean {
  const tempBundle = path.join(process.cwd(), `verify-bundle-${Date.now()}.bundle`);
  const tempRepo = path.join(process.cwd(), `verify-repo-${Date.now()}`);
  
  try {
    // Write bundle to temp file
    fs.writeFileSync(tempBundle, bundleData);
    
    // Clone bundle
    execSync(`git clone "${tempBundle}" "${tempRepo}"`, {
      stdio: 'pipe',
      timeout: 10000
    });
    
    // Run git fsck
    execSync('git fsck --strict', {
      cwd: tempRepo,
      stdio: 'pipe',
      timeout: 10000
    });
    
    return true;
  } catch {
    return false;
  } finally {
    // Clean up
    setTimeout(() => {
      try {
        if (fs.existsSync(tempBundle)) fs.unlinkSync(tempBundle);
        if (fs.existsSync(tempRepo)) {
          fs.rmSync(tempRepo, { recursive: true, force: true, maxRetries: 3 });
        }
      } catch {}
    }, 500);
  }
}

/**
 * Clone bundle and run fsck (async version)
 * 
 * @param bundleData - Bundle bytes
 * @param outputDir - Where to clone
 * @returns true if successful
 */
export async function cloneAndVerify(
  bundleData: Uint8Array,
  outputDir: string
): Promise<boolean> {
  const tempBundle = path.join(process.cwd(), `clone-bundle-${Date.now()}.bundle`);
  
  try {
    // Write bundle
    fs.writeFileSync(tempBundle, bundleData);
    
    // Clean output dir if exists
    if (fs.existsSync(outputDir)) {
      fs.rmSync(outputDir, { recursive: true, force: true });
    }
    
    // Clone
    execSync(`git clone "${tempBundle}" "${outputDir}"`, {
      stdio: 'pipe',
      timeout: 30000
    });
    
    // Verify with fsck
    execSync('git fsck --strict --full', {
      cwd: outputDir,
      stdio: 'pipe',
      timeout: 30000
    });
    
    return true;
  } catch (error) {
    console.error(`Clone/verify failed: ${error}`);
    return false;
  } finally {
    // Clean up bundle
    setTimeout(() => {
      try {
        if (fs.existsSync(tempBundle)) fs.unlinkSync(tempBundle);
      } catch {}
    }, 500);
  }
}

/**
 * Extract basic stats from bundle
 * 
 * @param bundleData - Bundle bytes
 * @returns Bundle statistics
 */
export function getBundleStats(bundleData: Uint8Array): {
  size: number;
  hasHeader: boolean;
  refCount: number;
  estimatedObjects: number;
} {
  const header = bundleData.toString('utf-8', 0, Math.min(2048, bundleData.length));
  const hasHeader = header.startsWith('# v2 git bundle') || header.startsWith('# v3 git bundle');
  
  const refMatches = header.match(/refs\/[^\s\n]+/g) || [];
  const refCount = new Set(refMatches).size;
  
  // Rough estimate: count newlines in pack section as proxy for objects
  const estimatedObjects = Math.floor(bundleData.length / 200);
  
  return {
    size: bundleData.length,
    hasHeader,
    refCount,
    estimatedObjects
  };
}

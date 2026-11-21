/**
 * Git Bundle Integration
 * Create, parse, and verify git bundles for DNA storage
 */

import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';

export interface GitObject {
  id: string;           // SHA-1 hash
  type: 'blob' | 'tree' | 'commit' | 'tag';
  size: number;
  content: Uint8Array;
  hash: string;         // For verification
}

export interface GitBundle {
  objects: GitObject[];
  refs: Record<string, string>;
  size: number;
  data: Uint8Array;     // Raw bundle bytes
  path?: string;        // Original file path
}

export interface GitRef {
  name: string;
  hash: string;
}

/**
 * Create a git bundle from a repository
 * 
 * @param repoPath - Path to git repository
 * @param outputPath - Where to save bundle (optional)
 * @returns GitBundle object
 */
export async function createBundle(
  repoPath: string,
  outputPath?: string
): Promise<GitBundle> {
  const bundlePath = outputPath || path.join(repoPath, '../temp-bundle.bundle');
  
  try {
    // Create bundle with all refs
    execSync(`git bundle create "${bundlePath}" --all`, {
      cwd: repoPath,
      stdio: 'pipe'
    });
    
    // Read bundle file
    const bundleData = fs.readFileSync(bundlePath);
    
    // Parse the bundle
    const bundle = await parseBundle(bundleData, bundlePath);
    
    // Clean up temp file if not specified
    if (!outputPath && fs.existsSync(bundlePath)) {
      fs.unlinkSync(bundlePath);
    }
    
    return bundle;
  } catch (error) {
    throw new Error(`Failed to create bundle: ${error}`);
  }
}

/**
 * Parse a git bundle file
 * Extracts all objects and metadata
 * 
 * @param bundleData - Raw bundle file bytes
 * @param bundlePath - Optional path for verification
 * @returns Parsed GitBundle
 */
export async function parseBundle(
  bundleData: Uint8Array,
  bundlePath?: string
): Promise<GitBundle> {
  // For now, we'll use git commands to extract objects
  // This is safer than manually parsing the packfile format
  
  if (!bundlePath) {
    // Write to temp file
    const tempPath = path.join(process.cwd(), `temp-${Date.now()}.bundle`);
    fs.writeFileSync(tempPath, bundleData);
    bundlePath = tempPath;
  }
  
  try {
    // Read bundle header to extract refs
    // Bundle format starts with "# v2 git bundle\n"
    const bundleText = Buffer.from(bundleData).toString('utf-8', 0, Math.min(1024, bundleData.length));
    
    const refs: Record<string, string> = {};
    const refLines = bundleText.split('\n').filter(line => 
      line.match(/^[a-f0-9]{40}\s+refs\//)
    );
    
    for (const line of refLines) {
      // Format: "abc123 refs/heads/main"
      const match = line.match(/([a-f0-9]{40})\s+(refs\/\S+)/);
      if (match) {
        refs[match[2]] = match[1];
      }
    }
    
    // Create temp directory to unbundle
    const tempDir = path.join(process.cwd(), `temp-repo-${Date.now()}`);
    fs.mkdirSync(tempDir, { recursive: true });
    
    try {
      // Clone from bundle to extract objects
      execSync(`git clone "${bundlePath}" "${tempDir}"`, {
        stdio: 'pipe'
      });
      
      // Get all objects
      const objects = await extractObjects(tempDir);
      
      return {
        objects,
        refs,
        size: bundleData.length,
        data: bundleData,
        path: bundlePath
      };
    } finally {
      // Clean up temp repo (with retry for Windows)
      if (fs.existsSync(tempDir)) {
        try {
          // Force close any git processes
          try {
            execSync(`taskkill /F /IM git.exe 2>nul`, { stdio: 'ignore' });
          } catch {}
          
          // Wait a moment for file handles to release
          await new Promise(resolve => setTimeout(resolve, 100));
          
          fs.rmSync(tempDir, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
        } catch (cleanupError) {
          console.warn(`Could not clean up ${tempDir}: ${cleanupError}`);
        }
      }
    }
  } catch (error) {
    throw new Error(`Failed to parse bundle: ${error}`);
  }
}

/**
 * Extract all git objects from a repository
 * 
 * @param repoPath - Path to git repository
 * @returns Array of GitObject
 */
async function extractObjects(repoPath: string): Promise<GitObject[]> {
  const objects: GitObject[] = [];
  
  try {
    // Get list of all objects
    const objectList = execSync('git rev-list --objects --all', {
      cwd: repoPath,
      encoding: 'utf-8',
      stdio: 'pipe'
    });
    
    const objectIds = objectList
      .split('\n')
      .filter(line => line.trim())
      .map(line => line.split(' ')[0]);
    
    // Remove duplicates
    const uniqueIds = [...new Set(objectIds)];
    
    for (const id of uniqueIds) {
      try {
        // Get object type
        const type = execSync(`git cat-file -t ${id}`, {
          cwd: repoPath,
          encoding: 'utf-8',
          stdio: 'pipe'
        }).trim() as GitObject['type'];
        
        // Get object size
        const size = parseInt(execSync(`git cat-file -s ${id}`, {
          cwd: repoPath,
          encoding: 'utf-8',
          stdio: 'pipe'
        }).trim());
        
        // Get object content
        const content = execSync(`git cat-file -p ${id}`, {
          cwd: repoPath,
          encoding: 'buffer',
          stdio: 'pipe',
          maxBuffer: 10 * 1024 * 1024 // 10MB max
        });
        
        // Calculate hash for verification
        const hash = crypto
          .createHash('sha1')
          .update(`${type} ${size}\0`)
          .update(content)
          .digest('hex');
        
        objects.push({
          id,
          type,
          size,
          content: new Uint8Array(content),
          hash
        });
      } catch (objError) {
        // Skip objects that can't be read (e.g., trees, commits need special handling)
        console.warn(`Could not extract object ${id}: ${objError}`);
      }
    }
    
    return objects;
  } catch (error) {
    throw new Error(`Failed to extract objects: ${error}`);
  }
}

/**
 * Verify a git bundle's integrity
 * Note: This creates a temporary repo for verification
 * 
 * @param bundlePath - Path to bundle file
 * @returns true if valid, false otherwise
 */
export async function verifyBundle(bundlePath: string): Promise<boolean> {
  const tempDir = path.join(process.cwd(), `verify-temp-${Date.now()}`);
  
  try {
    // Init a temp repo for verification
    fs.mkdirSync(tempDir, { recursive: true });
    execSync('git init', { cwd: tempDir, stdio: 'pipe' });
    
    // Verify bundle
    execSync(`git bundle verify "${path.resolve(bundlePath)}"`, {
      cwd: tempDir,
      stdio: 'pipe'
    });
    
    return true;
  } catch {
    return false;
  } finally {
    // Clean up
    if (fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  }
}

/**
 * Verify a git object's hash
 * 
 * @param obj - GitObject to verify
 * @returns true if hash matches, false otherwise
 */
export function verifyObjectHash(obj: GitObject): boolean {
  const computed = crypto
    .createHash('sha1')
    .update(`${obj.type} ${obj.size}\0`)
    .update(obj.content)
    .digest('hex');
  
  return computed === obj.hash || computed === obj.id;
}

/**
 * Clone a bundle to a directory for verification
 * 
 * @param bundlePath - Path to bundle file
 * @param outputDir - Where to clone
 * @returns true if successful
 */
export async function cloneBundle(
  bundlePath: string,
  outputDir: string
): Promise<boolean> {
  try {
    execSync(`git clone "${bundlePath}" "${outputDir}"`, {
      stdio: 'pipe'
    });
    
    // Run fsck to verify integrity
    execSync('git fsck', {
      cwd: outputDir,
      stdio: 'pipe'
    });
    
    return true;
  } catch {
    return false;
  }
}

/**
 * Serialize git bundle to bytes for DNA encoding
 * 
 * @param bundle - GitBundle to serialize
 * @returns Uint8Array of bundle data
 */
export function serializeBundle(bundle: GitBundle): Uint8Array {
  return bundle.data;
}

/**
 * Deserialize bytes back to git bundle
 * 
 * @param data - Bundle bytes
 * @returns GitBundle
 */
export async function deserializeBundle(data: Uint8Array): Promise<GitBundle> {
  return parseBundle(data);
}

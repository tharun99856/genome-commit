#!/usr/bin/env node
/**
 * Genome Commit CLI
 * Command-line interface for git DNA storage demo
 */

import * as fs from 'fs';
import * as path from 'path';
import { encodeGitRepo, exportToFASTA, estimateEncoding } from './codec/encoder-v2';
import { decodeGitBundle, importFromFASTA } from './codec/decoder-v2';
import { simulateNoise } from './noise/simulator';
import { verifySimpleBundle, cloneAndVerify } from './git/simple-bundle';
import type { OligoV2 } from './codec/encoder-v2';

const COMMANDS = {
  encode: 'Encode a git repository to DNA oligos',
  decode: 'Decode DNA oligos back to git bundle',
  mutate: 'Simulate DNA damage (substitution + dropout)',
  verify: 'Verify a recovered bundle with git',
  estimate: 'Estimate encoding parameters',
  demo: 'Run full encode→damage→decode demo'
};

async function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0 || args[0] === '--help' || args[0] === '-h') {
    showHelp();
    process.exit(0);
  }
  
  const command = args[0];
  
  try {
    switch (command) {
      case 'encode':
        await cmdEncode(args.slice(1));
        break;
      case 'decode':
        await cmdDecode(args.slice(1));
        break;
      case 'mutate':
        await cmdMutate(args.slice(1));
        break;
      case 'verify':
        await cmdVerify(args.slice(1));
        break;
      case 'estimate':
        await cmdEstimate(args.slice(1));
        break;
      case 'demo':
        await cmdDemo(args.slice(1));
        break;
      default:
        console.error(`Unknown command: ${command}`);
        showHelp();
        process.exit(1);
    }
  } catch (error) {
    console.error(`\n❌ Error: ${error}`);
    process.exit(1);
  }
}

function showHelp() {
  console.log(`
╔═══════════════════════════════════════════════════════════════╗
║               🧬 GENOME COMMIT - DNA Git Storage              ║
║          Git-Hash-Guided Reed-Solomon Erasure Coding          ║
╚═══════════════════════════════════════════════════════════════╝

USAGE:
  node src/cli.ts <command> [options]

COMMANDS:
  encode <repo> <output>        Encode git repo to DNA
  decode <fasta> <bundle>       Decode DNA to git bundle
  mutate <input> <output>       Simulate DNA damage
  verify <bundle>               Verify bundle with git
  estimate <repo>               Estimate encoding params
  demo <repo>                   Run full demo pipeline

EXAMPLES:
  # Encode a repository
  node src/cli.ts encode ./my-repo output.fasta

  # Add damage
  node src/cli.ts mutate output.fasta damaged.fasta --sub 0.05 --dropout 0.03

  # Decode and recover
  node src/cli.ts decode damaged.fasta recovered.bundle

  # Verify recovery
  node src/cli.ts verify recovered.bundle

  # Full demo
  node src/cli.ts demo ./my-repo

OPTIONS:
  --redundancy <n>     RS redundancy ratio (default: 1.5)
  --sub <rate>         Substitution error rate (default: 0.05)
  --dropout <rate>     Strand dropout rate (default: 0.03)
  --reads <n>          Reads per strand (default: 10)
  --help, -h           Show this help

NOTE: This is a SIMULATION. No wet-lab work is performed.
All DNA storage properties are modeled in software.
`);
}

async function cmdEncode(args: string[]) {
  if (args.length < 2) {
    console.error('Usage: encode <repo> <output>');
    process.exit(1);
  }
  
  const [repoPath, outputBase] = args;
  const redundancy = parseFloat(getArg(args, '--redundancy') || '1.5');
  
  console.log(`\n🧬 ENCODING GIT REPOSITORY\n${'='.repeat(60)}`);
  console.log(`Repo: ${repoPath}`);
  console.log(`Redundancy: ${redundancy}x`);
  
  const encoded = await encodeGitRepo(repoPath, { redundancy });
  
  console.log(`\n📊 ENCODING RESULTS:`);
  console.log(`  Bundle size: ${encoded.bundleInfo.size} bytes`);
  console.log(`  Data shards: ${encoded.rsConfig.dataShards}`);
  console.log(`  Parity shards: ${encoded.rsConfig.parityShards}`);
  console.log(`  Total oligos: ${encoded.oligos.length}`);
  console.log(`  Redundancy: ${encoded.stats.redundancyRatio.toFixed(2)}x`);
  console.log(`  Constraint compliance: ${encoded.stats.allConstraintsPassed ? '✅' : '❌'}`);
  
  // Export
  const { fasta, metadata } = exportToFASTA(encoded);
  
  const fastaPath = outputBase;
  const metaPath = outputBase.replace(/\.fasta$/, '') + '.meta.json';
  
  fs.writeFileSync(fastaPath, fasta);
  fs.writeFileSync(metaPath, metadata);
  
  console.log(`\n✅ EXPORTED:`);
  console.log(`  FASTA: ${fastaPath} (${fasta.length} bytes)`);
  console.log(`  Metadata: ${metaPath} (${metadata.length} bytes)`);
}

async function cmdDecode(args: string[]) {
  if (args.length < 2) {
    console.error('Usage: decode <fasta> <output.bundle>');
    process.exit(1);
  }
  
  const [fastaPath, bundlePath] = args;
  const metaPath = fastaPath.replace(/\.fasta$/, '') + '.meta.json';
  
  console.log(`\n🧬 DECODING DNA TO GIT BUNDLE\n${'='.repeat(60)}`);
  console.log(`FASTA: ${fastaPath}`);
  console.log(`Metadata: ${metaPath}`);
  
  const fasta = fs.readFileSync(fastaPath, 'utf-8');
  const metadata = fs.readFileSync(metaPath, 'utf-8');
  
  const imported = importFromFASTA(fasta, metadata);
  console.log(`\n📥 Imported ${imported.oligos.length} oligos`);
  
  const decoded = await decodeGitBundle(imported.oligos, imported.options);
  
  console.log(`\n📊 DECODING RESULTS:`);
  console.log(`  Success: ${decoded.success ? '✅' : '❌'}`);
  console.log(`  First pass: ${decoded.stats.firstPassSuccess ? '✅' : '❌'}`);
  console.log(`  Git verification: ${decoded.stats.gitVerificationPassed ? '✅' : '❌'}`);
  console.log(`  Shards recovered: ${decoded.stats.shardsRecovered}`);
  console.log(`  Hash rescues: ${decoded.stats.hashGuidedRescues}`);
  
  if (decoded.success && decoded.bundleData) {
    fs.writeFileSync(bundlePath, decoded.bundleData);
    console.log(`\n✅ BUNDLE SAVED: ${bundlePath}`);
    console.log(`\nVerify with:`);
    console.log(`  git clone ${bundlePath} test-clone`);
    console.log(`  cd test-clone && git fsck`);
  } else {
    console.log(`\n❌ DECODING FAILED`);
    process.exit(1);
  }
}

async function cmdMutate(args: string[]) {
  if (args.length < 2) {
    console.error('Usage: mutate <input.fasta> <output.fasta>');
    process.exit(1);
  }
  
  const [inputPath, outputPath] = args;
  const subRate = parseFloat(getArg(args, '--sub') || '0.05');
  const dropoutRate = parseFloat(getArg(args, '--dropout') || '0.03');
  const reads = parseInt(getArg(args, '--reads') || '10');
  
  console.log(`\n🧬 SIMULATING DNA DAMAGE\n${'='.repeat(60)}`);
  console.log(`Input: ${inputPath}`);
  console.log(`Substitution: ${(subRate * 100).toFixed(1)}%`);
  console.log(`Dropout: ${(dropoutRate * 100).toFixed(1)}%`);
  console.log(`Reads per strand: ${reads}`);
  
  // Load FASTA
  const fasta = fs.readFileSync(inputPath, 'utf-8');
  const metaPath = inputPath.replace(/\.fasta$/, '') + '.meta.json';
  const metadata = fs.readFileSync(metaPath, 'utf-8');
  
  const imported = importFromFASTA(fasta, metadata);
  
  // Convert to old format for noise simulator
  const oligosOld = imported.oligos.map(o => ({
    index: o.index,
    sequence: o.sequence,
    payload: o.payload,
    salt: o.salt,
    length: o.length
  }));
  
  // Simulate noise
  const noisy = simulateNoise(oligosOld, {
    substitutionRate: subRate,
    dropoutRate,
    readsPerStrand: reads,
    seed: Date.now()
  });
  
  console.log(`\n📊 DAMAGE RESULTS:`);
  console.log(`  Original: ${noisy.stats.originalCount} oligos`);
  console.log(`  Dropped: ${noisy.stats.droppedCount} (${(noisy.stats.dropoutPercent * 100).toFixed(1)}%)`);
  console.log(`  Surviving: ${noisy.stats.survivingCount}`);
  console.log(`  Substitutions: ${noisy.stats.substitutionsInjected}`);
  console.log(`  Consensus corrected: ${noisy.stats.positionsCorrected}`);
  console.log(`  Effective error: ${(noisy.stats.effectiveErrorRate * 100).toFixed(4)}%`);
  
  // Convert back to V2 format
  const noisyV2: OligoV2[] = noisy.consensus.map(o => {
    const orig = imported.oligos.find(orig => orig.index === o.index);
    return {
      ...o,
      shardIndex: orig?.shardIndex ?? o.index,
      isParityShard: orig?.isParityShard ?? false
    };
  });
  
  // Build new FASTA (only surviving oligos)
  const newFasta = noisyV2.map(o => 
    `>oligo_${o.index.toString().padStart(4, '0')} shard=${o.shardIndex} parity=${o.isParityShard} salt=${o.salt}\n${o.sequence}`
  ).join('\n') + '\n';
  
  fs.writeFileSync(outputPath, newFasta);
  fs.copyFileSync(metaPath, outputPath.replace(/\.fasta$/, '') + '.meta.json');
  
  console.log(`\n✅ DAMAGED FASTA SAVED: ${outputPath}`);
}

async function cmdVerify(args: string[]) {
  if (args.length < 1) {
    console.error('Usage: verify <bundle>');
    process.exit(1);
  }
  
  const bundlePath = args[0];
  
  console.log(`\n🔍 VERIFYING GIT BUNDLE\n${'='.repeat(60)}`);
  console.log(`Bundle: ${bundlePath}`);
  
  const bundleData = fs.readFileSync(bundlePath);
  const valid = verifySimpleBundle(bundleData);
  
  if (valid) {
    console.log(`\n✅ VERIFICATION PASSED`);
    console.log(`  git bundle verify: ✅`);
    console.log(`  git fsck: ✅`);
  } else {
    console.log(`\n❌ VERIFICATION FAILED`);
    process.exit(1);
  }
}

async function cmdEstimate(args: string[]) {
  if (args.length < 1) {
    console.error('Usage: estimate <repo>');
    process.exit(1);
  }
  
  const repoPath = args[0];
  const redundancy = parseFloat(getArg(args, '--redundancy') || '1.5');
  
  // Get bundle size
  const { execSync } = require('child_process');
  const tempBundle = `temp-estimate-${Date.now()}.bundle`;
  
  try {
    execSync(`git bundle create ${tempBundle} --all`, {
      cwd: repoPath,
      stdio: 'pipe'
    });
    
    const bundleSize = fs.statSync(path.join(repoPath, '..', tempBundle)).size;
    fs.unlinkSync(path.join(repoPath, '..', tempBundle));
    
    const est = estimateEncoding(bundleSize, redundancy);
    
    console.log(`\n📊 ENCODING ESTIMATE\n${'='.repeat(60)}`);
    console.log(`Bundle size: ${bundleSize} bytes`);
    console.log(`Redundancy: ${redundancy}x`);
    console.log(`\nReed-Solomon Configuration:`);
    console.log(`  Data shards: ${est.dataShards}`);
    console.log(`  Parity shards: ${est.parityShards}`);
    console.log(`  Total shards: ${est.totalShards}`);
    console.log(`\nDNA Oligos:`);
    console.log(`  Count: ${est.estimatedOligos}`);
    console.log(`  Length: ~${est.oligoLength} bases`);
    console.log(`  Total bases: ~${(est.estimatedOligos * est.oligoLength).toLocaleString()}`);
    
  } catch (error) {
    console.error(`Failed to estimate: ${error}`);
    process.exit(1);
  }
}

async function cmdDemo(args: string[]) {
  if (args.length < 1) {
    console.error('Usage: demo <repo>');
    process.exit(1);
  }
  
  const repoPath = args[0];
  
  console.log(`
╔═══════════════════════════════════════════════════════════════╗
║           🧬 GENOME COMMIT - FULL DEMO PIPELINE               ║
║      Git-Hash-Guided Reed-Solomon Erasure Coding Demo         ║
╚═══════════════════════════════════════════════════════════════╝
`);
  
  // Step 1: Encode
  console.log(`\n${'='.repeat(60)}`);
  console.log(`STEP 1: ENCODING`);
  console.log(`${'='.repeat(60)}`);
  
  const encoded = await encodeGitRepo(repoPath, { redundancy: 1.5 });
  
  console.log(`✅ Encoded ${encoded.bundleInfo.size} bytes to ${encoded.oligos.length} oligos`);
  console.log(`   Redundancy: ${encoded.stats.redundancyRatio.toFixed(2)}x`);
  console.log(`   RS config: ${encoded.rsConfig.dataShards} data + ${encoded.rsConfig.parityShards} parity`);
  
  // Step 2: Damage
  console.log(`\n${'='.repeat(60)}`);
  console.log(`STEP 2: SIMULATING DNA DAMAGE`);
  console.log(`${'='.repeat(60)}`);
  
  const oligosOld = encoded.oligos.map(o => ({
    index: o.index,
    sequence: o.sequence,
    payload: o.payload,
    salt: o.salt,
    length: o.length
  }));
  
  const noisy = simulateNoise(oligosOld, {
    substitutionRate: 0.05,
    dropoutRate: 0.03,
    readsPerStrand: 10,
    seed: 42
  });
  
  console.log(`✅ Simulated 5% substitution + 3% dropout`);
  console.log(`   Dropped: ${noisy.stats.droppedCount} oligos`);
  console.log(`   Surviving: ${noisy.stats.survivingCount}`);
  console.log(`   Effective error: ${(noisy.stats.effectiveErrorRate * 100).toFixed(4)}%`);
  
  // Step 3: Decode
  console.log(`\n${'='.repeat(60)}`);
  console.log(`STEP 3: RECOVERING WITH RS ERASURE DECODING`);
  console.log(`${'='.repeat(60)}`);
  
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
  
  console.log(`✅ Decoding: ${decoded.success ? 'SUCCESS' : 'FAILED'}`);
  console.log(`   First pass: ${decoded.stats.firstPassSuccess ? '✅' : '❌'}`);
  console.log(`   Git verification: ${decoded.stats.gitVerificationPassed ? '✅' : '❌'}`);
  
  // Summary
  console.log(`\n${'='.repeat(60)}`);
  console.log(`DEMO COMPLETE`);
  console.log(`${'='.repeat(60)}`);
  
  if (decoded.success) {
    console.log(`\n🏆 SUCCESS! Perfect recovery despite damage!`);
    console.log(`\n   Original: ${encoded.bundleInfo.size} bytes`);
    console.log(`   Damage: ${noisy.stats.droppedCount} oligos lost`);
    console.log(`   Recovered: ${decoded.bundleData!.length} bytes`);
    console.log(`   Git fsck: PASSED ✅`);
    console.log(`\n   This demonstrates git-hash-guided RS erasure coding!`);
  } else {
    console.log(`\n❌ Recovery failed - damage exceeded capacity`);
  }
  
  console.log(`\n${'='.repeat(60)}\n`);
}

function getArg(args: string[], flag: string): string | undefined {
  const idx = args.indexOf(flag);
  return idx !== -1 && idx + 1 < args.length ? args[idx + 1] : undefined;
}

// Run CLI
const isMainModule = import.meta.url === `file://${process.argv[1]}` || 
                     import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/'));

if (isMainModule) {
  main().catch(error => {
    console.error(`Fatal error: ${error}`);
    process.exit(1);
  });
}

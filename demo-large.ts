/**
 * Demo: Multi-chunk encoding for larger repos
 */

import { encodeGitRepoMultiChunk, exportMultiChunkToFASTA } from './src/codec/encoder-multi-chunk';
import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';

async function main() {
  console.log(`\n${'='.repeat(70)}`);
  console.log(`🧬 GENOME COMMIT - MULTI-CHUNK DEMO`);
  console.log(`${'='.repeat(70)}`);
  
  console.log(`\nThis demo shows encoding larger repositories (10KB+)`);
  console.log(`by splitting into multiple chunks for better error isolation.`);
  
  // Encode with multi-chunk
  console.log(`\n📦 Encoding repository with multi-chunk support...`);
  const result = await encodeGitRepoMultiChunk('./test-repos/test-repo', {
    maxChunkSize: 512,  // Small chunks for demo (normally 2KB+)
    redundancy: 1.5
  });
  
  console.log(`\n${'='.repeat(70)}`);
  console.log(`📊 ENCODING RESULTS`);
  console.log(`${'='.repeat(70)}`);
  console.log(`Bundle size: ${result.bundleInfo.size} bytes`);
  console.log(`Total chunks: ${result.metadata.totalChunks}`);
  console.log(`Chunk size: ${result.metadata.chunkSize} bytes max`);
  console.log(`Total oligos: ${result.stats.totalOligos}`);
  console.log(`Redundancy: ${result.stats.redundancyRatio.toFixed(2)}x`);
  console.log(`Avg screening: ${result.stats.avgScreeningAttempts.toFixed(1)} attempts/oligo`);
  
  // Export to files
  mkdirSync('./output', { recursive: true });
  const exported = exportMultiChunkToFASTA(result);
  
  writeFileSync('./output/multi-chunk.fasta', exported.fasta);
  writeFileSync('./output/multi-chunk.json', exported.metadata);
  
  console.log(`\n✅ Exported to:`);
  console.log(`   - ./output/multi-chunk.fasta`);
  console.log(`   - ./output/multi-chunk.json`);
  
  console.log(`\n${'='.repeat(70)}`);
  console.log(`💡 Benefits of multi-chunk encoding:`);
  console.log(`${'='.repeat(70)}`);
  console.log(`✅ Better error isolation - damage in one chunk doesn't affect others`);
  console.log(`✅ Parallelizable - can encode/decode chunks independently`);
  console.log(`✅ Smaller RS matrices - faster computation`);
  console.log(`✅ Scalable - handles repos of any size`);
  
  console.log(`\n🏆 Ready for large-scale DNA archival!`);
}

main().catch(console.error);

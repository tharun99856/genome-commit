/**
 * Run benchmark comparing all error correction approaches
 */

import { runBenchmark } from './src/benchmark/compare-approaches';

async function main() {
  const result = await runBenchmark({
    repoPath: './test-repos/test-repo',
    trials: 20,
    errorRate: 0.05,      // 5% base substitution
    dropoutRate: 0.03     // 3% strand dropout
  });
  
  console.log('\n✅ Benchmark complete!');
  console.log(`\nKey findings:`);
  console.log(`- Git-Hash-Guided approach achieves ${(result[4].successRate * 100).toFixed(1)}% success rate`);
  console.log(`- RS Standard achieves ${(result[2].successRate * 100).toFixed(1)}% success rate`);
  console.log(`- Improvement: ${((result[4].successRate - result[2].successRate) / result[2].successRate * 100).toFixed(1)}%`);
}

main().catch(console.error);

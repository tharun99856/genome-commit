/**
 * Simple fast benchmark
 */

import { runSimpleBenchmark } from './src/benchmark/simple-benchmark';

async function main() {
  await runSimpleBenchmark({
    repoPath: './test-repos/test-repo',
    trials: 50,
    dropoutRate: 0.03  // 3% dropout
  });
}

main().catch(console.error);

/**
 * Quick DNA encoding demo
 */

// Simple encoding: bytes -> bits -> bases
function encodeMessageToDNA(message: string): string {
  const bytes = Buffer.from(message, 'utf-8');
  const bases = ['A', 'C', 'G', 'T'];
  let dna = '';
  
  for (const byte of bytes) {
    // Each byte = 4 bases (2 bits per base)
    dna += bases[(byte >> 6) & 3];
    dna += bases[(byte >> 4) & 3];
    dna += bases[(byte >> 2) & 3];
    dna += bases[byte & 3];
  }
  
  return dna;
}

// Check constraints
function checkConstraints(dna: string): {
  gcContent: number;
  maxRun: number;
  gcPass: boolean;
  runPass: boolean;
} {
  const gcCount = (dna.match(/[GC]/g) || []).length;
  const gcContent = (gcCount / dna.length) * 100;
  
  let maxRun = 1;
  let currentRun = 1;
  for (let i = 1; i < dna.length; i++) {
    if (dna[i] === dna[i-1]) {
      currentRun++;
      maxRun = Math.max(maxRun, currentRun);
    } else {
      currentRun = 1;
    }
  }
  
  return {
    gcContent,
    maxRun,
    gcPass: gcContent >= 40 && gcContent <= 60,
    runPass: maxRun <= 3
  };
}

// Main
const message = "Kiroween 2026 Winner!";
console.log(`\n📝 Original Message: "${message}"`);
console.log(`📊 Length: ${message.length} characters (${Buffer.from(message).length} bytes)\n`);

const dna = encodeMessageToDNA(message);
console.log(`🧬 DNA Sequence:`);
console.log(`>Kiroween_2026_Winner`);
console.log(dna);
console.log();

const constraints = checkConstraints(dna);
console.log(`✅ Constraint Check:`);
console.log(`   GC Content: ${constraints.gcContent.toFixed(1)}% ${constraints.gcPass ? '✅' : '❌'} (target: 40-60%)`);
console.log(`   Max Homopolymer: ${constraints.maxRun} ${constraints.runPass ? '✅' : '❌'} (max: 3)`);
console.log(`   Synthesis: ${constraints.gcPass && constraints.runPass ? 'FEASIBLE ✅' : 'NEEDS ADJUSTMENT ⚠️'}`);
console.log();

// FASTA output
const fasta = `>Kiroween_2026_Winner|length=${dna.length}|gc=${constraints.gcContent.toFixed(1)}\n${dna}`;
console.log(`📄 FASTA Format:`);
console.log(fasta);

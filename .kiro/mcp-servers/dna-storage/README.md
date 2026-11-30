# DNA Storage MCP Server

Model Context Protocol server that exposes DNA storage operations to Kiro agents.

## Installation

```bash
cd .kiro/mcp-servers/dna-storage
npm install
```

## Configuration

Add to `~/.kiro/settings/mcp.json`:

```json
{
  "mcpServers": {
    "dna-storage": {
      "command": "npx",
      "args": ["tsx", "C:/Users/tharu/Downloads/kirodev hackathon/.kiro/mcp-servers/dna-storage/server.ts"],
      "disabled": false
    }
  }
}
```

## Tools

### dna-encode
Encode data to DNA with Reed-Solomon error correction.

**Input**:
```json
{
  "data": "Hello World",
  "redundancy": 1.5
}
```

**Output**: FASTA format DNA sequence with stats

### dna-decode
Decode DNA back to original data.

**Input**:
```json
{
  "fasta": ">encoded_data\nACGTACGT..."
}
```

**Output**: Original data with verification status

### dna-verify
Check DNA synthesis constraints.

**Input**:
```json
{
  "dnaSequence": "ACGTACGTACGT"
}
```

**Output**: GC content, homopolymer analysis, feasibility

### dna-archive-repo
Archive git repository to DNA.

**Input**:
```json
{
  "repoPath": "./my-repo"
}
```

**Output**: FASTA file location and stats

### dna-stats
Get system statistics.

**Output**: Test coverage, success rate, error correction metrics

## Usage in Kiro

```
You: "Use dna-encode to encode this message: Hello from Kiro!"
Kiro: [calls MCP tool and shows DNA output]

You: "Verify this DNA: ACGTACGTACGT"
Kiro: [calls dna-verify and shows constraints]
```

## Development

```bash
# Start server locally
npx tsx server.ts

# Test tools
echo '{"method":"tools/list"}' | npx tsx server.ts
```

## Architecture

```
Kiro Agent
    ↓ (MCP stdio)
DNA Storage MCP Server
    ↓ (function calls)
Core Encoder/Decoder
    ↓
Git + Reed-Solomon + Constraints
```

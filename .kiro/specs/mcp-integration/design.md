# DNA Storage MCP Integration - Design

## Architecture

```
┌─────────────────────────────────────────────────┐
│              Kiro Agent                         │
│  (Chat Interface / Autonomous Execution)        │
└────────────────┬────────────────────────────────┘
                 │
                 │ MCP Protocol (stdio)
                 ▼
┌─────────────────────────────────────────────────┐
│          DNA Storage MCP Server                 │
│  - Tool: dna-encode                            │
│  - Tool: dna-decode                            │
│  - Tool: dna-verify                            │
│  - Tool: dna-archive-repo                      │
│  - Tool: dna-stats                             │
└────────────────┬────────────────────────────────┘
                 │
                 │ Calls
                 ▼
┌─────────────────────────────────────────────────┐
│       Core DNA Storage System                   │
│  - Encoder (encoder-v2.ts)                     │
│  - Decoder (decoder-v2.ts)                     │
│  - RS Wrapper (rs-wrapper.ts)                  │
│  - Git Integration (simple-bundle.ts)          │
└─────────────────────────────────────────────────┘
```

## MCP Server Design

### Technology Stack
- **Runtime**: Node.js with TypeScript
- **Framework**: @modelcontextprotocol/sdk
- **Transport**: stdio (standard MCP)
- **Process Model**: Long-running, stdio-based

### Tool Implementations

#### dna-encode
```typescript
Input: { data: string, redundancy?: number }
Process:
  1. Convert data to bytes
  2. Call encoder-v2.encodeGitBundle()
  3. Format as FASTA
Output: { fasta: string, stats: object }
```

#### dna-decode
```typescript
Input: { fasta: string }
Process:
  1. Parse FASTA
  2. Call decoder-v2.decodeGitBundle()
  3. Verify with git if applicable
Output: { data: string, verified: boolean }
```

#### dna-verify
```typescript
Input: { dnaSequence: string }
Process:
  1. Check GC content (40-60%)
  2. Check max homopolymer run (≤3)
  3. Validate ACGT only
Output: { valid: boolean, constraints: object }
```

#### dna-archive-repo
```typescript
Input: { repoPath: string }
Process:
  1. Create git bundle
  2. Encode with full pipeline
  3. Save FASTA + metadata
Output: { oligoCount: number, path: string }
```

#### dna-stats
```typescript
Input: {}
Process:
  1. Read system status
  2. Count archived files
  3. Calculate success rate
Output: { stats: object }
```

## Hook Design

### PostFileSave Hook
```json
{
  "trigger": "PostFileSave",
  "matcher": "\\.ts$",
  "action": {
    "type": "command",
    "command": "node archive-script.js"
  }
}
```

**Behavior**:
- Triggers on TypeScript file saves
- Checks if file is in src/codec/
- Encodes diff to DNA
- Logs to console

## Configuration

### .kiro/settings/mcp.json
```json
{
  "mcpServers": {
    "dna-storage": {
      "command": "npx",
      "args": ["tsx", ".kiro/mcp-servers/dna-storage/server.ts"],
      "disabled": false
    }
  }
}
```

### Hook Configuration
Stored in `.kiro/hooks/auto-dna-archive.json`

## Error Handling

### MCP Server Errors
- Invalid input → Return error message
- Encoding failure → Return partial results + error
- Git verification failure → Return data + warning

### Hook Errors
- File too large → Skip with log
- Git not available → Skip with warning
- Encoding timeout → Cancel gracefully

## Demo Workflow

1. **User types in Kiro**: "Encode this message to DNA: Hello World"
2. **Kiro calls**: `dna-encode` tool via MCP
3. **Server responds**: FASTA format DNA
4. **User sees**: DNA sequence with constraints validated
5. **User makes edit**: Saves TypeScript file
6. **Hook fires**: Auto-archives diff
7. **User sees**: "🧬 Archived to DNA" notification

## Testing Strategy

### MCP Server Tests
- Unit tests for each tool
- Integration tests with mock Kiro
- Error handling tests

### Hook Tests
- Trigger on file save
- Skip on non-matching files
- Handle concurrent saves

## Deployment

### Local Development
```bash
npm install
kiro mcp:restart dna-storage
```

### Production
- MCP server runs in Kiro process
- Hooks loaded on session start
- No external deployment needed

## Future Enhancements
- Streaming encode/decode
- Progress callbacks
- Batch operations
- DNA sequence visualization in Kiro

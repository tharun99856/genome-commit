# DNA Storage MCP Integration - Tasks

## Phase 1: MCP Server Setup ✅
- [x] Create `.kiro/mcp-servers/dna-storage/` directory
- [x] Implement server.ts with MCP SDK
- [x] Define 5 tool schemas
- [x] Add package.json with dependencies
- [x] Configure `.kiro/settings/mcp.json`

## Phase 2: Tool Implementation ✅
- [x] Implement `dna-encode` tool
- [x] Implement `dna-decode` tool
- [x] Implement `dna-verify` tool
- [x] Implement `dna-archive-repo` tool
- [x] Implement `dna-stats` tool
- [x] Add error handling for all tools
- [x] Add input validation

## Phase 3: Hook Creation ✅
- [x] Create `auto-dna-archive` hook
- [x] Configure PostFileSave trigger
- [x] Add TypeScript file matcher
- [x] Implement archive logic
- [x] Add logging and feedback

## Phase 4: Integration Testing
- [ ] Test MCP server starts correctly
- [ ] Test each tool via Kiro chat
- [ ] Test hook fires on file save
- [ ] Test error scenarios
- [ ] Test concurrent operations

## Phase 5: Documentation
- [x] Write requirements.md
- [x] Write design.md
- [x] Write tasks.md (this file)
- [ ] Add MCP usage examples
- [ ] Add troubleshooting guide

## Phase 6: Demo Preparation
- [ ] Record Kiro using MCP tools
- [ ] Record hook auto-archiving
- [ ] Show .kiro/ folder structure
- [ ] Demonstrate error handling
- [ ] Show stats and verification

## Testing Checklist

### MCP Server
- [ ] Server starts without errors
- [ ] All tools listed correctly
- [ ] Tool schemas valid
- [ ] Stdin/stdout working

### Individual Tools
- [ ] dna-encode: encodes "Hello World"
- [ ] dna-decode: decodes back to "Hello World"
- [ ] dna-verify: validates GC content
- [ ] dna-archive-repo: archives test repo
- [ ] dna-stats: returns current stats

### Hooks
- [ ] PostFileSave triggers on .ts files
- [ ] Hook command executes
- [ ] Git diff captured
- [ ] Error handling works
- [ ] No infinite loops

### Error Cases
- [ ] Invalid DNA sequence
- [ ] Missing git repository
- [ ] Tool timeout handling
- [ ] Invalid input data
- [ ] Server restart after crash

## Demo Script

### Part 1: Kiro Using MCP (60s)
```
User: "Use dna-encode to encode: Genome Commit is awesome!"
Kiro: [calls MCP tool]
Kiro: "✅ Encoded 29 bytes to DNA..."
[Show FASTA output]
```

### Part 2: Auto-Archive Hook (30s)
```
[Edit encoder-v2.ts]
[Save file]
[Hook fires]
Console: "🧬 Auto-archiving to DNA..."
Console: "✅ 1 file changed, +10 insertions"
```

### Part 3: .kiro/ Showcase (30s)
```
[Open .kiro/ folder]
[Show mcp-servers/dna-storage/]
[Show hooks/auto-dna-archive.json]
[Show specs/mcp-integration/]
```

### Part 4: Verification (30s)
```
User: "Use dna-verify to check this sequence: ACGTACGT"
Kiro: [calls tool]
Kiro: "✅ GC Content: 50%, Max Run: 1 - Synthesis FEASIBLE"
```

## Success Criteria
- [x] All Phase 1-3 tasks complete
- [ ] All testing checklist items pass
- [ ] Demo script rehearsed
- [ ] Video recorded showing Kiro integration
- [ ] Submission includes .kiro/ folder

## Notes
- MCP server uses simplified encoding for demo (full encoder for CLI)
- Hook is non-blocking to avoid slowing down saves
- All tools return JSON-compatible strings
- Error messages are user-friendly

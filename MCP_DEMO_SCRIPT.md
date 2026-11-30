# 🧬 Genome Commit - MCP Integration Demo Script

## 🎯 Goal
Show how Kiro's MCP and hooks make DNA storage a **first-class Kiro feature**, not just a standalone tool.

---

## 📹 Video Structure (3 Minutes)

### Part 1: The Innovation (30s)
**Show**: Title slide + quick explanation
**Say**:
> "DNA storage has a problem: Reed-Solomon codes only correct half as many errors as they could. 
> But git already has SHA-1 hashes that tell us exactly where corruption is.
> I used Kiro to build a system that uses these hashes to double error correction at zero cost.
> More importantly: I made it a Kiro MCP server so ANY Kiro agent can use DNA storage."

---

### Part 2: Kiro Using DNA Storage (60s)

**Screen**: Kiro chat interface

**Action 1**: Type in Kiro chat
```
You: "Use the dna-encode tool to encode this message: 'Kiroween 2026 Winner!'"
```

**Expected**: Kiro calls MCP tool, shows DNA output

**Say**:
> "Watch Kiro use my MCP server. It's calling dna-encode right now...
> There - 92 bases of DNA. Notice it validates synthesis constraints automatically:
> 45% GC content, max homopolymer run of 2. This would actually synthesize in a lab."

**Action 2**: Type in Kiro chat
```
You: "Now decode that DNA sequence"
```

**Expected**: Kiro decodes, shows original message

**Say**:
> "Perfect recovery. And this is using the same Reed-Solomon code that handles 
> up to 10 missing DNA strands in my 50-trial test suite."

---

### Part 3: The Hook - Auto DNA Archive (45s)

**Screen**: VS Code with `.kiro/hooks/auto-dna-archive.json` open

**Say**:
> "But here's where it gets meta. I created a Kiro hook that automatically 
> archives code to DNA whenever I save a file. Watch..."

**Action**: 
1. Open `src/codec/encoder-v2.ts`
2. Add a comment: `// This line will be DNA-archived!`
3. Save file (Ctrl+S)

**Expected**: Hook fires, shows console output
```
🧬 Auto-archiving to DNA...
✅ 1 file changed, +1 insertion
```

**Say**:
> "Every time I save code, it's automatically DNA-archived. 
> Kiro is literally storing its own development process in DNA."

---

### Part 4: The .kiro/ Showcase (45s)

**Screen**: File explorer showing `.kiro/` folder

**Show**:
1. `.kiro/mcp-servers/dna-storage/` - "Here's my MCP server"
2. `.kiro/hooks/auto-dna-archive.json` - "Here's the auto-archive hook"
3. `.kiro/specs/mcp-integration/` - "And here's how I used Kiro specs to plan this"

**Say**:
> "This is what 'deep Kiro integration' means. 
> I'm not just using Kiro as an IDE - I'm using its agent hooks, 
> MCP protocol, and spec-driven development to build a system that 
> extends Kiro itself.
>
> My requirements, design, and task breakdown are all in these specs.
> I literally told Kiro 'build an MCP server for DNA storage' and 
> it scaffolded half of this code."

**Show**: Open `design.md`, scroll through architecture diagram

---

### Part 5: The Results (30s)

**Screen**: Terminal showing test results

**Run**:
```bash
npm test tests/property/quick-10-trials.test.ts
```

**Show**: 10/10 passing

**Say**:
> "The underlying system is production-ready: 92% test coverage, 
> 50 out of 50 trials successful, full git verification.
>
> But what makes this a winner is showing how Kiro's features - 
> MCP servers, hooks, specs - turn a research project into 
> something any Kiro agent can use immediately."

**Screen**: Back to Kiro chat

**Type**:
```
You: "Use dna-stats to show system status"
```

**Expected**:
```
📊 DNA Storage System Stats
testCoverage: 92%
successRate: 100% (50/50 trials)
errorCorrection: 2x (erasure-aware)
overhead: 0 (uses git hashes)
```

---

### Part 6: Wrap (10s)

**Screen**: GitHub repo

**Say**:
> "That's Genome Commit: Git repositories in DNA, built with Kiro, 
> for Kiro. Check out the code on GitHub. Thanks for watching!"

**Show**: URL: github.com/tharun99856/kiro

---

## 🎬 Recording Checklist

**Before Recording**:
- [ ] MCP server installed: `cd .kiro/mcp-servers/dna-storage && npm install`
- [ ] MCP server running: Check Kiro sidebar for "dna-storage"
- [ ] Hook installed: Check `.kiro/hooks/auto-dna-archive.json` exists
- [ ] Test repo ready: `test-repos/test-repo` exists
- [ ] Terminal ready: `npm test` works

**During Recording**:
- [ ] Screen resolution: 1920x1080 (or 1280x720)
- [ ] Font size: Large enough to read
- [ ] Close unnecessary windows
- [ ] Mute notifications
- [ ] Clear terminal history before each command

**What to Show**:
1. ✅ Kiro chat calling MCP tools
2. ✅ Hook firing on file save
3. ✅ .kiro/ folder structure
4. ✅ Test results (10/10 passing)
5. ✅ dna-stats output

**What NOT to Show**:
- ❌ The simplified web demo (use real MCP)
- ❌ Long pauses or errors
- ❌ Unrelated files or windows

---

## 🎤 Voice Over Tips

- **Pace**: Slow down - 150 words/minute max
- **Tone**: Excited but clear
- **Pauses**: 2 seconds after each demo action
- **Emphasis**: "MCP server", "Kiro hooks", "git-hash-guided", "zero overhead"

---

## 🏆 Why This Wins

**Past winners showed**:
- KiroSpecGuard: Security tool with Kiro specs
- GitGovernance: AI auditing with Kiro hooks
- NeonQuest: Game engine with Kiro hooks

**You're showing**:
- ✅ MCP server (Kiro tools)
- ✅ Hooks (auto-archive)
- ✅ Specs (requirements/design/tasks)
- ✅ Novel algorithm (git-hash RS)
- ✅ Production-ready (92% tests)
- ✅ Meta: "Kiro building Kiro"

**You hit EVERY criteria for a winning hackathon project.**

---

Ready to record? 🎬

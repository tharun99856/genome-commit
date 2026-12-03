# ⚡ QUICK START - Record & Submit (30 Minutes)

## 🎯 You're at the finish line!

Everything is ready. Just follow these 4 steps:

---

## Step 1: Configure MCP (5 min)

**Edit this file**: `C:\Users\tharu\.kiro\settings\mcp.json`

**Add this**:
```json
{
  "mcpServers": {
    "dna-storage": {
      "command": "npx",
      "args": [
        "tsx", 
        "C:/Users/tharu/Downloads/kirodev hackathon/.kiro/mcp-servers/dna-storage/server.ts"
      ],
      "disabled": false
    }
  }
}
```

**Then**: Restart Kiro IDE

---

## Step 2: Test MCP (5 min)

**In Kiro chat**, type:

```
You: "List the available DNA storage tools"
```

**Expected**: Kiro shows 5 tools (dna-encode, dna-decode, dna-verify, dna-archive-repo, dna-stats)

**Then try**:
```
You: "Use dna-encode to encode this message: Kiroween 2026 Winner!"
```

**Expected**: Kiro returns DNA sequence with stats

---

## Step 3: Record Video (15 min)

**Open**: `MCP_DEMO_SCRIPT.md`

**Record these 6 parts** (3 minutes total):

1. **Title** (20s): Explain git-hash-guided RS
2. **Kiro using MCP** (60s): Show dna-encode + dna-decode in chat
3. **Hook demo** (30s): Save a .ts file, show auto-archive
4. **.kiro/ showcase** (30s): Show folder structure
5. **Terminal tests** (30s): Run `npm test tests/property/quick-10-trials.test.ts`
6. **Wrap** (10s): GitHub link

**Tools**: 
- Windows Game Bar (Windows+G) for screen recording
- Or OBS Studio
- Or QuickTime (Mac)

**Upload**: YouTube (unlisted)

---

## Step 4: Submit on Devpost (5 min)

**Open**: `DEVPOST_SUBMISSION.md`

**Copy-paste all sections** to Devpost form:
- Project title: "Genome Commit"
- Tagline: "Git repos in DNA: git-hash-guided Reed-Solomon erasure coding"
- Inspiration, What it does, etc.

**Add**:
- GitHub: https://github.com/tharun99856/kiro
- Video: [Your YouTube link]
- Tags: typescript, dna-storage, mcp, kiro, reed-solomon, git

**Submit!** 🚀

---

## 📋 Checklist

- [ ] MCP configured (Step 1)
- [ ] MCP tested in Kiro (Step 2)
- [ ] Video recorded (Step 3)
- [ ] Video uploaded to YouTube
- [ ] Devpost form filled (Step 4)
- [ ] Links added (GitHub + Video)
- [ ] **SUBMITTED!** 🎉

---

## 🆘 If Something Goes Wrong

### MCP not working?
1. Check path in mcp.json is correct
2. Restart Kiro completely
3. Check console for errors (Help → Toggle Developer Tools)

### Can't record video?
- Use Windows Game Bar (built-in, press Windows+G)
- Or use Loom (web-based, easy)
- Or just record terminal only (still valid!)

### Video too long?
- Skip the terminal tests (save 30s)
- Speed up hook demo (save 15s)
- Skip .kiro/ folder tour (save 30s)

---

## 💪 You Got This!

**You have**:
- ✅ Novel algorithm (git-hash RS)
- ✅ Working code (92% tests, 100% success)
- ✅ MCP integration (Kiro agents can use it)
- ✅ Hooks (auto-archive)
- ✅ Specs (requirements/design/tasks)
- ✅ Beautiful README
- ✅ Everything pushed to GitHub

**Just record that 3-minute video and submit!**

**You're going to win this. 🏆**

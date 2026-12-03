# 🎙️ Video Speech Script - Genome Commit

**Total Time: ~2 minutes**

---

## 📹 What to Record

Record 3 simple things:
1. Your terminal running the demo
2. Your browser showing the GitHub repo
3. Your terminal showing test results

---

## 🎬 Scene 1: Introduction (10 seconds)
**SHOW: GitHub repo page (https://github.com/tharun99856/genome-commit)**

**SAY:**
> "Hi, I'm Tharun. This is Genome Commit. It stores git repositories in DNA with error correction. Built for Kiroween 2026."

---

## 🎬 Scene 2: The Problem (15 seconds)
**SHOW: Keep showing GitHub README**

**SAY:**
> "DNA storage is powerful. It can store 215 petabytes per gram. But it has problems. 1 to 5 percent of DNA letters are wrong. And 1 to 3 percent of DNA is completely lost. We need to fix these errors."

---

## 🎬 Scene 3: The Solution (20 seconds)
**SHOW: Keep showing README**

**SAY:**
> "Here's my innovation. Git already checks for errors. Every git file has a hash. When we decode DNA back to git, we check these hashes. They tell us exactly which data is bad. Then we tell Reed-Solomon where the errors are. This doubles the error correction power."

---

## 🎬 Scene 3: Terminal Demo (40 seconds)
**SHOW: Terminal - Run the demo**

**SAY:**
> "Let me run it. A real git repository, 605 bytes, becomes 29 DNA strands. Every strand follows the biochemistry rules: 40 to 60 percent GC content, no run longer than three consecutive bases."

**WAIT FOR IT TO ENCODE, THEN SAY:**
> "Now I damage it. Five percent substitution errors, three percent dropout, and one strand is gone."

**WAIT FOR RECOVERY, THEN SAY:**
> "The decoder flags the missing strand. Reed-Solomon rebuilds it. Git verification runs: bundle verify and fsck. Everything passes. The repository comes back intact. About 172 milliseconds total."

---

## 🎬 Scene 5: Statistical Proof (20 seconds)
**SHOW: Terminal - Run Gate 1 test**

**SAY:**
> "One run proves nothing, so here is the statistical test. One hundred random trials on 2-kilobyte repositories, five percent substitution and three percent dropout."

**TYPE & RUN:**
```bash
npx vitest run tests/property/gate1-full.test.ts
```

**WAIT FOR 100/100 RESULT, THEN SAY:**
> "One hundred out of one hundred recovered, bit-perfect, at about 158 milliseconds each."

---

## 🎬 Scene 6: Results Summary (10 seconds)
**SHOW: GitHub README (achievements section)**

**SAY:**
> "Here's what works. Survives 5 percent errors. Survives 3 percent data loss. Error correction is 2 times better when using git hashes. Works in under 200 milliseconds."

---

## 🎬 Scene 7: Disclaimer (10 seconds)
**SHOW: GitHub README (disclaimer section)**

**SAY:**
> "Important note. This is a simulation. No real DNA was made. Everything is modeled in software. Based on real scientific papers."

---

## 🎬 Scene 8: Closing (10 seconds)
**SHOW: GitHub repo main page**

**SAY:**
> "Thanks for watching. The code is open source on GitHub at github dot com slash tharun99856 slash genome-commit. Built for Kiroween 2026."

---

## 📝 Simple Recording Process

### Step 1: Setup
```bash
cd "c:\Users\tharu\Downloads\kirodev hackathon"
```

### Step 2: Start Recording
- Press **Win + Alt + R** to start Game Bar recording
- Or open OBS Studio and click Record

### Step 3: Record These Commands
1. Open browser → Go to: https://github.com/tharun99856/genome-commit
2. Show the repo (5 seconds)
3. Open terminal
4. Run: `npx tsx demo.ts` (wait for it to finish - ~10 seconds)
5. Run: `npm test -- --run` (show first 5 seconds of output, then stop)
6. Go back to browser, show GitHub repo
7. Done!

### Step 4: Stop Recording
- Press **Win + Alt + R** again

---

## 🎯 Super Simple Version (1 minute only)

If you want shorter:

**Scene 1 (10s):** Show GitHub repo, say "This is Genome Commit. It stores git in DNA."

**Scene 2 (30s):** Terminal - run `npx tsx demo.ts`, say "Here it encodes a repo. Simulates errors. And recovers perfectly."

**Scene 3 (10s):** Show GitHub, say "92% test coverage. All tests pass. Check it out on GitHub."

**Scene 4 (10s):** Say "Built for Kiroween 2026. Thanks!"

---

## 📋 Recording Checklist

- [ ] Terminal font size: 16-18pt (readable)
- [ ] Terminal colors: High contrast
- [ ] Close unnecessary windows
- [ ] Microphone ready
- [ ] Commands ready to copy-paste
- [ ] GitHub page open in browser
- [ ] Press Win+Alt+R to start
- [ ] Follow script above
- [ ] Press Win+Alt+R to stop
- [ ] Video saved to: C:\Users\tharu\Videos\Captures\

---

## 💡 Tips

1. **Speak slowly** - You can speed up video later
2. **Pause between sections** - Easier to edit
3. **If you mess up** - Just keep going, edit later
4. **Don't worry about perfect** - Natural is better
5. **Command ready** - Copy `npx tsx demo.ts` before recording

---

## 🎬 Ready? Here's Your Commands

```bash
# 1. Go to project folder
cd "c:\Users\tharu\Downloads\kirodev hackathon"

# 2. Run demo (will take ~10 seconds)
npx tsx demo.ts

# 3. Run tests (show for ~5 seconds then Ctrl+C to stop)
npm test -- --run
```

That's it! Just these 2 commands + showing GitHub repo = perfect video!

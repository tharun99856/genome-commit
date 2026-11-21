---
inclusion: always
---

# Simulation Claims Discipline

## Hard Rule

**NEVER claim wet-lab results. ALWAYS label everything as simulated.**

This applies to:
- All documentation (README, write-up, video script)
- All UI text and labels
- All test descriptions
- All commit messages and PR descriptions
- All verbal statements in the demo video

## Required Language

✅ **Use these phrases:**
- "simulated DNA storage"
- "modeled synthesis constraints"
- "simulated sequencing noise"
- "based on published constraints from [citation]"
- "validates the codec design through simulation"

❌ **Never use:**
- "DNA synthesis"
- "actual oligos"
- "sequencing results"
- "laboratory validation"
- Any phrasing that implies physical DNA was involved

## UI Text Examples

**Good:**
```
Simulated Noise Injection
Constraint Compliance (Model)
Simulated Read Coverage: 10x
```

**Bad:**
```
Sequencing Errors
Lab Results
Synthesis Quality
```

## Video Script Requirement

Include in the first 20 seconds:
> "Everything you'll see is simulated. No wet-lab work was performed. This validates the codec design using published DNA storage constraints."

## README Placement

Include at the top, immediately after the title:
> **⚠️ IMPORTANT: This is a simulation.** No wet-lab synthesis was performed. All DNA storage properties (noise, constraints, sequencing) are modeled in software.

## Why This Matters

- **Honesty**: Judges need to understand the scope
- **Credibility**: Claiming wet-lab work without it destroys trust
- **Category fit**: Frankenstein is about combining existing systems in novel ways, not about lab research

## Agent Enforcement

When generating any user-facing text:
1. Check if it relates to DNA/synthesis/sequencing
2. If yes, ensure "simulated" or "modeled" language is present
3. Flag any ambiguous phrasing for review

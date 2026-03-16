# Computer Equipment Vault Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Create an Obsidian vault that tracks computer equipment across three systems, game hardware requirements, and supports purchase decisions for a new gaming PC build.

**Architecture:** Markdown files with YAML frontmatter organized into Systems/, Games/, and Templates/ directories. A `.claude/CLAUDE.md` provides standing instructions for Claude Code. A `.gitignore` excludes Obsidian workspace files.

**Tech Stack:** Markdown, YAML frontmatter, Obsidian vault conventions (wikilinks, tags, Dataview-compatible frontmatter)

**Spec:** `docs/superpowers/specs/2026-03-16-computer-equipment-vault-design.md`

---

## Chunk 1: Vault Scaffolding

### Task 1: Create directory structure and config files

**Files:**
- Create: `.gitignore`
- Create: `.claude/CLAUDE.md`

- [ ] **Step 1: Create `.gitignore`**

```
.obsidian/
.trash/
```

- [ ] **Step 2: Create `.claude/CLAUDE.md`**

```markdown
# Computer Equipment Vault

Read all files in Systems/ and Games/ at the start of each conversation to understand current state.

## Context

- All prices in SEK. Used market in Sweden (Blocket, Marketplace, Tradera).
- Systems are rack-mounted and stream games via Moonlight/Sunshine.
- Check the Decisions section in system file bodies before suggesting changes.
- Wife's gaming PC is an active build project — check budget and shopping status.

## When the user finds a deal

1. Check the target specs and price thresholds in the system file
2. Cross-reference game requirements to confirm the part is sufficient
3. Advise buy/pass with reasoning
```

- [ ] **Step 3: Commit**

```bash
git add .gitignore .claude/CLAUDE.md
git commit -m "Add vault config: .gitignore and CLAUDE.md"
```

---

### Task 2: Create templates

**Files:**
- Create: `Templates/System Template.md`
- Create: `Templates/Game Template.md`

- [ ] **Step 1: Create `Templates/System Template.md`**

```yaml
---
name:
status: planning
location: rack
user:
cpu: TBD
gpu: TBD
motherboard: TBD
ram: TBD
storage: TBD
psu: TBD
tags:
  - system
---

## Notes



## Pending Changes

```

- [ ] **Step 2: Create `Templates/Game Template.md`**

```yaml
---
name:
user:
status: target
min_gpu:
rec_gpu:
min_cpu:
rec_cpu:
min_ram:
rec_ram:
storage_gb:
resolution: 1440p
tags:
  - game
---

## Notes



## Benchmark References

```

- [ ] **Step 3: Commit**

```bash
git add Templates/
git commit -m "Add Obsidian templates for systems and games"
```

---

## Chunk 2: System Files

### Task 3: Create Gaming PC system file

**Files:**
- Create: `Systems/Gaming PC.md`

- [ ] **Step 1: Create `Systems/Gaming PC.md`**

```yaml
---
name: Gaming PC
status: active
location: rack
case: Silverstone RM44 4U
streaming: moonlight
user: Craig
cpu: Intel i5-10500
gpu: ASUS TUF RTX 3070
motherboard: TBD
ram: TBD
psu: Corsair RM850x (2024)
cooler: Noctua NH-D15
storage: NVMe 1TB
peripherals:
  - 8BitDo Ultimate Wireless 2.4G
tags:
  - system
  - gaming
---

## Notes

Main gaming rig, rack-mounted. Streaming to devices via Moonlight/Sunshine.

## Pending Changes

- CPU swap: i7-11700K coming from [[Unraid Server]], i5-10500 moves back.

## Decisions

- **2026-03-16 — CPU Swap**: Moving i7-11700K from [[Unraid Server]] to this system. The i5-10500 goes to the server. Reason: server is I/O bound, gaming PC needs the CPU horsepower.
- **2026-03-16 — Controller**: Settled on 8BitDo Ultimate Wireless 2.4G.
```

- [ ] **Step 2: Commit**

```bash
git add "Systems/Gaming PC.md"
git commit -m "Add Gaming PC system file"
```

---

### Task 4: Create Unraid Server system file

**Files:**
- Create: `Systems/Unraid Server.md`

- [ ] **Step 1: Create `Systems/Unraid Server.md`**

```yaml
---
name: Unraid Server
status: active
location: rack
user: Craig
cpu: Intel i7-11700K
gpu: none
motherboard: TBD
ram: TBD
storage: TBD
psu: TBD
tags:
  - system
  - server
---

## Notes

Unraid NAS/server. Primarily I/O bound — CPU horsepower is not critical.

## Decisions

- **2026-03-16 — CPU Swap**: Donating i7-11700K to [[Gaming PC]], receiving i5-10500 in return. The i5 is more than sufficient for Unraid workloads.
```

- [ ] **Step 2: Commit**

```bash
git add "Systems/Unraid Server.md"
git commit -m "Add Unraid Server system file"
```

---

### Task 5: Create Wife Gaming PC system file

**Files:**
- Create: `Systems/Wife Gaming PC.md`

- [ ] **Step 1: Create `Systems/Wife Gaming PC.md`**

```yaml
---
name: Wife Gaming PC
status: planning
location: rack
streaming: moonlight
user: Wife
budget_sek: 10000
spent_sek: 0
market: used
sources:
  - Blocket
  - Marketplace
  - Tradera
cpu: TBD
gpu: TBD
motherboard: TBD
ram: TBD
storage: TBD
psu: TBD
tags:
  - system
  - gaming
---

## Target Specs

Based on [[Hogwarts Legacy]] and [[Fable]] at 1440p:

| Part | Target | Max (SEK) | Good Deal (SEK) | Status |
|------|--------|-----------|-----------------|--------|
| GPU | RTX 3070+ | 3500 | 2800 | looking |
| CPU | i7-10700 / Ryzen 5600X+ | 1500 | 1000 | looking |
| Motherboard | Compatible LGA1200 / AM4 | 800 | 500 | looking |
| RAM | 32GB DDR4 | 600 | 400 | looking |
| Storage | 1TB NVMe | 700 | 500 | looking |
| PSU | 650W+ | 600 | 400 | looking |
| Case | 4U rackmount | 2000 | 1500 | looking |

## Notes

Rack-mounted build. Streaming via Moonlight/Sunshine. Targeting 1440p render resolution on 4K displays.

## Purchases

_None yet._

## Decisions

_None yet._
```

- [ ] **Step 2: Commit**

```bash
git add "Systems/Wife Gaming PC.md"
git commit -m "Add Wife Gaming PC system file with budget and shopping targets"
```

---

## Chunk 3: Game Files

### Task 6: Create game files for Wife's target games

**Files:**
- Create: `Games/Hogwarts Legacy.md`
- Create: `Games/Fable.md`

- [ ] **Step 1: Create `Games/Hogwarts Legacy.md`**

```yaml
---
name: Hogwarts Legacy
user: Wife
status: target
min_gpu: GTX 960
rec_gpu: GTX 1080 Ti
min_cpu: Intel i5-6600
rec_cpu: Intel i7-8700
min_ram: 16
rec_ram: 32
storage_gb: 85
resolution: 1440p
tags:
  - game
---

## Notes

Notoriously GPU-demanding. Recommended specs target 1080p/60fps on High — 1440p needs above-recommended hardware.

Sequel expected 2027 — likely heavier requirements.

## Benchmark References

```

- [ ] **Step 2: Create `Games/Fable.md`**

```yaml
---
name: Fable
user: Wife
status: target
min_gpu: RTX 2060 (predicted)
rec_gpu: RTX 3070 (predicted)
min_cpu: Ryzen 5 3600 (predicted)
rec_cpu: TBD
min_ram: 16
rec_ram: 32
storage_gb: TBD
resolution: 1440p
tags:
  - game
---

## Notes

Fable reboot by Playground Games. Official PC requirements not yet announced. Predictions based on the game's visual scope and open-world demands.

Expected release 2025/2026. Requirements should be updated once official specs are published.

## Benchmark References

```

- [ ] **Step 3: Commit**

```bash
git add "Games/Hogwarts Legacy.md" "Games/Fable.md"
git commit -m "Add game files: Hogwarts Legacy, Fable"
```

---

### Task 7: Create game file for shared game

**Files:**
- Create: `Games/Indiana Jones.md`

- [ ] **Step 1: Create `Games/Indiana Jones.md`**

```yaml
---
name: Indiana Jones and the Great Circle
user: both
status: target
min_gpu: RTX 2060 Super
rec_gpu: RTX 3080 Ti
min_cpu: Intel i7-10700K
rec_cpu: Intel i7-12700K
min_ram: 16
rec_ram: 32
storage_gb: 120
resolution: 1440p
tags:
  - game
---

## Notes

Very demanding — requires hardware ray tracing even at minimum specs. Recommended specs target 1440p High at 60fps. This is the most demanding shared game and a key benchmark for the wife's build.

An RTX 3070 will run this at 1440p Medium with some RT features, but won't hit recommended tier. Consider RTX 3080 if budget allows.

## Benchmark References

```

- [ ] **Step 2: Commit**

```bash
git add "Games/Indiana Jones.md"
git commit -m "Add game file: Indiana Jones and the Great Circle"
```

---

### Task 8: Create game files for Craig's games

**Files:**
- Create: `Games/Cyberpunk 2077.md`
- Create: `Games/Mass Effect.md`
- Create: `Games/Warzone.md`

- [ ] **Step 1: Create `Games/Cyberpunk 2077.md`**

```yaml
---
name: Cyberpunk 2077
user: Craig
status: target
min_gpu: GTX 1060
rec_gpu: RTX 2060 Super
min_cpu: Intel i7-6700
rec_cpu: Intel i7-12700
min_ram: 12
rec_ram: 16
storage_gb: 70
resolution: 1440p
tags:
  - game
---

## Notes

Post-Phantom Liberty requirements. The i7-11700K + RTX 3070 combo (after CPU swap) should handle 1440p High at 50-60fps. RT Ultra will need DLSS enabled.

## Benchmark References

```

- [ ] **Step 2: Create `Games/Mass Effect.md`**

```yaml
---
name: Mass Effect Legendary Edition
user: Craig
status: target
min_gpu: GTX 760
rec_gpu: GTX 1070
min_cpu: Intel i5-3570
rec_cpu: Intel i7-7700
min_ram: 8
rec_ram: 16
storage_gb: 120
resolution: 1440p
tags:
  - game
---

## Notes

Lightweight by modern standards. Any current gaming hardware handles this easily. The 120GB storage footprint is the main concern — three full games in one package.

## Benchmark References

```

- [ ] **Step 3: Create `Games/Warzone.md`**

```yaml
---
name: Call of Duty Warzone
user: Craig
status: target
min_gpu: GTX 1650
rec_gpu: GTX 1660
min_cpu: Intel i3-4340
rec_cpu: Intel i5-2500K
min_ram: 8
rec_ram: 12
storage_gb: 125
resolution: 1440p
tags:
  - game
---

## Notes

Not very demanding on hardware but eats storage. The i7-11700K + RTX 3070 is massive overkill for this game. Main bottleneck is network quality, which matters for Moonlight streaming too.

Requires TPM 2.0 and Secure Boot.

## Benchmark References

```

- [ ] **Step 4: Commit**

```bash
git add "Games/Cyberpunk 2077.md" "Games/Mass Effect.md" "Games/Warzone.md"
git commit -m "Add game files: Cyberpunk 2077, Mass Effect, Warzone"
```

---

## Chunk 4: Memory and Final Setup

### Task 9: Set up Claude Code memory

This task creates the initial Claude Code project memories so future conversations have context. These files live outside the git repo in the Claude Code config directory — they are not committed.

- [ ] **Step 1: Create memory directory and save user memory**

```bash
mkdir -p ~/.claude/projects/-Users-craigmdennis-Documents-Computers/memory
```

Write file to `~/.claude/projects/-Users-craigmdennis-Documents-Computers/memory/user_craig-profile.md`:

```markdown
---
name: craig-profile
description: Craig's profile - Sweden-based, rack-mounted gaming/server setup, Moonlight streaming, used market shopping
type: user
---

Craig is based in Sweden. Has a rack-mounted home server/gaming setup. Streams games via Moonlight/Sunshine. Shops on the Swedish used market (Blocket, Marketplace, Tradera). Building a second gaming PC for his wife within 10,000 SEK budget.
```

- [ ] **Step 2: Save project memory**

Write file to `~/.claude/projects/-Users-craigmdennis-Documents-Computers/memory/project_equipment-vault.md`:

```markdown
---
name: equipment-vault-overview
description: Computer equipment Obsidian vault - three systems, wife's gaming PC build in progress
type: project
---

Computer equipment tracking project using an Obsidian vault. Three systems: Gaming PC (Craig, active), Unraid Server (Craig, active), Wife Gaming PC (Wife, planning).

**Why:** Craig needs to track equipment across systems and make informed purchase decisions for his wife's gaming PC build.

**How to apply:** Active project is sourcing parts for the wife's build from the Swedish used market. Key decision pending: CPU swap of i7-11700K from server to gaming PC. Always read Systems/ and Games/ files at conversation start.
```

- [ ] **Step 3: Create MEMORY.md index**

Write file to `~/.claude/projects/-Users-craigmdennis-Documents-Computers/memory/MEMORY.md`:

```markdown
- [craig-profile](user_craig-profile.md) — Sweden-based user with rack-mounted gaming/server setup
- [equipment-vault-overview](project_equipment-vault.md) — Obsidian vault tracking three computer systems and wife's build project
```

- [ ] **Step 4: Verify vault is complete**

Memory files are outside the git repo — no commit needed for them. Verify the vault itself:

```bash
git status
git log --oneline
```

Expected: clean working tree, commits for each task above.

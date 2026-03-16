# Computer Equipment Vault — Design Spec

## Overview

An Obsidian vault for tracking computer equipment across multiple systems, supporting purchase decisions for a new gaming PC build, and maintaining decision history across Claude Code conversations.

The user has two existing systems (a gaming PC and an Unraid server) and is planning a third (a gaming PC for his wife). Each system has target games with specific hardware requirements. The wife's build will be sourced from the Swedish used market within a 10,000 SEK budget.

## Users

- **Craig** — gaming PC, Unraid server
- **Wife** — new gaming PC (planned)

## Goals

1. Document what equipment exists and where it lives
2. Track target games and their hardware requirements
3. Support purchase decisions for the wife's build with budget tracking, price thresholds, and deal evaluation
4. Maintain decision history with the ability to revoke or supersede decisions
5. Persist context across multiple Claude Code conversations

## Vault Structure

```
Computers/
├── .claude/
│   └── CLAUDE.md
├── Systems/
│   ├── Gaming PC.md
│   ├── Unraid Server.md
│   └── Wife Gaming PC.md
├── Games/
│   ├── Hogwarts Legacy.md
│   ├── Cyberpunk 2077.md
│   ├── Indiana Jones.md
│   ├── Fable.md
│   ├── Mass Effect.md
│   └── Warzone.md
├── Templates/
│   ├── System Template.md
│   └── Game Template.md
└── .gitignore
```

## File Formats

### System Files

Markdown with YAML frontmatter. Parts are simple key-value pairs in frontmatter. Narrative, pending changes, decisions, and shopping details live in the body.

**System frontmatter schema:**

| Field | Required | Notes |
|-------|----------|-------|
| `name` | yes | Display name |
| `status` | yes | `active`, `planning`, `retired` |
| `location` | yes | Where it physically lives (e.g., `rack`) |
| `user` | yes | `Craig` or `Wife` |
| `cpu` | yes | Current CPU, or `TBD` if planning |
| `gpu` | yes | Current GPU, or `TBD` if planning |
| `motherboard` | yes | Current motherboard, or `TBD` if planning |
| `ram` | yes | Current RAM, or `TBD` if planning |
| `storage` | yes | Current storage, or `TBD` if planning |
| `psu` | yes | Current PSU, or `TBD` if planning |
| `case` | no | Case name, omit if undecided |
| `cooler` | no | CPU cooler, omit if stock |
| `streaming` | no | Streaming tech (e.g., `moonlight`) |
| `peripherals` | no | List of peripherals |
| `budget_sek` | no | Only for systems in `planning` status |
| `spent_sek` | no | Only for systems in `planning` status |
| `market` | no | `new` or `used`, only for planning |
| `sources` | no | List of marketplaces, only for planning |
| `tags` | yes | Always includes `system` |

**Field conventions:**
- Required fields use `TBD` when the value is not yet known (on `planning` systems: not yet decided; on `active` systems: exists but not yet recorded)
- Optional fields are omitted entirely when not applicable (don't use `TBD` for optional fields)
- When a decision is executed (e.g., a CPU swap completes), update the frontmatter to reflect current reality and note the change in the Decisions section of the body

**Existing system example** (`Systems/Gaming PC.md`):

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
```

**Server example** (`Systems/Unraid Server.md`):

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

**Planned system example** (`Systems/Wife Gaming PC.md`):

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
```

**Shopping table columns:**
- **Target** — the part spec to aim for
- **Max (SEK)** — absolute ceiling; don't buy above this
- **Good Deal (SEK)** — a price worth acting on quickly
- **Status** — `looking`, `found` (spotted but not bought), `purchased`

When a part is purchased, it moves from the shopping table to the Purchases section with date, price, and source. The frontmatter `TBD` value updates to the actual part name, and `spent_sek` increments.

### Game Files

Markdown with YAML frontmatter containing hardware requirements. Body holds qualitative notes and benchmark references.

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

Notoriously demanding on GPU. Sequel expected 2027 — likely heavier requirements.

## Benchmark References

Links to benchmark videos or articles for specific hardware combos.
```

**Game statuses:**
- `target` — want to play, hardware not yet confirmed
- `playable` — hardware meets recommended requirements
- `playing` — actively playing
- `completed` — finished

**Game user assignment:**
- `user` field can be `Craig`, `Wife`, or `both`

| Game | User |
|------|------|
| Hogwarts Legacy | Wife |
| Fable | Wife |
| Indiana Jones | both |
| Cyberpunk 2077 | Craig |
| Mass Effect | Craig |
| Warzone | Craig |

### Templates

Obsidian-compatible templates with the correct frontmatter fields pre-filled.

**System Template:**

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

**Game Template:**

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

## Decision Tracking

Decisions are tracked in the body of the system files they affect, not as separate files. Cross-references between systems use Obsidian `[[wikilinks]]`.

**Format for active decisions:**

```markdown
## Decisions

- **2026-03-16 — CPU Swap**: Moving i7-11700K from [[Unraid Server]] to this system. The i5-10500 goes to the server. Reason: server is I/O bound, gaming PC needs the CPU horsepower.
```

**Format when revoking a decision:**

The original entry stays in place with a `~~strikethrough~~` and a follow-up line explaining the change:

```markdown
- ~~**2026-03-16 — CPU Swap**: Moving i7-11700K from [[Unraid Server]] to this system.~~
  - **Revoked 2026-04-01**: Found a better deal on a Ryzen 5800X, going AMD instead.
```

Claude Code memory stores the soft context around why decisions were made or changed, so it carries across conversations.

## Persistence Strategy

### CLAUDE.md (automatic, every conversation)

Standing instructions loaded into every Claude Code conversation in this directory:

- Read system files at conversation start
- All prices in SEK, used market in Sweden
- Check system file bodies for active decisions before suggesting changes
- Sources: Blocket, Marketplace, Tradera

### Claude Code Memory (cross-conversation context)

Stored in the Claude Code project memory system:

- User preferences and constraints
- Decision reasoning and revocation history
- What was discussed in previous conversations
- Price intelligence and deal evaluation context

### What stays where

| Vault files | Claude Code memory |
|---|---|
| Current part lists | Why decisions were made/revoked |
| Game requirements | User preferences |
| Budget and shopping tables | Previous conversation context |
| Notes and pending changes | Price intel and deal evaluation |

### CLAUDE.md Content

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

### .gitignore Content

```
.obsidian/
.trash/
```

The `.obsidian/` folder contains Obsidian workspace settings (personal to each user). `.trash/` is Obsidian's soft-delete folder.

## Cross-Referencing

- Obsidian `[[wikilinks]]` connect systems to each other and to games
- YAML frontmatter is Dataview-compatible for queries
- Tags (`system`, `gaming`, `game`) enable Obsidian tag-based navigation

## Streaming Architecture

All gaming PCs are rack-mounted and use Moonlight (client) + Sunshine (host) for game streaming to various devices (displays, phones). This means builds prioritize compute performance over physical proximity to displays — network performance matters but the systems themselves stay in the rack.

## Constraints

- Budget: 10,000 SEK for wife's build
- Market: Swedish used market (Blocket, Marketplace, Tradera)
- Resolution: 1440p render, displayed on 4K screens and phones
- Form factor: 4U rackmount preferred, traditional case acceptable short-term
- All target games must be playable at recommended settings at 1440p

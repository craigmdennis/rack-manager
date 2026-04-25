# Unraid Deployment Design

**Date:** 2026-04-25
**Status:** Approved, ready for implementation plan

## Goal

Deploy Rack Manager to an Unraid server so that:

1. The app is reachable from any device on the LAN at `http://<unraid-ip>:<host-port>` (default example `8181`; the host port is freely chosen at the Unraid Add Container step).
2. Rack data persists on the Unraid host (not just browser localStorage), surviving browser cache clears and shared across devices/browsers.
3. New versions pushed to `main` flow automatically to the running container, with a manual "force update" button also available in the Unraid UI.
4. The user can transfer their existing dev-environment data to the deployed instance by importing the dev `data/rack-data.json` from inside the running app (no SSH or file-copy required).
5. A README walks a fresh user from zero to a running container without needing any other doc.

## Non-Goals

- Remote (off-LAN) access. LAN-only is sufficient.
- Authentication. Personal-use app on a trusted network.
- HTTPS / custom domain.
- Multi-architecture builds. Unraid is x86_64; `linux/amd64` only.
- A Community Applications (CA) `.xml` template. Manual container add is fine.

## Architecture

### Production server (`server/index.mjs`)

A small Node HTTP server (~40 lines) using only Node built-ins (`http`, `fs/promises`, `path`). Zero runtime dependencies.

Responsibilities:
- Serve static files from `dist/` (Vite build output).
- `GET /api/data` → return the contents of `data/rack-data.json`.
- `POST /api/data` → overwrite `data/rack-data.json` with the request body.
- Fall back to `index.html` for unknown routes (SPA client-side routing).
- Listen on `0.0.0.0:${PORT}`, default `8080`.
- On first start, if `data/rack-data.json` does not exist, seed it from the bundled `src/data/initial-data.json`. Without this, the first `GET` would 404 and the UI would render an empty rack indefinitely.

This duplicates the small read/write logic from the Vite plugin in `vite.config.ts`. Sharing code between dev plugin and production server is not worth the abstraction — they are different runtimes and the shared logic is ~10 lines.

### Container image (`Dockerfile`)

Multi-stage build:

**Stage 1 — `builder`** (`node:20-alpine`):
- `WORKDIR /app`
- Copy `rack-manager/package*.json`
- `npm ci`
- Copy the rest of `rack-manager/`
- `npm run build` → produces `dist/`

**Stage 2 — `runtime`** (`node:20-alpine`):
- `WORKDIR /app`
- Copy `dist/` from builder
- Copy `server/index.mjs` from builder (or repo root, depending on final layout)
- Copy `src/data/initial-data.json` (needed for first-run seeding)
- `EXPOSE 8080`
- `CMD ["node", "server/index.mjs"]`

No `node_modules` in the runtime stage (server has zero deps). Final image expected ~50 MB.

### Repo additions

- `Dockerfile` (root)
- `.dockerignore` (root) — excludes `node_modules`, `data/`, `.worktrees/`, `dist/`, `.git/`, etc.
- `server/index.mjs`
- `.github/workflows/docker-publish.yml`
- README updates (see below)

## Build & Publish Pipeline

### `.github/workflows/docker-publish.yml`

Triggers:
- `push` to `main`
- `workflow_dispatch` (manual run from GitHub UI)

Steps:
1. `actions/checkout@v4`
2. `docker/login-action@v3` against `ghcr.io` using built-in `GITHUB_TOKEN` (no secrets to configure).
3. `docker/metadata-action@v5` to compute tags: `latest` and `sha-<commit>`.
4. `docker/build-push-action@v5` — build for `linux/amd64`, push both tags.

Permissions block in the workflow:
```yaml
permissions:
  contents: read
  packages: write
```

### One-time post-build step

After the first successful workflow run, the GHCR package defaults to private. The user must change it to public once via the GitHub UI:

> Profile → Packages → `rack-manager` → Package settings → Change visibility → Public

After this, all subsequent pushes inherit the public visibility.

## Unraid Setup

### Rack Manager container

In **Docker tab → Add Container**:

| Field | Value |
|---|---|
| Name | `rack-manager` |
| Repository | `ghcr.io/<github-username>/rack-manager:latest` |
| Network Type | `bridge` |
| Port | Container `8080` → Host `8181` (any free host port works; `8181` chosen because `8080` is already in use on this user's Unraid) |
| Path | Container `/app/data` → Host `/mnt/user/appdata/rack-manager/data` |

The host path `/mnt/user/appdata/rack-manager/data` should be created via the Unraid file manager before starting the container, so the bind mount targets an existing directory.

Access at `http://<unraid-ip>:8181` (substitute whichever host port was chosen).

### Watchtower (auto-update)

Separate container, install once:

| Field | Value |
|---|---|
| Repository | `containrrr/watchtower:latest` |
| Path | `/var/run/docker.sock` → `/var/run/docker.sock` |
| Post Arguments | `--cleanup --interval 3600` |

Watchtower polls every hour (3600s), pulls newer `:latest` images, restarts affected containers, and removes the old image (`--cleanup`).

By default Watchtower watches **every** container on the host. If the user wants it to watch only `rack-manager`, change the post-args to `--cleanup --interval 3600 --label-enable` and add the label `com.centurylinklabs.watchtower.enable=true` to the rack-manager container only. (Documented in the README as an optional refinement.)

The Unraid Docker tab also shows an "update available" indicator independently of Watchtower, so the manual press-button update path works either way.

## Data persistence & first-run

- Server reads/writes `/app/data/rack-data.json` inside the container.
- This path is bind-mounted to `/mnt/user/appdata/rack-manager/data/rack-data.json` on the Unraid host.
- On first container start, if the file does not exist, the server seeds it by copying `src/data/initial-data.json` (baked into the image at build time).
- Backups: any standard appdata backup tool (e.g., the CA Backup/Restore plugin) covers it automatically.

## Data Management UI (import / export)

To bring an existing dev-environment dataset into the deployed instance — and to give users a clean download/restore path for backups — add a "Data" menu in the app header.

### Coverage

The persisted shape (`AppData` in `src/store/store.ts:194`) is exactly:

```ts
{ rack, devices, games, components }
```

Everything else in the Zustand store is ephemeral UI state (`selectedDeviceId`, `activeTab`, `theme`, `creating*` flags). These are intentionally **not** part of import/export — they are session/UI concerns, not user-configurable data.

The `rack` object includes `totalU` and `slots[]`. Each `Device`, `Game`, and `Component` record carries every editable field used by its respective detail sheet (name, productName, type, uSize, system, status, requirements, etc.). The implementation must include a verification step that walks the data model and confirms every field reachable through any editor UI is present in the exported JSON.

### Backend wiring (already in place)

`exportData()` and `importData(json)` already exist in `src/store/store.ts:533-546`:
- `exportData()` returns a pretty-printed JSON string of the `AppData` shape.
- `importData(json)` parses, runs `migrateData()` (handles older schemas), calls `saveData()` (writes to localStorage **and** POSTs to `/api/data`), and resets selection state.

No store changes needed — only UI.

### UI

A "Data" button in the app header opens a small menu with three actions:

1. **Export** — calls `exportData()`, triggers a browser download named `rack-data-YYYY-MM-DD.json`.
2. **Import** — opens a file picker (`<input type="file" accept="application/json">`); on file select, reads the file as text and calls `importData()`. Show a confirmation dialog first ("This replaces all current rack, device, game, and component data. Continue?") because import is destructive.
3. **Reset to defaults** — calls existing `resetData()` with the same confirmation pattern. (Already implemented in the store; just needs the UI hook.)

After a successful import or reset, show a brief toast/inline confirmation so the user knows it took effect.

### Dev → Prod transfer flow

Documented in the README:
1. In the dev environment, open the app and click **Data → Export**. (Or copy `data/rack-data.json` from the dev repo directly — both produce the same file.)
2. In the deployed Unraid instance, open the app at `http://<unraid-ip>:<host-port>` and click **Data → Import**, then select the file.
3. Done — the server writes the file to the bind-mounted appdata path and all browsers will pick it up on next load.

## README documentation

Update the root `README.md` (or `rack-manager/README.md` — confirm during implementation) with a new **Deployment** section:

1. **Prerequisites** — GitHub account, Unraid 6.10+ with Docker enabled, Community Applications plugin installed (for Watchtower).
2. **One-time GitHub setup**
   - Fork or own the repo.
   - First push to `main` triggers the workflow automatically.
   - Make the GHCR package public — exact click-path: Profile → Packages → `rack-manager` → Package settings → Change visibility → Public.
3. **One-time Unraid setup** — exact field-by-field values from the table above. Include a note to create `/mnt/user/appdata/rack-manager/data` first via the Unraid file manager.
4. **Watchtower setup** — exact container template fields and the `--cleanup --interval 3600` post-arg explanation. Optional `--label-enable` variant for users who want Watchtower to watch only this container.
5. **Updating** — three documented options:
   - Automatic (Watchtower, hourly).
   - Manual via Unraid UI ("Check for Updates" → "Apply Update" in the Docker tab).
   - Manual via CLI (`docker pull` + `docker restart`) for power users.
6. **Rolling back** — change the container's Repository field from `:latest` to `:sha-<commit>` to pin a specific build.
7. **Backing up data** — two options:
   - **In-app:** click **Data → Export** in the header to download a JSON snapshot.
   - **On the host:** copy `/mnt/user/appdata/rack-manager/data/rack-data.json` (this is the entire app state).
8. **Importing dev data into the deployed instance** — open the app at `http://<unraid-ip>:<host-port>`, click **Data → Import**, select the dev environment's `data/rack-data.json` (or a previously exported snapshot). Confirm the destructive replace prompt.
9. **Troubleshooting** — at minimum:
   - Container won't start → check port collision (default example uses host port `8181` to avoid the common `8080` clash; pick any free port).
   - Updates not appearing → check Watchtower logs; confirm GHCR package is Public.
   - Data resets on restart → confirm the appdata bind mount path is correct and writable.
   - Import did nothing → open browser devtools console; the store logs `Invalid import data:` with the parse error if the JSON is malformed.

The implementation plan must include a verification step: walk the README from a fresh user's perspective and confirm it gets them from zero to a running container without needing any other documentation.

## Risks & Mitigations

| Risk | Mitigation |
|---|---|
| GHCR package stays private after first build, Unraid pull fails | README highlights this step explicitly; troubleshooting entry covers the symptom. |
| Watchtower restarts the container while user is mid-edit | Hourly cadence + LAN-only personal use makes this acceptable; `localStorage` in the browser preserves UI state across reload. |
| First-run seed file drifts from `initial-data.json` | Seeding always reads from the bundled file; no separate seed asset to maintain. |
| Concurrent writes from multiple browsers race on the JSON file | Out of scope — single-user personal app. Last write wins, same as today's Vite plugin behavior. |

## Out of Scope (future work)

- Auth / multi-user support.
- HTTPS / reverse proxy / remote access.
- Database-backed storage instead of a single JSON file.
- ARM64 image for non-x86 Unraid hosts.
- Community Applications XML template.

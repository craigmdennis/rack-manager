# Rack Manager

Visual rack builder for managing rack-mounted equipment (servers, networking gear, components, games). Vite + React + TypeScript + Tailwind, with a tiny zero-dependency Node server for production deploys.

## Local development

All commands run from `rack-manager/`:

```bash
npm install
npm run dev          # http://localhost:5173 (or :host:5173 over LAN)
npm run build        # type-check + Vite build to dist/
npm run lint
npm run test         # vitest
```

Server-side tests (the production HTTP server) run from the repo root:

```bash
node --test server/index.test.mjs
```

## Deployment (Unraid via Docker + GHCR)

Deploy Rack Manager to an Unraid server with auto-update from the GitHub repo and a JSON file persisted to the Unraid host.

### Prerequisites

- A GitHub account that owns (or has a fork of) this repo.
- Unraid 6.10 or newer with Docker enabled.
- The Community Applications plugin (only required for Watchtower).

### One-time GitHub setup

1. Push to `main` (or trigger the `docker-publish` workflow manually under the Actions tab). This builds and pushes `ghcr.io/<your-username>/rack-manager:latest` and `ghcr.io/<your-username>/rack-manager:sha-<commit>`.
2. **Make the image public** (otherwise Unraid cannot pull it):
   - GitHub → your profile picture → **Your packages**
   - Open `rack-manager`
   - **Package settings** → **Danger Zone** → **Change visibility** → **Public**

### One-time Unraid setup

1. In Unraid, create the appdata directory: `/mnt/user/appdata/rack-manager/data` (use the file manager or `mkdir -p` over SSH).
2. **Docker tab → Add Container**, fill in:

   | Field | Value |
   |---|---|
   | Name | `rack-manager` |
   | Repository | `ghcr.io/<your-username>/rack-manager:latest` |
   | Network Type | `bridge` |
   | Port | Container `8080` → Host `8181` (any free port works; `8080` is often already in use) |
   | Path | Container `/app/data` → Host `/mnt/user/appdata/rack-manager/data` |

3. Apply. Once running, open `http://<unraid-ip>:8181` from any device on your LAN.

### Auto-updates with Watchtower

1. **Docker tab → Add Container**:

   | Field | Value |
   |---|---|
   | Repository | `containrrr/watchtower:latest` |
   | Path | Container `/var/run/docker.sock` → Host `/var/run/docker.sock` |
   | Post Arguments | `--cleanup --interval 3600` |

2. Apply. Watchtower polls hourly, pulls newer `:latest` images, restarts the affected containers, and removes the old image (`--cleanup`).

By default Watchtower watches every container on the host. To restrict it to `rack-manager` only, change the post-args to `--cleanup --interval 3600 --label-enable` and add the label `com.centurylinklabs.watchtower.enable=true` to the rack-manager container.

### Updating manually

Three options, pick whichever you prefer:

- **Automatic** — Watchtower (above), every hour.
- **Unraid UI** — Docker tab → click **Check for Updates** → if an update is shown, click **Apply Update** on the rack-manager row.
- **CLI** — over SSH: `docker pull ghcr.io/<your-username>/rack-manager:latest && docker restart rack-manager`.

### Importing your existing dev data

1. In your dev environment, open the **Settings** tab from the sidebar and click **Export JSON**. (Or copy `rack-manager/data/rack-data.json` from the dev repo directly — both produce the same file.)
2. In the deployed instance, open **Settings** → **Import JSON** → select the file → confirm. The server writes the file to `/mnt/user/appdata/rack-manager/data/rack-data.json` and all other browsers will pick it up on next reload.

### Backing up

Either:

- **In-app:** Sidebar → **Settings** → **Export JSON** downloads a complete snapshot.
- **On the host:** `/mnt/user/appdata/rack-manager/data/rack-data.json` is the entire app state (and `rack-data.json.bak` holds the previous version, written automatically before each save). Any standard appdata backup tool (e.g., the CA Backup/Restore plugin) covers both.

### Rolling back

In the Unraid container template, change Repository from `ghcr.io/<your-username>/rack-manager:latest` to `ghcr.io/<your-username>/rack-manager:sha-<commit>` to pin a specific build. (Find SHAs under the GitHub package's Versions list.)

### Troubleshooting

- **Container won't start** — Port collision. Pick a different host port in the container template.
- **Unraid can't pull the image** — Check that the GHCR package visibility is set to Public.
- **Updates not appearing** — Check Watchtower logs (Docker tab → Watchtower → Logs). Confirm the rack-manager container's tag is `:latest`, not a pinned `:sha-*`.
- **Data resets on container restart** — Confirm the bind mount path under Path is `/app/data` → `/mnt/user/appdata/rack-manager/data` and that the host directory exists and is writable.
- **Import did nothing** — Open the browser devtools console. The store logs `Invalid import data:` with the JSON parse error if the file is malformed.
- **Server returned 409 on save** — A safety guard refuses any write that would silently drop 3+ entries. This usually means a fresh browser tried to overwrite real data with the seed. Use Settings → Import JSON (or Reset) to perform a deliberate, force-confirmed write.

## Project layout

- `rack-manager/` — the Vite app (React, Zustand store, Tailwind)
- `server/` — production HTTP server (Node built-ins only) used by the Docker image
- `Dockerfile`, `.dockerignore` — multi-stage build for the deployed image
- `.github/workflows/docker-publish.yml` — publishes `ghcr.io/<owner>/rack-manager` on every push to `main`
- `docs/` — design specs and implementation plans

# Snip (Aggregator)

Snip is a tiny URL shortener split into one backend and two clients:

- Backend API server (`backend/`)
- Frontend web app (`frontend/`)
- CLI client (`cli/`)

This repository root is an aggregator superproject that pins each layer as a Git submodule.

It also includes a generated release layer at `bundle/` (tracking branch `bundle`).
Treat `bundle/` as generated output: do not hand-edit it.

## API Contract

| Method | Path | Request | Response |
|---|---|---|---|
| POST | `/api/links` | `{ "url": "https://..." }` | `201` `{ code, url, shortUrl, hits, createdAt }` or `400` |
| GET | `/api/links` | - | `200` array of links |
| GET | `/:code` | - | `302` redirect to original URL and increments hits, or `404` |

## Layout: Branch-Per-Layer + Submodules

| Path | Submodule remote | Tracked branch |
|---|---|---|
| `backend/` | this same repo | `backend` |
| `frontend/` | this same repo | `frontend` |
| `cli/` | this same repo | `cli` |
| `bundle/` | this same repo | `bundle` |

## Clone

Use recursive clone so submodule folders are populated:

```bash
git clone --recurse-submodules https://github.com/shermane-sj/23Jul.git
```

If you already cloned without recursion:

```bash
git submodule update --init --recursive
```

## Run

From the repository root:

```bash
cd backend
bun start
```

```bash
cd frontend
npm install
npx ng serve
```

```bash
cd cli
node cli.js ls
node cli.js add https://example.com
node cli.js open <code>
```

```bash
node scripts/build-bundle.mjs        # regenerate bundle/ locally
node scripts/build-bundle.mjs --push # regenerate + push bundle and main
```

The backend defaults to `http://localhost:3000`. The CLI uses `SNIP_API` to override.

## Update Workflow

1. Make changes inside a submodule directory (`backend/`, `frontend/`, or `cli/`).
2. Commit and push in that submodule (to its tracked branch).
3. Return to this superproject and bump the submodule pointer:

```bash
git submodule update --remote <path>
git add <path>
git commit -m "Bump <path>"
```

Without the pointer bump commit in this aggregator, collaborators will keep the old pinned submodule commit.

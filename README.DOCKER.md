# Docker / VPS deployment

| | |
| :--- | ---: |
| **Repo** | `unlockedventures/unlocked-ventures` · `main` |
| **Live** | https://unlockedventures.com |

**Tracked packaging:** Dockerfiles · compose · `.github/`  
**Coding:** root `README.md` (`pnpm`)

## Zero downtime

When present locally:

- `automation/DEPLOYMENT-GUIDE.md` — business narrative for **nginx upstream flips** (`:3000` ↔ `:3001`)
- `automation/unlocked-venture-deployment.pdf` — technical desk reference (5 pages)

Agents without that folder: root **`AGENTS.md`** § Production deploy (the production deploy role). A push of a tag matching `prod-*` starts GitHub Actions **Deploy IONOS**. The format is an annotated `prod-yyyy.MM.n` tag on `main`. Phrases **deploy**, **deploy in prod**, **deploy it**, and **trigger deploy** mean: compare `origin/main` with the latest `prod-*` tag first, then push that tag only if existing database rows and media stay. That tag push is the trigger. Pushing `main` does not deploy. VPS database and media are reused, not wiped.

## Private repository

Supported via VPS read-only Deploy key over SSH. No credentials belong in tracked docs.

## Optional local library

`automation/` may exist on an operator machine. It is **gitignored** and must never be committed.

## Local Compose

Copy `.env.example` → `.env`, fill the placeholders, then `docker compose up -d --build`.
You do not need GitHub Actions secrets to run locally.
Empty Postgres ⇒ blank `localhost:3000` until you import a dump (`scripts/import-db.sh`).


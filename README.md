# Unlocked Ventures

Marketing site and content admin for Unlocked Ventures. The public site is a Next.js app. Editors manage pages, media, and site content in [Payload CMS](https://payloadcms.com).

The CMS covers company pages, solutions, case studies, awards, news, podcasts,
media, navigation, contact information, and a contact inbox. It also includes
podcast content generation tools. Repository development instructions and
engineering principles live in [AGENTS.md](AGENTS.md).

## Technology stack

- Next.js 16 App Router, React 19, and strict TypeScript.
- Payload CMS 3 with PostgreSQL and Lexical rich text editing.
- Tailwind CSS 4, Radix UI, shadcn, and Lucide icons.
- TanStack Query, Zustand, and React Hook Form.
- Nodemailer for optional SMTP delivery and Sharp for image processing.
- Vitest with Testing Library and Playwright for browser tests.
- pnpm for day-to-day development. Docker/Compose is optional packaging (see below).

See `package.json` for exact versions and supported runtime engines.

## Project structure

| Path                                            | Responsibility                                                                                               |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `src/payload.config.ts`                         | Collections, globals, admin views, adapters, seeds, endpoints                                                |
| `src/app/(frontend)/`                           | Public pages, layouts, styles, and public API routes                                                         |
| `src/app/(payload)/`                            | Payload admin and API integration, generated import map                                                      |
| `src/access/`                                   | Shared RBAC policies and permission definitions                                                              |
| `src/collections/`                              | Portal users, roles, media, awards, news, podcasts, case studies, badges, solutions, logos, contact messages |
| `src/globals/`                                  | Singleton page/section content, navigation, header, footer, site settings                                    |
| `src/components/admin/`                         | Custom dashboard, navigation, login, and editor controls                                                     |
| `src/admin/`                                    | Shared editor guidance and admin organization                                                                |
| `src/components/`, `src/blocks/`, `src/fields/` | Shared UI, content blocks, field definitions                                                                 |
| `src/lib/`, `src/hooks/`, `src/stores/`         | Helpers, hooks, client state                                                                                 |
| `src/endpoints/`                                | Custom Payload endpoints, including dashboard statistics                                                     |
| `src/pipeline/`, `src/studio/`                  | Podcast generation workflows and studio services                                                             |
| `src/data/`                                     | Content seeds and data backfills                                                                             |
| `src/migrations/`, `scripts/ensure-*.sql`       | Migrations and additive schema compatibility updates                                                         |
| `src/payload-types.ts`                          | Generated Payload types                                                                                      |
| `tests/int/`, `tests/e2e/`                      | Vitest and Playwright suites                                                                                 |
| `public/brand/`                                 | Unlocked Ventures brand assets                                                                               |

Imports use `@/*` for `src/` and `@payload-config` for the Payload configuration.

## Develop locally (default)

Use pnpm on your machine. You do not need Docker, Compose networks, or VPS deploy
steps for normal feature work.

### Prerequisites

- Node.js 20.9 or newer (18.20.2 or newer is also accepted)
- pnpm 9, 10, or 11
- PostgreSQL 15 or newer

Enable pnpm with Corepack if it is not already installed:

```bash
corepack enable
corepack prepare pnpm@10 --activate
```

### Setup

1. Clone the repository and move into it:

```bash
git clone https://github.com/unlockedventures/unlocked-ventures.git
cd unlocked-ventures
```

2. Install dependencies:

```bash
pnpm install
```

3. Start PostgreSQL and create a database named `unlocked_ventures`.

4. Create the local environment file:

```bash
cp .env.example .env
```

5. Open `.env` and set:

- `DATABASE_URL` — for **pnpm on the host**, use `127.0.0.1` (not `db`). For
  **Docker Compose**, keep host `db` as in `.env.example`.
- `PAYLOAD_SECRET` and `TRANSCRIBER_SECRET` — long random strings:

```bash
openssl rand -hex 32
```

- `GEMINI_API_KEY` — required for AI/podcast generation features.
- `NEXT_PUBLIC_SERVER_URL` — default `http://localhost:3000` for local work.
- `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET`, `LINKEDIN_REDIRECT_URI` and
  `LINKEDIN_TOKEN_KEY` — optional. Set all four to connect a LinkedIn profile and
  post from the admin. Local redirect:
  `http://localhost:3000/api/linkedin/callback`.

`.env` stays on your machine. Do not commit it. You do **not** need GitHub Actions
secrets (`IONOS_*`, etc.) to develop locally — those are for production deploys only.

Consult `.env.example` for optional SMTP and Compose path overrides.

### Start

```bash
pnpm dev
```

The first start creates the database tables and fills empty content with the built-in site seed. Later starts leave content that already exists.

Open:

- Site: [http://localhost:3000](http://localhost:3000)
- Admin: [http://localhost:3000/admin](http://localhost:3000/admin)

On the first visit to the admin, create the first editor account.

After pulling schema changes against an existing database, run `pnpm ensure-schema`
or `pnpm migrate` (same additive SQL as `src/migrations`).

## Docker Compose locally (optional)

Full stack without installing Postgres/Whisper/Kokoro on the host:

```bash
cp .env.example .env
bash .github/scripts/prepare-data-dirs.sh
docker compose up -d --build
docker compose ps    # app db whisper kokoro
```

App: [http://localhost:3000](http://localhost:3000) (bound on `127.0.0.1`).  
Keep `DATABASE_URL` host as **`db`**. Data lands under `./data` and `./media` by default.

**Important:** production images do **not** create CMS tables on an empty database.
Containers can be “healthy” while `http://localhost:3000` looks blank / broken until
you load content. With a local archive (operators often keep one under
`automation/backups/` — gitignored):

```bash
docker compose stop app
# media must be empty for import (or use a fresh UV_MEDIA_DIR)
rm -rf media && mkdir -p media
bash scripts/import-db.sh automation/backups/unlocked-ventures-YYYYMMDD-HHMMSS.tar.gz
docker compose up -d
```

Or create content via Payload after schema exists (`pnpm migrate` / admin). Without a
dump, expect no real homepage until CMS data is present.

## Docker / deploy packaging

Deploy packaging stays in **Dockerfiles**, **`docker-compose*.yml`**, and
**`.github/workflows/`** / **`.github/scripts/`**. Tracked deploy pointer:
[`README.DOCKER.md`](README.DOCKER.md). Optional local operator/AI notes may exist
under gitignored `automation/` on some machines — they are **not** required to
trigger a production release.

Production release is an annotated tag `prod-yyyy.MM.n` from `main`. Pushing a
tag that matches `prod-*` starts GitHub Actions workflow **Deploy IONOS**
(`.github/workflows/deploy-ionos.yml`). Pushing `main` does not. When an AI
agent is asked to **deploy**, **deploy in prod**, **deploy it**, or **trigger
deploy**, follow the production deploy role in `AGENTS.md` § Production deploy:
compare `origin/main` with the latest `prod-*` tag, and push the next annotated
tag only if existing database rows and media stay. That tag push is the trigger.

## Scripts

| Command                             | What it does                                                 |
| ----------------------------------- | ------------------------------------------------------------ |
| `pnpm install`                      | Install dependencies                                         |
| `pnpm dev`                          | Run the schema precheck and start the development server     |
| `pnpm devsafe`                      | Clear the Next.js cache, then start the development server   |
| `pnpm build`                        | Build for production                                         |
| `pnpm start`                        | Serve the production build                                   |
| `pnpm lint`                         | Run ESLint                                                   |
| `pnpm exec tsc --noEmit`            | Check TypeScript                                             |
| `pnpm ensure-schema`                | Apply additive schema compatibility updates                  |
| `pnpm db:export` / `pnpm db:import` | Docker DB+media snapshot helpers (see `automation/`)         |
| `pnpm migrate`                      | Run Payload migrations                                       |
| `pnpm generate:types`               | Regenerate Payload types after schema changes                |
| `pnpm generate:importmap`           | Regenerate the admin component import map                    |
| `pnpm seed`                         | Seed CMS demo content (globals, podcasts, insights, etc.)    |
| `pnpm test:int`                     | Run Vitest integration/component tests                       |
| `pnpm test:e2e`                     | Run Playwright; starts or reuses the development server      |
| `pnpm test`                         | Run integration/component tests, then end-to-end tests       |
| `pnpm test:web-vitals`              | Generate web performance reports                             |
| `pnpm payload`                      | Run the Payload CLI                                          |
| Docker / Compose / deploy           | See `automation/` + stub `README.DOCKER.md`                  |

Database-backed checks require configured PostgreSQL. End-to-end tests need
Playwright browsers:

```bash
pnpm exec playwright install
pnpm test
```

## Per-video transcription tracking

Each AI episode video link stores a transcription status (Pending, Processing,
Completed, or Failed), its generated result, the URL used for that result, and any
error. Generate Transcript processes only resources without a completed result
for their current URL. It preserves previously generated combined transcript text,
retries failed resources, and saves each video's completion before continuing.
Changing a video URL resets that row to Pending and clears its old result on save.
Job fields are read only and ordinary editor saves cannot forge their values.

Run `pnpm ensure-schema` or `pnpm migrate` before serving this schema change.
Existing rows without recorded statuses start Pending; their combined transcript
is preserved, but their next generation records explicit per-video results. The
system no longer infers completion from editable transcript headings.

Database smoke checks use synthetic results and remove their temporary episode:

```bash
docker compose exec -T -e PAYLOAD_DB_PUSH=false app pnpm exec tsx scripts/verify-video-transcription.mts
```

## AI episode source summaries

AI episodes now follow **video transcripts → source summary → podcast script →
podcast audio**. After every current video has a completed, nonblank transcript,
save any source edits and select **Generate source summary**. This separate Gemini
operation summarizes the complete combined source text without truncating it.
Provider capacity or timeout failures retain earlier content and show an error.
The combined source summary is editable and separate from the episode's published
Summary. Script generation submits and saves the edited source summary, and uses
that text rather than falling back to raw transcripts.

Changing the video set or source transcript marks the summary outdated without
deleting previous summaries, scripts or audio. Generate a current source summary
before requesting another podcast script, including for existing AI episodes.
Incomplete drafts and manual episodes do not require a source summary.

**Schema rollout prerequisite:** apply `pnpm ensure-schema` or `pnpm migrate`
against the target database before serving this code. The registered
`20261023_120000_source_summary` migration and `scripts/ensure-source-summary.sql`
add the summary, source identities, job state and generation lease columns without
backfilling or replacing content. Docker's existing schema precheck includes the
new SQL. Production startup does not automatically run this rollout. These
database commands were prepared but not executed as part of this change.

Episode generation actions share an atomic database lease, preventing duplicate
or conflicting transcription, summary, script and audio requests across workers.
Normal completion and failure release it; after a crashed worker, it expires
after one hour by default (`GENERATION_LOCK_HOURS`, set to 12 on production Compose for
long Whisper jobs). Reload the editor and retry Generate source summary after expiry
to recover. Source changes are rechecked before accepting generated output.
Rolling application code back leaves these additive columns and saved text intact.

## Self-hosted podcast audio

AI episode audio is generated by the self-hosted Kokoro service in Docker. The admin loads available
Kokoro voices from the server, then generates host and guest turns in script order. The application
joins raw 24 kHz mono PCM with dialogue pauses and writes a preview WAV through the `podcast-audio`
Payload upload collection. Generation does not replace the public episode audio. Editors listen to
the preview, regenerate it if needed, and select **Save Generated Audio** to publish that audio to
the episode. **Save as Complete** requires saved audio for AI episodes and is disabled while an
unsaved generated preview exists; **Save as Draft** remains available. Transcription source video
links are never automatically assigned as public playback media. Existing AI episodes without saved
audio also hide legacy source-video playback until audio is saved. Until audio is saved, the public player continues streaming the previously saved audio and never
uses browser speech synthesis when a transcript is present.

Docker sets `KOKORO_BASE_URL=http://kokoro:8880` and keeps port 8880 private to the Compose network.
The service image is pinned in `docker-compose.yml`. Outside Compose, set `KOKORO_BASE_URL` to the
server-reachable Kokoro-FastAPI base URL. Optional `KOKORO_MODEL`, `KOKORO_SPEED`, and
`KOKORO_TIMEOUT_MS` values are documented in `.env.example`. No ElevenLabs key is required.

Episode Duration is derived from the generated PCM length, including inserted pauses. For manually
uploaded audio, the server reads duration metadata while the upload buffer is available. The existing
Duration string remains the value used on cards, listings, and episode details. Editors can override it; ordinary saves preserve the edited value, while
saving newly generated audio or attaching replacement audio recalculates it. Apply `pnpm ensure-schema` or `pnpm migrate` before serving this change against an
existing database. Migration `20261028_120000_podcast_audio_duration` adds hidden numeric duration
metadata, and `20261028_150000_podcast_audio_preview` adds the pending-preview relationship without
changing existing published audio relationships.

Audio remains on local disk for this rollout. A later Payload S3 storage-adapter change can move
`podcast-audio` objects to S3 while PostgreSQL retains metadata, resolved URLs, and episode
relationships. The Kokoro pipeline writes through Payload rather than directly to disk or S3.

After startup, open an AI episode, select distinct Host and Guest Kokoro voices, generate audio,
listen to the preview, then save or regenerate it. If voice loading or generation fails, check
`docker compose ps kokoro` and
`docker compose logs kokoro`; saved scripts and previous episode audio are retained.

## Homepage menu sources

Under **Home → Strategic Advisory** or **Home → Digital Engineering**, choose a
**Header menu source** and save. The read-only preview shows the selected parent's
groups and links. Names, destinations, external-link behavior and ordering come
from **Menus → Header menu**; edit them there. All parents are selectable, including
ones hidden from the header. “Published in header” controls only the header.

Section headings, descriptions and card presentation remain editable. Presentation
rows are created automatically from the selected parent's groups, in source order;
there is no manual group selection. Existing icons and descriptions stay associated
with stable group IDs across renames and reordering. On first selection, uniquely
matching existing group names are associated automatically. Unused presentation
is archived for reuse when switching menus. Photo and Image Alt are no longer
shown in the Digital Engineering editor. New groups render without icons until
configured. Previous offerings remain stored and render until a source is chosen;
a missing or empty selected source hides the public section and shows an admin
warning. Header edits appear on a fresh homepage load or normal data refetch.

Run `pnpm ensure-schema` or `pnpm migrate` before serving this schema on an existing
database. Migration `20261023_140000_home_menu_sources` adds source IDs and relaxes
optional presentation constraints without deleting content. Docker's schema
precheck includes the same SQL. The additive columns remain on rollback.

## Admin roles and permissions

Super Admins manage accounts under **Accounts → Portal users** and permissions
under **Accounts → Roles**. Create a role, select collection Create/Read/Update/Delete
permissions (or Read/Update for page globals), then assign it to a user. Write
permissions require Read. Contact messages remain read only. A user without a role
has no content permissions. Only Super Admins can manage users and roles; regular
users can update their own account credentials but cannot change their access.

For existing databases, run `pnpm ensure-schema` (inside the app container for
Docker) or `pnpm migrate` before serving the new code. The one-time bootstrap
promotes the designated existing account, `abir@yopmail.com`, to active Super Admin.
Other existing accounts receive no content permissions until assigned a role.
The bootstrap receipt prevents later restarts from restoring revoked privileges.
For a fresh database, only the designated email can register the first account;
run the schema command after tables exist to install database-level safeguards.
The last active Super Admin cannot be demoted, disabled, or deleted.

Server requests resolve current account and role data, so changed grants and
account disabling take effect on subsequent requests. Refresh the admin to update
its visible actions. Public content remains readable; the contact inbox and account
and role data are protected. Intentional system operations (content seeds, public
contact ingestion, and internal metadata lookups) keep their narrowly scoped
access bypasses. Podcast generation requires episode Read/Update and, when
creating audio, Podcast audio Create permission.

To run database-backed access checks with temporary fixtures (cleaned up afterward):

```bash
docker compose exec -T -e PAYLOAD_DB_PUSH=false app pnpm exec tsx scripts/verify-rbac.mts
```

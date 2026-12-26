# Lyóvson.com

The website of Rafa and Jess Lyóvson: posts, projects, portfolio case studies, and activities in a shared card grid.

## Stack

- Next.js 16, React 19, and TypeScript
- Payload CMS 4 with Lexical rich text
- Neon Postgres with pgvector for search and recommendations
- Tailwind CSS, Shadcn UI primitives, and native view transitions
- Vercel hosting and Blob storage; Resend for email
- Biome/Ultracite, Vitest, and Playwright for validation

## Local development

Use Node.js 26.15.1 and pnpm 12.30.1 through `mise`; [mise.toml](mise.toml) pins both, matching `engines` and `packageManager` in package.json. Run `mise trust` once in a new checkout or worktree.

```sh
mise exec -- pnpm install --frozen-lockfile
```

Create `.env.local` with the configuration needed for your environment:

| Variable                 | Purpose                             |
| ------------------------ | ----------------------------------- |
| `POSTGRES_URL`           | Postgres connection used by Payload |
| `PAYLOAD_SECRET`         | Payload authentication secret       |
| `NEXT_PUBLIC_SERVER_URL` | Site origin for links and metadata  |
| `BLOB_READ_WRITE_TOKEN`  | Vercel Blob media storage           |
| `OPENAI_API_KEY`         | Embedding generation                |
| `RESEND_API_KEY`         | Email delivery                      |
| `GIPHY_API_KEY`          | GIF search in the CMS               |
| `CRON_SECRET`            | Authenticated job execution         |

Point `POSTGRES_URL` at a Neon development branch, never at the production `main` branch. Then start development:

```sh
mise exec -- pnpm dev
```

Payload's development schema push is off unless `PAYLOAD_DB_PUSH=true`. Apply schema changes with migrations, and enable push only on a disposable database. Every Vercel build runs `payload migrate` first: production on the live database, each preview on its own Neon branch `preview/<git-branch>`, a copy of production. Disabling push does not prevent application writes. For public browsing checks against an existing database, the preview commands also enforce read-only database transactions and clear the OpenAI and Resend keys:

```sh
# Export the development POSTGRES_URL and PAYLOAD_SECRET before previewing.
mise exec -- pnpm preview:experience:build
mise exec -- pnpm preview:experience
```

The read-only preview keeps the configured Blob adapter for public images. Export the development database URL explicitly. A second database URL from a local file cannot override it.

The dev server, built app and read-only preview use `http://127.0.0.1:7300` by default. Use `pnpm dev:https` for HTTPS. Choose a separate worktree and an unused port from 7300–7399 for each concurrent session, for example `PORT=7301 pnpm dev`. Use the same `PORT` for build and start. Stop with Ctrl-C. For browser checks against another port, set `PLAYWRIGHT_BASE_URL` to the URL printed at startup.

## Database discovery

Confirm the project, development branch and endpoint in Neon before using any connection. Use an isolated branch for schema qualification and the read-only preview for public browsing checks.

## Source layout

- `src/app/(frontend)`: public pages and layouts
- `src/app/(payload)`: CMS admin and Payload API routes
- `src/app/api`: search, documentation, and embedding endpoints
- `src/components/grid`: navigation and content cards
- `src/blocks`: rich-text block configuration and rendering
- `src/collections`: `posts`, `activities`, `projects`, `topics`, `references`, `lyovsons`, and `media`
- `src/search`, `src/utilities`: hybrid search, embedding generation, content queries, and shared helpers
- `scripts`: one-off maintenance scripts, the dev-branch stress-content seed, and the portfolio screenshot capture
- `src/migrations`: versioned database migrations
- `e2e`: browser checks for public pages, navigation, and media

## Validation

```sh
# Export the approved development POSTGRES_URL and non-production PAYLOAD_SECRET first.
mise exec -- pnpm verify
mise exec -- pnpm preview:experience:build
# With the preview running:
mise exec -- pnpm test:browser
```

`pnpm verify` reports the revision and checks the diff, then runs `pnpm check` (lint, route types, TypeScript, dependency audit, knip and unit tests), `pnpm seo:check` and a full Next.js build. Only CI prepares a disposable pgvector database. Local verification uses the checked-in Payload files and an existing development schema. CI regenerates the files in its disposable checkout. The deployment still uses `pnpm build`. `pnpm generate:types` and `pnpm generate:importmap` update Payload's generated files after CMS configuration changes.

## Documentation

- [Lint configuration and framework guidance](docs/linting.md)
- [Test coverage and scope](docs/test-coverage.md)
- [Public experience coverage](docs/public-experience-coverage.md)
- [Archived plans and records](docs/archive/)
- [Embedding and search system](README-AI-SYSTEM.md)
- Visual review on a dev branch: `.claude/skills/visual-review/SKILL.md`

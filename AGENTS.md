# Lyovson.com instructions

[package.json](package.json) owns commands. [biome.jsonc](biome.jsonc) and [linting notes](docs/linting.md) own style rules and deliberate exceptions; do not duplicate the Ultracite rule catalog in agent files. Use Conventional Commits.

## Project contracts

- Payload collections and hooks own content publication, access, embeddings, and invalidation. Preserve public-read predicates, private-field filtering, paid-work authorization, unchanged-content skips, and recursion guards. Inspect current hooks/jobs before changing these paths.
- Lexical editors share `src/fields/default-lexical.ts` and `src/fields/lexical-configs.ts`. Update these owners rather than duplicating editor configs. Regenerate Payload types/import maps when their inputs change using `pnpm generate:types` and `pnpm generate:importmap`.
- Consult [README.md](README.md) for setup and database discovery. Never touch production machines or the production database. Run no migrations. Use no paid APIs. A `POSTGRES_URL` used for a build or preview must be a Neon development branch, never the production `main` branch.

## Design

- **Tokens:** [`src/app/(frontend)/globals.css`](src/app/(frontend)/globals.css) is the only source. The identity is burgundy and ivory with gold as illumination: the named palette (`--paper` and `--foam` ivory, `--ink` burgundy-black, `--burgundy`, `--blush`, `--gold`, `--taupe`, `--vermilion` for errors and the rest, in OKLCH) sits in `:root` and `.dark`; a palette name keeps its meaning in both themes, so a night plane is named by role (`--surface-*`), never as paper; the shadcn semantic tokens and the two accents (`--accent-ink` for coloured text and hairline tints, `--accent-callout` for emphasis) mix from it in Oklab; `@theme inline` exposes them to Tailwind with the grid breakpoints `g1`–`g5` (420–2100px), and a plain `@theme` block holds the type scale (`--text-*`, `--tracking-*`); `src/utilities/contrast.test.ts` enforces text contrast in both themes and holds the identity (burgundy at OKLCH hue 8–18 and the day's colour moments at least as saturated as the old aubergine accents, ivory planes at chroma ≤ 0.02, gold at hue 76–92, errors past burgundy). `src/utilities/palette.ts` mirrors the few colours code outside CSS needs (OG image, browser chrome, manifest). Style with token utilities, add a token there before using a new colour, and keep raw colours out of components. Light and dark both ship.
- **Plate:** the palette's colour as structure. `--plate` (burgundy by day, a lit merlot by night) grounds the masthead, the section legends and the archive title plates; `.surface-plate` (cards.css) paints it and remaps the text roles, gilt, marks, crest and (for what sits inside it) the focus ring to `--plate-ink`, `--plate-muted` and `--plate-gilt`. Reading planes stay ivory (wine by night). Put a new structural plate on `.surface-plate`, not a hand-picked colour.
- **Layout:** preserve the responsive grid-card design and reuse `src/components/grid/`. Desktop grid units are 400px; a tablet's two columns (from `g2`, 744px) share its width; mobile cards fit their container.
- **Type:** Newsreader for titles, display and essays; IBM Plex Sans for the interface; IBM Plex Mono for code and uppercase labels (eyebrows, legends, topic tags, dates). Self-hosted through `next/font/local` in `src/app/(frontend)/fonts.ts` and composed into `--font-sans`, `--font-serif`, `--font-display` and `--font-mono` in `globals.css`. Sizes come from the `@theme` type scale (`text-label`, `xs`–`2xl`, `prose`, `display`): `text-label` (12px) is for uppercase labels alone, `xs` (13px) for facts and one-line summaries, and a paragraph starts at `sm`. Uppercase labels use `tracking-label`; `type-system.test.ts` rejects anything else. `fonts.ts` joins Newsreader's roman and italic under a declared `"Newsreader"` family, so `--font-serif` names that family first. A person's voice is `voice-serif` (Newsreader italic, Jess) or `voice-mono` (Plex Mono, Rafa) from `getLyovsonVoiceClass`, on their profile card and bio only.
- **Corners and spacing:** a corner is a `--radius-*` step (card `xl`, block `lg`, well or row `md`, picture `sm`, control `xs`, key or chip `2xs`, rubric `tag`) or a full round; margins, padding and gaps move in Tailwind's half steps (0.125rem). `shape-system.test.ts` enforces both.
- **Components:** shadcn/ui, style `base-nova` on `@base-ui/react` ([components.json](components.json)), icons from lucide. Add primitives with the shadcn CLI. Do not re-introduce Radix packages (`radix-ui` / `@radix-ui/*`).
- **Interaction:** one gilt `:focus-visible` outline from the base layer (a link that fills a clipping panel takes `.fill-link`, which turns its offset inward); hover darkens a frame's line to ink (gilt by night) and draws a gilt underline under card titles (`ui-drawn-title`); press scales by `--press-scale`. Every custom `:hover` sits inside `@media (hover: hover)`, and motion uses only `--duration-fast|settle|page` and `--ease-settle|exit`. Buttons are `buttonVariants` (`raised`, `code`); links are `.content-link`. `interaction.test.ts` enforces this.
- **Mark:** the crest. `src/components/Logo/logo.tsx` uses `public/crest-mask.webp` as a mask filled with `--crest-ink` (burgundy-black by day, ivory by night, system ink in forced colours); the full marks are in `public/brand/`. A browser tab is too small for its interlace, so `icon.svg` and the favicons draw its shield and letter alone.
- **Assets:** site icons and the OG image live in `public/`; editorial media goes through Payload's Media collection to Vercel Blob, not the repo.
- **AI imagery:** none is in use. Adding any needs Rafa's approval; it must not depict a real person or imitate a real brand, and the commit records the tool and prompt. Label it visibly when it shows realistic people, places or events (EU AI Act Art. 50).
- **Proof:** visual changes go through the `visual-review` skill (desktop and phone, light and dark).

## Verification

Use a trusted checkout with `mise exec -- pnpm install --frozen-lockfile`. For a change targeting `master`, export an approved Neon development branch `POSTGRES_URL` with a prepared schema and a non-production `PAYLOAD_SECRET`. Run `pnpm verify`. CI alone prepares its disposable pgvector database before this command. Do not migrate locally.

`pnpm verify` reports the revision, checks the diff, runs `pnpm check`, `pnpm seo:check` and the full `pnpm build`. The database-free `pnpm check` covers lint (including formatting and warnings), route types, TypeScript, audit, knip and Vitest. Run `pnpm test` for one pass or `pnpm test src/utilities/postgres-url.test.ts` for a focused run.

`pnpm dev`, `pnpm dev:https`, `pnpm start` and the read-only preview bind to loopback. Use separate worktrees and ports for concurrent sessions, for example `PORT=7301 pnpm dev` (7300–7399, default 7300). Stop with Ctrl-C. Follow [test coverage](docs/test-coverage.md) for browser scope and safe preview commands; inspect affected views, themes, keyboard behavior, and narrow layouts.

Reviewed PRs target `master`, the production branch.

Do not clear build caches or delete lockfiles as routine setup; use those repairs only for a diagnosed problem.

## Cursor Cloud

[`.cursor/install.sh`](.cursor/install.sh) installs Node 26.15.1 and pnpm 12.30.1, then `pnpm install --frozen-lockfile`. It does not migrate, seed, or call providers. Secret names and the checks are in [`.cursor/README.md`](.cursor/README.md). Never touch production machines or the production database. Run no migrations. Use no paid APIs.

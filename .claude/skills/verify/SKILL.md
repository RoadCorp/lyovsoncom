---
name: verify
description: Verify lyovson.com changes statically, functionally, and visually at phone (375px) and desktop (1440px) widths before commit or merge.
---

# Verify

Done means observed evidence — report exact commands run and what you verified on the real rendered app.

## 1. Static & Security Gate

- Export a verified Neon development branch `POSTGRES_URL` and a non-production `PAYLOAD_SECRET`. Run `pnpm verify` for the revision, diff, static checks, unit tests, SEO checks and full build. Only CI prepares its disposable database.

## 2. Visual & Functional Check

- Never point local preview or dev commands at production `.env.local`. Export a Neon dev branch `POSTGRES_URL` first (see `.claude/skills/visual-review/SKILL.md`), then build and serve the read-only preview on port `7300`:
  - `mise exec -- pnpm preview:experience:build`
  - `mise exec -- pnpm preview:experience` (`http://127.0.0.1:7300`)
- Check key routes (`/`, `/posts`, `/activities`, `/references`, `/projects`, `/about`, `/contact`, `/search`, plus edited detail routes) at **phone (`375px`)** and **desktop (`1440px`)** widths in both **light and dark** themes:
  - Zero horizontal overflow (`scrollWidth <= innerWidth`)
  - Zero console errors and zero failed network requests (`4xx`/`5xx`)
  - Crest mark, Newsreader/IBM Plex typography, OKLCH palette tokens, gilt focus rings, and interactive states render cleanly
  - Metadata, icons (`/manifest.webmanifest`, `/icon.svg`, `/apple-touch-icon.png`), `/robots.txt`, `/sitemap.xml`, `/llms.txt`, and `/404` respond properly
- For broader crawl diffs and before/after screenshots against production, follow `.claude/skills/visual-review/SKILL.md` and run `PLAYWRIGHT_BASE_URL=http://127.0.0.1:7300 pnpm test:browser`.

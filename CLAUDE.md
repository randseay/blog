# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with
code in this repository.

## Commands

```bash
bun dev         # Dev server with Turbopack
bun run build   # Lint check + production build
bun run check   # oxfmt format check + oxlint
bun run format  # oxfmt auto-format + oxlint auto-fix
bun run lint    # oxlint only
bun test        # Unit tests (wizard engine)
bun run sprites # Pack sprites/<character>/*.png into a sheet + manifest
```

## Architecture

This is a personal blog built with **Next.js 16 (App Router)**, **React 19**,
**TypeScript 7**, **Tailwind CSS 4**, and **MDX**. Tailwind is configured
CSS-first in `src/app/globals.css` (no `tailwind.config.js`).

### Content System

Blog posts live in `src/app/(posts)/<slug>/content.mdx`. Each MDX file exports
metadata as named constants (not YAML frontmatter):

```js
export const title = 'Post Title';
export const published = '2025-06-01'; // null = draft (hidden from listings)
export const author = 'Rand Seay';
export const slug = 'post-slug';
export const tags = ['tag1', 'tag2'];
export const summary = 'Post summary';
```

Posts are registered in `src/app/(posts)/posts.ts`, which imports all MDX
content, filters out drafts (`published !== null`), sorts by date descending,
and extracts unique tags.

### Path Aliases

- `@articles/*` → `src/app/articles/*`
- `@components/*` → `src/app/components/*`
- `@hooks/*` → `src/app/hooks/*`

### Key Directories

- `src/app/(posts)/` — Blog post content (MDX) in route group
- `src/app/components/` — Reusable React components
- `src/app/articles/` — Articles listing page with tag filtering
- `src/app/about/` — About page (also MDX)
- `src/app/rss/` — RSS 2.0 feed generation route
- `src/wizard/` - Pixel art wizard engine (framework-free TypeScript), mounted
  by `src/app/components/Wizard`
- `sprites/` - Source animation frames exported from Procreate

### Patterns

- Server components by default; `'use client'` only where interactivity is
  needed (Tag filtering, ThemeSwitch)
- Tailwind utility classes for all styling; dark mode via class strategy with
  `next-themes`
- oxfmt for formatting (single quotes, 80-char width, prose wrap always) with
  built-in Tailwind class sorting; config in `.oxfmtrc.json`. MDX preserves line
  breaks instead: never start a line of MDX prose with a JSX tag, or the
  formatter (and MDX) splits the paragraph there
- oxlint for linting with `react`, `typescript`, `nextjs`, `jsx-a11y`, `import`
  plugins
- Some posts include interactive Sandpack code editors (`Editor` component)
- Node.js 26 (`.nvmrc`) runs Next; Bun (pinned via `packageManager`) is the
  package manager and script runner

### Wizard Hooks

Pages talk to the wizard (`src/wizard/`) through data attributes, with no wizard
code needed:

- `data-wizard-obstacle` - he can't walk over it (every `img` and `video`
  already is)
- `data-wizard-ignore` - hides a link or button from him
- `data-wizard-spawn` - how high he arrives on a fresh visit (level with the
  header logo, in the middle of the screen)
- `data-wizard-effect` - an effect he can play on it with the interact key
  (`spin`, `wave`, `bounce`, `wiggle`, `rotate`, `throw`, `flip`; images spin by
  default). Effects live in `src/wizard/world/effects.ts`; wrap text and emoji
  in `Spinnable`, `Wavable`, or `Bounceable`
- `data-wizard-label` - the name his prompt uses, for things without good text
- `data-wizard-target` - set by the wizard on whatever he's next to; styled in
  `globals.css`

In the browser console, `wizard.tune()` opens the movement tuning panel and
`wizard.enter()` replays his entrance.

## CI

GitHub Actions runs `bun run check` (oxfmt + oxlint) and `bun test` on push and
PRs. Deployment is handled via Vercel.

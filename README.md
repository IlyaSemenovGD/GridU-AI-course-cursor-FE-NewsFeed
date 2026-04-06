# NewsFeed FE

A single-page social-style **feed** UI: post cards with author info, text, optional images, like / comment / share actions, nested **comment threads**, a **post composer**, and an **infinite-scroll** placeholder that loads additional mock posts.

Data is **client-side only** (seed posts in `src/data/mockFeed.ts`); there is no backend in this repository.

## Functionality

- **Feed shell**: page title and a live “N posts in view” subtitle.
- **Post composer**: textarea, optional image URL, submit disabled when empty; new posts appear at the top of the feed.
- **Post cards**: avatar, name, handle, timestamp, body, responsive image grid when images exist.
- **Interactions**: like toggle with count (local state per card), comment thread show/hide, share control (presentational).
- **Comments**: flat and nested replies in a thread under each post.
- **Infinite scroll**: bottom sentinel uses `IntersectionObserver`; loading more appends simulated posts until the demo limit, then a “caught up” message.

## Architecture and technology choices

| Area | Decision |
|------|----------|
| **Runtime** | [React 19](https://react.dev/) with [TypeScript](https://www.typescriptlang.org/) for typed props and feed models (`src/types/feed.ts`). |
| **Build / dev** | [Vite](https://vite.dev/) for fast dev server and production bundling (`vite.config.ts`). |
| **Styling** | [Tailwind CSS v4](https://tailwindcss.com/) via `@tailwindcss/vite` and `@import "tailwindcss"` in `src/index.css`—utility-first, no separate CSS-in-JS layer. |
| **Structure** | Feature-oriented UI under `src/components/social/` (`SocialFeed`, `PostCard`, `PostComposer`, `CommentThread`, `InfiniteScrollSentinel`); shared types and mock data are separated for clarity. |
| **State** | Local React state in container and leaf components (no global store); likes and new posts are in-memory only. |
| **End-to-end tests** | [Playwright](https://playwright.dev/) drives a real Chromium instance against the Vite dev server (`playwright.config.ts`, `e2e/`). |

## Prerequisites

- [Node.js](https://nodejs.org/) (LTS recommended; the project uses npm).

## After cloning from the remote

```bash
git clone <repository-url>
cd NewsFeedFE
```

Install dependencies:

```bash
npm install
```

### Run the app (development)

```bash
npm run dev
```

Open the URL Vite prints (by default `http://localhost:5173`).

### Production build and preview

```bash
npm run build
npm run preview
```

### Lint

```bash
npm run lint
```

## Tests (Playwright)

Browsers are **not** committed to the repo. After a fresh clone, install the Chromium build Playwright expects (once per machine or after upgrading `@playwright/test`):

```bash
npm run test:e2e:install
```

Run the full e2e suite (starts the dev server automatically as configured in `playwright.config.ts`):

```bash
npm run test:e2e
```

Optional interactive UI mode:

```bash
npm run test:e2e:ui
```

On CI, set `CI=1` so Playwright does not reuse an existing dev server and applies retries as in `playwright.config.ts`.

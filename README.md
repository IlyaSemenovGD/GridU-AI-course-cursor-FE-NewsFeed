# NewsFeed FE

A single-page **feed** UI backed by the Flask blog API in `blog-api/`: sign-in / register, paginated posts, search, categories on publish, comments from the API, and delete for your own posts. Likes are hidden when using API data (the backend has no likes endpoint).

## Backend API

Run the API from `blog-api/` (see that folder’s `requirements.txt`). Defaults to `http://127.0.0.1:5000` with CORS enabled for browser clients.

Copy `.env.example` to `.env` and set **`VITE_API_URL`** to the API base URL (no trailing slash), for example:

```bash
cp .env.example .env
# VITE_API_URL=http://127.0.0.1:5000
```

In one terminal:

```bash
cd blog-api
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python wsgi.py
```

In another:

```bash
npm install
npm run dev
```

Open the Vite URL (e.g. `http://localhost:5173`), register or log in, then use the feed.

## Functionality

- **Auth**: JWT stored in `localStorage`; register creates an account and logs you in.
- **Feed**: loads published posts from `GET /api/posts` with infinite scroll (`page` / `per_page`).
- **Composer**: title + body + optional categories; `POST /api/posts` (slug derived from title).
- **Search**: `GET /api/search?q=…`
- **Comments**: loaded when you expand the thread; `POST` to add a comment.
- **Delete**: author-only; `DELETE /api/posts/<id>`.

## Architecture and technology choices

| Area | Decision |
|------|----------|
| **Runtime** | [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/). |
| **API** | `fetch` wrapper in `src/api/`; `VITE_API_URL` from Vite env. |
| **Auth** | `AuthProvider` + `useAuth()` (`src/context/`, `src/hooks/useAuth.ts`). |
| **Build** | [Vite](https://vite.dev/) + [Tailwind CSS v4](https://tailwindcss.com/). |
| **UI** | `src/components/social/` (feed, cards, composer, comments). |
| **E2E** | [Playwright](https://playwright.dev/) (`e2e/`). |

## Prerequisites

- [Node.js](https://nodejs.org/) (LTS recommended; the project uses npm).
- Python 3.11+ for `blog-api/` (optional if you only build the static frontend).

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

```bash
npm run test:e2e:install
npm run test:e2e
```

On CI, set `CI=1` so Playwright does not reuse an existing dev server and applies retries as in `playwright.config.ts`.

# 🚀 API Pilot — Modern API Testing & Collaboration Platform

<div align="center">
  <img src="./public/ApiPilot.gif" alt="API Pilot Logo" width="120" />

  <h3>A modern, AI-assisted Postman alternative for testing REST & WebSocket APIs</h3>

  [![Next.js](https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
  [![React](https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react)](https://react.dev/)
  [![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
  [![Prisma](https://img.shields.io/badge/Prisma-7-2D3748?style=for-the-badge&logo=prisma)](https://www.prisma.io/)
  [![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-316192?style=for-the-badge&logo=postgresql)](https://www.postgresql.org/)
  [![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-4-38B2AC?style=for-the-badge&logo=tailwind-css)](https://tailwindcss.com/)

  [Features](#features) • [Quick Start](#quick-start) • [AI Capabilities](#ai-capabilities) • [Project Structure](#project-structure) • [Configuration](#configuration) • [Scripts](#available-scripts)
</div>

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [AI Capabilities](#ai-capabilities)
- [Tech Stack](#tech-stack)
- [Quick Start](#quick-start)
- [Configuration](#configuration)
- [Project Structure](#project-structure)
- [Architecture](#architecture)
- [Keyboard Shortcuts](#keyboard-shortcuts)
- [Available Scripts](#available-scripts)
- [Deployment](#deployment)
- [Contributing](#contributing)
- [License](#license)

---

## Overview

**API Pilot** is a full-stack API development, testing, and team collaboration workspace built with Next.js 16 (App Router + React Compiler), React 19, Prisma 7, PostgreSQL, and Better Auth. It brings together a multi-tab REST playground, a live WebSocket client, environments with variable interpolation, collection runner, automated assertions, code/schema generation, and an integrated AI Copilot in a single dark-mode developer workspace.

---

## Features

### REST API Playground
- **HTTP Methods**: Full support for `GET`, `POST`, `PUT`, `PATCH`, and `DELETE` requests executed server-side via Axios (30s timeout, comprehensive network/DNS/timeout error handling).
- **Multi-Tab Workspace**: Open multiple requests side by side with `localStorage` persistence, unsaved change indicators, double-click tab renaming, and middle-click tab closing.
- **Params & Headers Editors**: Key-value tables with per-row enable/disable toggles and quick header presets (`Content-Type`, `Accept`, `Cache-Control`).
- **Authentication Editor**: Built-in support for **No Auth**, **Bearer Token**, **Basic Auth**, and **API Key** (Header or Query Param), all supporting `{{VARIABLE}}` interpolation.
- **Monaco Request Body Editor**: Edit `application/json` or `text/plain` payloads with live JSON validation, formatting/beautify, copy, clear, and AI JSON generation.
- **cURL Import**: Import cURL commands via the Import modal or by pasting a cURL snippet directly into the URL bar.

### Response Inspector, Types & Assertions
- **Rich Response Metrics**: HTTP status badge, response duration in milliseconds, latency delta compared to the previous run, and payload size.
- **Multiple Views**:
  - **Pretty & Raw**: Syntax-highlighted read-only Monaco viewer with line/header search filtering, copy, and file download (`.json`, `.ts`, `.txt`).
  - **Headers**: Searchable response header table with one-click copy.
  - **Types**: Automatically generate **TypeScript interfaces** and **Zod schemas** from any JSON response.
  - **Checks**: Built-in health checks (network status, `2xx`, latency `< 2000ms`, `Content-Type`, valid JSON) combined with custom assertions.
  - **AI Insights**: One-click response diagnostics, security header review, performance observations, and suggested fixes.
- **Custom Assertion Builder**: Validate status codes, latency, headers, JSON paths (dot & bracket notation like `data.items[0].id`), and response bodies using 8 operators (`equals`, `not_equals`, `contains`, `exists`, `not_empty`, `is_array`, `less_than`, `greater_than`).

### Collections, Runner & Import/Export
- **Collection Management**: Create, rename, filter, export, and delete collections; add, rename, duplicate, and delete saved requests.
- **Collection Runner**: Execute all requests in a collection sequentially with active environment variables, live progress bar, pass/fail & average latency summary, stop/abort control, expandable response previews, and downloadable JSON run reports.
- **Import & Export**: Import **Postman v2.1** or **API Pilot** JSON collections (via file upload or paste) and export any collection to JSON.

### Environments & Variable Interpolation
- **Workspace Environments**: Create, edit, switch, and delete PostgreSQL-backed environments (e.g., Local, Staging, Production) from the sidebar panel or header switcher.
- **`{{VARIABLE}}` Interpolation**: Automatically substitutes environment variables across URLs, query parameters, headers, bodies, auth credentials, generated code snippets, and collection runs.

### Live WebSocket Client (`/realtime`)
- **Bi-Directional Testing**: Connect to any `ws://` or `wss://` endpoint with quick presets (Postman Echo, Echo WebSocket, Localhost `:8080`).
- **Auto-Reconnect**: Exponential backoff reconnection with attempt tracking and one-click cancel/disconnect.
- **Monaco Message Composer**: Compose JSON or plain text frames with formatting, copy, clear, and `Ctrl/Cmd + Enter` send shortcut.
- **Live Message Stream**: Filter traffic (`all`, `sent`, `received`), inspect pretty-printed payloads, view timestamps, copy frames, and clear logs.

### Code Snippet Generation
- Generate copy-ready client code for the active request (with resolved environment variables and auth) in:
  - **cURL**
  - **JavaScript Fetch**
  - **Axios**
  - **Python (`requests`)**
  - **Go (`net/http`)**

### Request History & Command Palette
- **Unified Request History**: Combines session history (`localStorage`) with persisted database `RequestRun` records, accessible from both the header modal (search + HTTP method filter) and the sidebar with one-click replay.
- **Global Command Palette (`Ctrl/Cmd + K`)**: Fuzzy-search saved requests across collections and jump directly to actions (new request, import cURL, REST client, WebSocket client, team invites).

### Workspaces, Auth & Team Collaboration
- **OAuth 2.0 Authentication**: Sign in with Google or GitHub powered by Better Auth and Prisma.
- **Multi-Workspace Support**: Automatically provisions a `Personal Workspace` on first login and supports creating and switching between multiple workspaces.
- **Team Invitations**: Generate single-use 7-day shareable invite links (`/invite/[token]`) with automatic sign-in redirect, role badges (`ADMIN`, `EDITOR`, `VIEWER`), and a dedicated team management page (`/workspace/[id]/invites`).

---

## AI Capabilities

API Pilot integrates OpenRouter (`src/lib/ai-agents.ts`) with automatic multi-model fallback and local heuristic fallbacks so AI tools remain resilient even if a model rate-limits:

| Capability | Endpoint | Description |
|------------|----------|-------------|
| **AI Copilot Request Builder** | `POST /api/ai/build-request` | Turn a natural language prompt into a complete HTTP request (method, URL, headers, params, body, auth) and apply it to the active or a new tab. |
| **AI JSON Body Generator** | `POST /api/ai/generate-json` | Generate realistic JSON request payloads directly inside the Body editor. |
| **AI Response Analyzer** | `POST /api/ai/analyze-response` | Diagnose responses with health status, root cause analysis, security header checks, performance notes, and suggested fixes. |
| **AI Test Generator** | `POST /api/ai/generate-tests` | Generate executable API assertions from the request metadata and sample response. |
| **AI Request Name Suggester** | `POST /api/ai/suggest-name` | Suggest clean RESTful names when renaming a request tab. |

All AI API endpoints verify the authenticated user session before executing.

---

## Tech Stack

### Frontend
- **Framework**: [Next.js 16](https://nextjs.org/) (App Router, Turbopack, React Compiler)
- **Library**: [React 19](https://react.dev/) & [TypeScript 5](https://www.typescriptlang.org/)
- **Styling**: [Tailwind CSS 4](https://tailwindcss.com/) & `tw-animate-css`
- **UI Primitives**: [shadcn/ui](https://ui.shadcn.com/) (`base-nova`) powered by [`@base-ui/react`](https://base-ui.com/), `cmdk`, `sonner`, and [Lucide React](https://lucide.dev/)
- **Code Editor**: [Monaco Editor (`@monaco-editor/react`)](https://microsoft.github.io/monaco-editor/)
- **State & Data Fetching**: [Zustand 5](https://zustand-demo.pmnd.rs/) & [TanStack React Query 5](https://tanstack.com/query)

### Backend & Database
- **Server Layer**: Next.js Server Actions & Route Handlers
- **HTTP Client**: [Axios](https://axios-http.com/)
- **Authentication**: [Better Auth](https://www.better-auth.com/) (Google & GitHub OAuth)
- **ORM & Validation**: [Prisma 7](https://www.prisma.io/) (`@prisma/adapter-pg` + `pg`), [Zod 4](https://zod.dev/), and [`@t3-oss/env-nextjs`](https://env.t3.gg/)
- **Database**: [PostgreSQL](https://www.postgresql.org/) (Docker Compose included)

---

## Quick Start

### Prerequisites
- **Node.js** `>= 20.x` (and `npm >= 10.x`)
- **Docker** & **Docker Compose** (or an existing PostgreSQL instance)
- **Git**

### Installation

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd api-pilot
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   Fill in your OAuth credentials, auth secret, and OpenRouter API key in `.env`. (Note: `docker-compose.yml` exposes PostgreSQL on port **5433** by default.)

4. **Start PostgreSQL**
   ```bash
   docker-compose up -d
   ```

5. **Generate Prisma Client & apply migrations**
   ```bash
   npm run db:generate
   npm run db:migrate
   ```

6. **Start the development server**
   ```bash
   npm run dev
   ```
   > Note: `npm run dev` automatically runs `docker-compose up -d && next dev`. If you use an external PostgreSQL database instead of Docker, run `npx next dev`.

7. **Open the app**
   Navigate to [http://localhost:3000](http://localhost:3000) and sign in with Google or GitHub.

---

## Configuration

### Environment Variables

All environment variables are validated at runtime via `src/lib/env.ts`:

| Variable | Description | Required | Default / Example |
|----------|-------------|----------|-------------------|
| `DATABASE_URL` | PostgreSQL connection string | Yes | `postgresql://postgres:postgres@localhost:5433/api_pilot` |
| `BETTER_AUTH_SECRET` | Secret key for signing Better Auth sessions | Yes | Random 32+ char string |
| `BETTER_AUTH_URL` | Base URL used by Better Auth | Yes | `http://localhost:3000` |
| `NEXT_PUBLIC_APP_URL` | Public URL used for shareable invite links & headers | Yes | `http://localhost:3000` |
| `GOOGLE_CLIENT_ID` | Google OAuth Client ID | Yes | — |
| `GOOGLE_CLIENT_SECRET` | Google OAuth Client Secret | Yes | — |
| `GITHUB_CLIENT_ID` | GitHub OAuth Client ID | Yes | — |
| `GITHUB_CLIENT_SECRET` | GitHub OAuth Client Secret | Yes | — |
| `OPENROUTER_API_KEY` | OpenRouter API key for AI Copilot & generators | Yes | — |
| `OPENROUTER_DEFAULT_MODEL` | Primary OpenRouter model ID | No | `google/gemini-2.0-flash-exp:free` |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Optional Google AI key | No | — |

### OAuth Callback URLs

- **Google OAuth** ([Google Cloud Console](https://console.cloud.google.com/)):
  - Authorized redirect URI: `http://localhost:3000/api/auth/callback/google`
- **GitHub OAuth** ([GitHub Developer Settings](https://github.com/settings/developers)):
  - Homepage URL: `http://localhost:3000`
  - Authorization callback URL: `http://localhost:3000/api/auth/callback/github`

---

## Project Structure

```text
api-pilot/
├── prisma/
│   ├── schema.prisma                      # Database models (Auth, Workspace, Collection, Request, RequestRun, Environment, WebSocket)
│   ├── migrations/                        # Prisma SQL migrations
│   └── generated/                         # Generated Prisma 7 client
├── public/
│   └── ApiPilot.gif                       # Brand logo
├── scripts/
│   └── clear-database.ts                  # Utility script to wipe user data while preserving schema
├── src/
│   ├── app/
│   │   ├── (auth)/                        # Sign-in page & auth layout
│   │   ├── (workspace)/                   # Main authenticated app shell
│   │   │   ├── page.tsx                   # REST API playground + resizable sidebar
│   │   │   ├── realtime/page.tsx          # WebSocket realtime client
│   │   │   ├── workspace/[id]/invites/    # Workspace members & invite links page
│   │   │   ├── workspace-context.tsx      # Active workspace React context
│   │   │   └── workspace-initializer.tsx  # Client workspace store hydration
│   │   ├── invite/[token]/page.tsx        # Shareable workspace invite acceptance flow
│   │   ├── api/
│   │   │   ├── auth/[...all]/route.ts     # Better Auth catch-all handler
│   │   │   └── ai/                        # AI endpoints (build-request, generate-json, analyze-response, generate-tests, suggest-name)
│   │   ├── globals.css                    # Tailwind CSS v4 theme & dark palette
│   │   └── layout.tsx                     # Root layout, fonts, Query/Theme/Hotkey providers
│   ├── components/
│   │   ├── ui/                            # Reusable shadcn / Base UI primitives
│   │   ├── hot-key-provider.tsx
│   │   ├── query-provider.tsx
│   │   └── theme-provider.tsx
│   ├── lib/
│   │   ├── ai-agents.ts                   # OpenRouter JSON client, Zod schemas & heuristic fallbacks
│   │   ├── auth.ts                        # Better Auth server configuration
│   │   ├── auth-client.ts                 # Better Auth client helpers
│   │   ├── db.ts                          # PrismaClient singleton with PrismaPg adapter
│   │   ├── env.ts                         # Runtime env validation (@t3-oss/env-nextjs)
│   │   └── utils.ts                       # Classname merge helper
│   └── modules/
│       ├── ai/                            # AI Copilot panel, hooks, services & types
│       ├── authentication/                # Current user server action & UserButton menu
│       ├── collections/                   # Collection CRUD, runner modal, Postman/JSON import modal
│       ├── environments/                  # Environment CRUD, panel UI & interpolation store
│       ├── invites/                       # Workspace invite generation, acceptance & members hooks
│       ├── layout/                        # Header, command search bar, workspace switcher, shortcuts modal
│       ├── realtime/                      # WebSocket Zustand store, connection bar, Monaco composer & stream logs
│       ├── request/                       # Request tabs, URL/method bar, params/headers/auth/body/tests editors, response viewer, code/schema/cURL utils
│       └── workspace/                     # Workspace actions, hooks, left rail & tabbed right sidebar
├── .env.example                           # Environment variable template
├── components.json                        # shadcn/ui configuration
├── docker-compose.yml                     # Local PostgreSQL service (port 5433)
├── eslint.config.mjs                      # ESLint 9 flat config (Next.js core-web-vitals + TypeScript)
├── next.config.ts                         # Next.js 16 configuration (React Compiler enabled)
├── prisma.config.ts                       # Prisma 7 CLI configuration
└── tsconfig.json                          # TypeScript configuration
```

---

## Architecture

```text
┌──────────────────────────────────────────────────────────────────────┐
│                           Client (Browser)                           │
│  ┌──────────────┐  ┌──────────────────┐  ┌────────────────────────┐  │
│  │   React 19   │  │  Zustand Stores  │  │  TanStack React Query  │  │
│  │  UI & Monaco │  │ (Tabs/Env/WS/App)│  │   (Server Cache/Sync)  │  │
│  └──────┬───────┘  └────────┬─────────┘  └───────────┬────────────┘  │
└─────────┼───────────────────┼────────────────────────┼───────────────┘
          │                   │                        │
          │          Direct WebSocket (ws/wss)         │
          │                   │                        │
          ▼                   ▼                        ▼
┌─────────────────────────────────────────┐   ┌────────────────────────┐
│         Next.js 16 App Router           │   │   External WebSocket   │
│  ┌──────────────┐  ┌─────────────────┐  │   │        Servers         │
│  │Server Actions│  │  Route Handlers │  │   └────────────────────────┘
│  │(CRUD + Axios)│  │ (Auth + AI APIs)│  │
│  └──────┬───────┘  └────────┬────────┘  │
└─────────┼───────────────────┼───────────┘
          │                   │
          ▼                   ├────────────────► OpenRouter AI API
┌──────────────────┐          │
│  Prisma 7 Client │          └────────────────► Target REST APIs (Axios)
│  (@prisma/pg)    │
└─────────┬────────┘
          ▼
┌──────────────────┐
│    PostgreSQL    │
└──────────────────┘
```

---

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl/Cmd + K` | Open global command palette & search endpoints |
| `Ctrl/Cmd + S` | Save current request to collection |
| `Ctrl/Cmd + G` (or `Cmd + Shift + N`) | Create a new request tab |
| `Enter` (in URL bar) | Send active HTTP request |
| `Ctrl/Cmd + Enter` | Send WebSocket message / submit AI Copilot prompt |
| `Shift + ?` (or `Ctrl/Cmd + ?`) | Toggle keyboard shortcuts modal |

---

## Available Scripts

```bash
# Development & Production
npm run dev          # Start PostgreSQL via Docker Compose + Next.js dev server
npm run build        # Create optimized production build
npm run start        # Start production server
npm run lint         # Run ESLint across the codebase

# Database (Prisma 7)
npm run db:generate  # Generate Prisma Client into prisma/generated
npm run db:migrate   # Run Prisma migrations in development
npm run db:push      # Push schema directly to the database
npm run db:studio    # Open Prisma Studio GUI
npm run db:clear     # Clear all user data while preserving schema

# Docker (PostgreSQL on port 5433)
docker-compose up -d
docker-compose down
docker-compose logs -f
```

---

## Deployment

1. Provision a PostgreSQL database and configure all required environment variables from `.env.example` (updating `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL`, and OAuth callback URLs to your production domain).
2. Generate the Prisma client and deploy migrations:
   ```bash
   npx prisma generate
   npx prisma migrate deploy
   ```
3. Build and start the Next.js server:
   ```bash
   npm ci
   npm run build
   npm run start
   ```

---

## Contributing

1. Fork the repository and create a feature branch:
   ```bash
   git checkout -b feat/your-feature
   ```
2. Make your changes and ensure checks pass:
   ```bash
   npx tsc --noEmit
   npm run lint
   npm run build
   ```
3. Commit your changes and open a Pull Request.

---

## License

This project is licensed under the **MIT License**.

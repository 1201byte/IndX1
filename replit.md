# IndX - AI-Powered Search Engine PWA

## Overview
IndX is a Progressive Web App (PWA) that searches web references and uses AI to deliver accurate answers with cited sources. It features a modern, clean UI with streaming AI responses.

## Architecture
- **Frontend**: React + TypeScript, Vite, TailwindCSS, shadcn/ui, Framer Motion, wouter routing
- **Backend**: Express.js, OpenAI (via Replit AI Integrations), PostgreSQL (Drizzle ORM)
- **PWA**: Service worker, manifest.json, installable

## Key Features
- AI-powered search with streaming responses
- Web source citations alongside AI answers
- AI image generation (gpt-image-1 via Replit AI Integrations)
- Search history with CRUD operations
- Bottom tab navigation (Home, Search, Image, History)
- PWA installable on mobile/desktop
- Dark/light theme support via CSS variables

## Project Structure
```
client/src/
  pages/home.tsx         - Landing page with search bar, trending topics, recent searches
  pages/search-results.tsx - Search results with streaming AI answer + sources sidebar
  pages/image-gen.tsx    - AI image generation page
  pages/history.tsx      - Search history management
  App.tsx               - Router setup + BottomNav component
  main.tsx              - Service worker registration
client/public/
  manifest.json         - PWA manifest
  sw.js                - Service worker for offline caching
  icon-192.png, icon-512.png - PWA icons
server/
  routes.ts            - API routes (search, history CRUD)
  replit_integrations/image/ - Image generation API (gpt-image-1)
  storage.ts           - Database storage interface
  db.ts                - Drizzle ORM + PostgreSQL pool
shared/
  schema.ts            - Drizzle schema (searches, users tables)
```

## API Endpoints
- `POST /api/search` - SSE streaming search with AI answer
- `POST /api/generate-image` - Generate image (body: {prompt, size})
- `GET /api/searches` - All search history
- `GET /api/searches/recent` - Recent 5 searches
- `DELETE /api/searches/:id` - Delete single search
- `DELETE /api/searches` - Clear all history

## Recent Changes
- Feb 23, 2026: Added image generation tab with gpt-image-1
- Feb 23, 2026: Added bottom tab navigation (Home, Search, Image, History)
- Initial build: Feb 21, 2026
- Schema: searches table with query, answer, sources (jsonb), createdAt
- Frontend: Four pages (home, search results, image gen, history)
- Backend: OpenAI-powered search + answer generation with SSE streaming
- PWA: manifest.json, service worker, icons

## User Preferences
- None specified yet

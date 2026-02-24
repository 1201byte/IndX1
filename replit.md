# IndX - AI-Powered Search Engine PWA

## Overview
IndX is a Progressive Web App (PWA) that searches web references and uses AI to deliver accurate answers with cited sources. It features a modern, clean UI with streaming AI responses, multiple generation modes, and an Ultra mode that combines all modes in parallel.

## Architecture
- **Frontend**: React + TypeScript, Vite, TailwindCSS, shadcn/ui, Framer Motion, wouter routing
- **Backend**: Express.js, OpenAI (via Replit AI Integrations), PostgreSQL (Drizzle ORM)
- **PWA**: Service worker, manifest.json, installable

## Key Features
- AI-powered search with streaming responses
- Web source citations alongside AI answers
- AI image generation (gpt-image-1 via Replit AI Integrations)
- InCode: Code generation for 10+ languages with live preview
- Creative Mode: Stories, poems, blog posts, etc. with customizable format/tone
- Ultra Mode: Runs all 4 modes (search, image, code, creative) in parallel
- Mode dropdown in home search bar for quick access to any mode
- Search/generation history with CRUD operations (4 tabs: Searches, Images, Code, Creative)
- Bottom tab navigation (Home, Ultra, Search, Image, Code, Creative, History)
- PWA installable on mobile/desktop
- Dark/light theme support via CSS variables

## Project Structure
```
client/src/
  pages/home.tsx           - Landing page with mode dropdown, search bar, trending topics
  pages/ultra.tsx          - Ultra mode: all 4 modes in parallel
  pages/search-results.tsx - Search results with streaming AI answer + sources
  pages/image-gen.tsx      - ImageX: AI image generation
  pages/code-gen.tsx       - InCode: Code generation with live preview
  pages/creative-gen.tsx   - Creative Mode: Stories, poems, etc.
  pages/history.tsx        - History management (4 tabs)
  App.tsx                  - Router setup + BottomNav component
  main.tsx                 - Service worker registration
client/public/
  manifest.json            - PWA manifest
  sw.js                    - Service worker for offline caching
  icon-192.png, icon-512.png - PWA icons
server/
  routes.ts                - API routes (search, ultra, code, creative, history CRUD)
  replit_integrations/image/ - Image generation API (gpt-image-1)
  storage.ts               - Database storage interface
  db.ts                    - Drizzle ORM + PostgreSQL pool
shared/
  schema.ts                - Drizzle schema (searches, image/code/creative_generations tables)
```

## API Endpoints
- `POST /api/search` - SSE streaming search with AI answer
- `POST /api/ultra` - SSE streaming ultra mode (all 4 modes in parallel)
- `POST /api/generate-image` - Generate image (body: {prompt, size})
- `POST /api/generate-code` - SSE streaming code generation
- `POST /api/generate-creative` - SSE streaming creative content generation
- `GET /api/searches` - All search history
- `GET /api/searches/recent` - Recent 5 searches
- `DELETE /api/searches/:id` - Delete single search
- `DELETE /api/searches` - Clear all history
- `GET/DELETE /api/image-generations` - Image generation history
- `GET/DELETE /api/code-generations` - Code generation history
- `GET/DELETE /api/creative-generations` - Creative generation history

## Recent Changes
- Feb 24, 2026: Added Ultra mode combining all 4 modes in parallel
- Feb 24, 2026: Added mode dropdown to home page search bar
- Feb 23, 2026: Added Creative Mode with format/tone selectors
- Feb 23, 2026: Added InCode page with code generation + live preview
- Feb 23, 2026: Added image generation tab with gpt-image-1
- Feb 23, 2026: Added bottom tab navigation
- Initial build: Feb 21, 2026

## User Preferences
- None specified yet

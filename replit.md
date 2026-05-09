# IndX - AI-Powered Search Engine PWA

## Overview
IndX is a Progressive Web App (PWA) that searches web references and uses AI to deliver accurate answers with cited sources. It features a modern, clean UI with streaming AI responses, multiple generation modes, and an Ultra mode that combines all modes in parallel. Authentication is handled via Replit Auth (OIDC).

## Architecture
- **Frontend**: React + TypeScript, Vite, TailwindCSS, shadcn/ui, Framer Motion, wouter routing
- **Backend**: Express.js, Google Gemini (text via OpenAI-compatible endpoint, model `gemini-2.5-flash`), Pollinations.ai (free image generation), PostgreSQL (Drizzle ORM)
- **Auth**: Replit Auth (OpenID Connect) via passport, express-session, connect-pg-simple
- **PWA**: Service worker, manifest.json, installable

## Key Features
- User authentication via Replit Auth (Google, GitHub, email, etc.)
- Landing page for logged-out users, full app for logged-in users
- AI-powered search with streaming responses
- Web source citations alongside AI answers
- AI image generation (gpt-image-1 via Replit AI Integrations)
- InCode: Code generation for 10+ languages with live preview
- Creative Mode: Stories, poems, blog posts, etc. with customizable format/tone
- Ideas Mode: AI brainstorming with 8 categories (Business, Technology, Marketing, etc.)
- Ultra Mode: Runs all modes in parallel
- Mode dropdown in home search bar for quick access to any mode
- XChat: Multi-turn conversational AI chat with conversation history
- Search/generation history with CRUD operations (6 tabs: Searches, Images, Code, Creative, Ideas, Chats)
- Sidebar navigation (Home, Ultra, Search, ImageX, InCode, Creative, Ideas, XChat, History)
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
  pages/idea-gen.tsx       - Ideas Mode: AI brainstorming
  pages/xchat.tsx          - XChat: Multi-turn AI chat
  pages/history.tsx        - History management (6 tabs)
  App.tsx                  - Router setup + Sidebar + Auth (landing page / app)
  hooks/use-auth.ts        - React hook for authentication state
  lib/auth-utils.ts        - Auth error handling utilities
  main.tsx                 - Service worker registration
client/public/
  manifest.json            - PWA manifest
  sw.js                    - Service worker for offline caching
  icon-192.png, icon-512.png - PWA icons
server/
  routes.ts                - API routes (search, ultra, code, creative, ideas, chat, history CRUD)
  replit_integrations/auth/ - Replit Auth (OIDC) integration
  replit_integrations/image/ - Image generation API (gpt-image-1)
  storage.ts               - Database storage interface
  db.ts                    - Drizzle ORM + PostgreSQL pool
shared/
  schema.ts                - Drizzle schema (searches, image/code/creative/idea_generations, chat_conversations tables)
  models/auth.ts           - Auth schema (users, sessions tables)
```

## API Endpoints
- `GET /api/auth/user` - Get current authenticated user
- `GET /api/login` - Begin login flow (Replit Auth OIDC)
- `GET /api/logout` - Begin logout flow
- `POST /api/search` - SSE streaming search with AI answer
- `POST /api/ultra` - SSE streaming ultra mode (all modes in parallel)
- `POST /api/generate-image` - Generate image (body: {prompt, size})
- `POST /api/generate-code` - SSE streaming code generation
- `POST /api/generate-creative` - SSE streaming creative content generation
- `POST /api/generate-ideas` - SSE streaming idea generation
- `GET /api/searches` - All search history
- `GET /api/searches/recent` - Recent 5 searches
- `DELETE /api/searches/:id` - Delete single search
- `DELETE /api/searches` - Clear all history
- `GET/DELETE /api/image-generations` - Image generation history
- `GET/DELETE /api/code-generations` - Code generation history
- `GET/DELETE /api/creative-generations` - Creative generation history
- `GET/DELETE /api/idea-generations` - Idea generation history
- `POST /api/chat` - SSE streaming chat (body: {message, conversationId?})
- `GET /api/chat-conversations` - All chat conversations
- `GET /api/chat-conversations/:id` - Single conversation with messages
- `DELETE /api/chat-conversations/:id` - Delete single conversation
- `DELETE /api/chat-conversations` - Clear all conversations

## Recent Changes
- Feb 28, 2026: Added XChat mode with multi-turn AI conversations and conversation history
- Feb 24, 2026: Added Replit Auth (OIDC) with landing page for logged-out users
- Feb 24, 2026: Added Ideas Mode with AI brainstorming and 8 categories
- Feb 24, 2026: Replaced bottom nav with sidebar navigation
- Feb 24, 2026: Added Ultra mode combining all 4 modes in parallel
- Feb 24, 2026: Added mode dropdown to home page search bar
- Feb 23, 2026: Added Creative Mode with format/tone selectors
- Feb 23, 2026: Added InCode page with code generation + live preview
- Feb 23, 2026: Added image generation tab with gpt-image-1
- Feb 23, 2026: Added bottom tab navigation
- Initial build: Feb 21, 2026

## User Preferences
- None specified yet

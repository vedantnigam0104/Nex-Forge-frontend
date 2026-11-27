# Project memory

## Product intent & audience

- Personal AI assistant SaaS frontend; chat-first interface for interacting with local Ollama LLMs via a Spring Boot backend.
- Target audience: individual users wanting a private, self-hosted AI assistant with persistent conversation history and configurable settings.

## Brand personality & voice

- Modern, production-quality, polished — explicitly not cookie-cutter.
- Professional but approachable; clean and confident in UI copy.

## Visual design & UX direction

- **Stack:** React + TypeScript + Vite, Tailwind CSS, Lucide React icons. No additional UI/theme/icon packages.
- **Theming:** Light / dark / system modes, wired through Tailwind design tokens and a theme store; tokens defined in Tailwind config and global CSS.
- **Layout:** Persistent sidebar (conversation history) + main chat area + context panel; responsive.
- **Key UI features:** streaming-style chat responses, conversation sidebar with rename/delete/save/search, context panel, full settings page, command palette (Ctrl+K).
- **Utility:** Shared `cn` class-merge helper at `@/lib/utils` (required by many components).
- **State:** Zustand stores (e.g. `settingsStore`, `toastStore`) with local persistence for conversations and settings across reloads.

## Decisions, constraints & rationale

- **Path alias:** `@/` → `src/` for all project module imports; avoid deep relative paths.
- **State management:** Zustand chosen for lightweight stores with persistence.
- **Service layer:** Abstracted API/service layer with mock adapters so real Spring Boot endpoints can be swapped in by setting backend URL and replacing mocks — no UI changes needed.
- **No extra UI deps:** Stick to Tailwind + Lucide React unless explicitly requested.
- **Build must stay clean:** Type-check and production build should pass after changes; CSS `@import` ordering matters (font imports first).

## Open questions & assumptions

- Real Spring Boot endpoints and Ollama connection details are not yet specified; mock adapters stand in.
- Streaming responses are currently simulated client-side; real streaming protocol (SSE/WebSocket) TBD.
- Auth/identity model not yet defined — assumed single-user for now.
- Exact backend URL configuration mechanism (env var vs settings UI) to be confirmed when backend is integrated.
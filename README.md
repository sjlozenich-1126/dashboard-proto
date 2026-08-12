# Nexus — AI Workspace Dashboard (Prototype)

A three-panel collaborative AI workspace inspired by Claude / Anthropic-style product experiences.

## Panels

1. **Integrations (left)** — Google Drive (mock connected), Notion, GitHub. File browser + search.
2. **AI Agent (center)** — Chat with project context, tool shortcuts (Research, Code, Plan, Organize, Collaborate, Build), mock responses.
3. **Projects & Data (right)** — Kanban board (click tasks to cycle status) + charts (velocity, commits vs tasks).

## Features in this prototype

- Collapsible left / right panels
- Dark theme (toggle in header)
- Live-sync indicator (mock presence)
- Interactive Kanban
- Recharts data visualizations
- Responsive three-column layout

## Project structure

```
src/
├── App.tsx                     # Layout shell (panels + state)
├── main.tsx
├── index.css                   # Tailwind + design tokens
├── components/
│   ├── index.ts                # Barrel exports
│   ├── Header.tsx
│   ├── IntegrationsPanel.tsx   # Google Drive + apps
│   ├── AIAgentPanel.tsx        # Chat + tools
│   └── ProjectPanel.tsx        # Kanban + charts
├── data/
│   └── mockData.ts             # Drive files, tasks, chart data
├── lib/
│   └── cn.ts                   # className helper
└── types/
    └── index.ts                # Shared TypeScript types
```

## Run locally

```bash
cd dashboard-proto
npm install
npm run dev
```

Open the URL shown by Vite (usually http://localhost:5173).

## Next steps to productionize

| Feature | Suggested approach |
|---------|--------------------|
| Real Google Drive | Google Identity Services + Drive API v3 (OAuth 2.0) |
| Real AI agent | Anthropic Claude API with tool use / function calling |
| Cross-device sync | Supabase Realtime or Firebase + presence channels |
| Auth | Supabase Auth or Clerk |
| Persistent projects | Postgres (Supabase) or Firestore |
| File attachments | Upload to Drive / S3 and inject into agent context |

## Tech stack

- React 19 + TypeScript
- Vite 6
- Tailwind CSS v4
- Lucide icons
- Recharts

---

This is a **frontend prototype only**. Backend, OAuth, and real AI calls are left as integration points.

# AtomBoard

AtomBoard is a dark-mode, Trello-style engineering & R&D project management web application built with **React**, **Vite**, **Tailwind CSS**, **@dnd-kit**, and **Lucide Icons**, with zero-cost static + serverless deployment on **Vercel**.

## Features

- **Multi-Board Management**: Create empty or starter-column boards, switch between boards, rename inline, and delete boards. Pre-populated with two realistic R&D sprint boards (`Core Runtime Sprint` and `Hardware Calibration & Bench Tests`).
- **List (Column) Operations**: Add, inline-rename, horizontally reorder via drag-and-drop, and safely delete lists (with confirmation for non-empty columns).
- **Rich Engineering Cards**: Full CRUD modal with title, engineering notes, priority (`Critical`, `High`, `Medium`, `Low`), domain tags (`Simulation`, `Control Plane`, `Firmware`, `Docs`, `Bug`, etc.), due dates with automatic overdue highlighting, and interactive checklists with live completion progress (`2/4`).
- **Smooth Drag-and-Drop (`@dnd-kit`)**: Reorder cards within a list, drag cards across columns (including completely empty lists and exact insertion slots), reorder lists horizontally, and enjoy visual feedback via `DragOverlay`.
- **Search & Priority Filtering**: Real-time filtering across card titles, descriptions, tags, and priority levels without mutating saved card positions.
- **Persistent & Portable (`atomboard_state_v1`)**: Automatic `localStorage` persistence with corrupted-storage recovery, **Reset Demo Data**, and an **Export / Import JSON** modal.
- **AI Board Standup Summary**: Slide-over `SummaryDrawer` backed by `api/summarize.js` (Google Gemini API) with a deterministic local analyzer fallback (`src/utils/boardAnalytics.js`) so summaries always render cleanly even offline or without `GEMINI_API_KEY`.

## Architecture

```text
├── api/
│   └── summarize.js              # Vercel serverless endpoint calling Gemini API (with graceful fallback)
├── src/
│   ├── data/
│   │   └── seedBoards.js         # Initial R&D sprint boards, priorities, and domain tags
│   ├── hooks/
│   │   └── useBoardStorage.js    # localStorage persistence (atomboard_state_v1) + state CRUD + validation
│   ├── utils/
│   │   ├── reorder.js            # Pure drag-and-drop list & card array reordering helpers
│   │   └── boardAnalytics.js     # Snapshot builder & deterministic local standup analyzer
│   └── components/
│       ├── TopBar.jsx            # Board switcher, search/filter bar, Summary, JSON & Reset actions
│       ├── BoardCanvas.jsx       # DndContext, collision detection, DragOverlay, horizontal columns
│       ├── ListColumn.jsx        # Sortable column, inline rename, safe delete, quick card creation
│       ├── CardItem.jsx          # Sortable card face with priority, tags, overdue badge, checklist bar
│       ├── CardModal.jsx         # Full card detail editor & interactive checklist manager
│       ├── SummaryDrawer.jsx     # Slide-over standup digest (Gemini AI or Local Analyzer)
│       └── JsonTransferModal.jsx # Export / Import JSON workspace snapshot modal
├── .env.example                  # GEMINI_API_KEY=
├── index.html
├── package.json
└── vite.config.js
```

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open the local URL printed by Vite (typically `http://localhost:5173`).
   > Note: Under plain `npm run dev`, `/api/summarize` is not mounted, so clicking **Summarize Board** seamlessly uses the local deterministic analyzer. To test the serverless function locally, run `npx vercel dev` with `GEMINI_API_KEY` set in `.env.local`.

3. **Build for production:**
   ```bash
   npm run build
   ```

## Deploy for Free on Vercel

1. Push this repository to GitHub (or deploy directly with the Vercel CLI: `npx vercel`).
2. Import the repository in [Vercel](https://vercel.com) (Hobby / Free tier, no credit card required).
3. Vercel automatically detects **Vite** as the framework preset (`npm run build` → `dist/`) and mounts `api/summarize.js` at `/api/summarize`.
4. *(Optional)* Add `GEMINI_API_KEY` under **Project Settings → Environment Variables** to enable live Gemini AI standup digests. If omitted, AtomBoard automatically uses the built-in local analyzer.

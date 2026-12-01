# Queueboard

A walk-in queue board for a small clinic or shop. Add people, call the next ticket, mark no-shows, and see an estimated wait for everyone still waiting.

**Live demo:** https://mahmoud-y0usef.github.io/queueboard/

![Board](screenshots/desktop-board.png)

## Features

- Tickets are numbered in order, one per person (the same name can't be in the queue twice, but can rejoin after being served)
- Call next finishes the current visit and calls the next waiting ticket. No-show marks the current one and moves on
- Estimated wait = the rest of the visit in progress plus everyone ahead. Times start from each service's default and learn from finished visits
- Waiting tickets can be removed. Totals for waiting, done and no-show
- State is kept in the browser (localStorage), no backend

| Duplicate name | Phone |
|---|---|
| ![Duplicate](screenshots/desktop-duplicate.png) | ![Phone](screenshots/mobile-board.png) |

## Stack

Solid, TypeScript, Vite, Vitest. The queue rules live in `src/queue.ts` as plain functions and are tested without the UI.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # 14 tests
npm run build    # outputs docs/ (served by GitHub Pages)
```

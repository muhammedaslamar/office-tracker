# Office Tracker

A mobile-first web app to log punch-in and punch-out times and see how many late
minutes are left this month.

Status: in development. The design comes first, then the app screens.

## What it will do

- Punch in and out, and correct a missed or wrong punch later
- Show the late minutes left this month and the latest safe arrival time
- Mark the largest late day as a half-day cut when the monthly limit is crossed
- Show a calendar, reports and an Excel download
- Give an admin a desktop view of everyone's attendance

## Run it locally

You need Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Checks

| Command                | What it does                  |
| ---------------------- | ----------------------------- |
| `npm run lint`         | Finds code problems           |
| `npm run format:check` | Checks the formatting         |
| `npm run typecheck`    | Checks the TypeScript types   |
| `npm test`             | Runs the unit tests           |
| `npm run build`        | Builds the app for production |

The same checks run on GitHub for every push.

## Design

Open [docs/design/index.html](docs/design/index.html) in a browser to see every screen. All names
and times in it are made up.

| Command                | What it does                                                      |
| ---------------------- | ----------------------------------------------------------------- |
| `npm run design:build` | Builds the static screens                                         |
| `npm run design:check` | Takes screenshots, checks layout and accessibility (needs Chrome) |

## Decisions

Choices made along the way are listed in [docs/decisions.md](docs/decisions.md).

## Licence

[MIT](LICENSE)

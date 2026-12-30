# Office Tracker

A mobile-first web app to log punch-in and punch-out times and see how many late
minutes are left this month.

Status: version 1 is built and tested on a computer. It is not online yet.

| Home                                                | Calendar                                                    | Reports                                                   |
| --------------------------------------------------- | ----------------------------------------------------------- | --------------------------------------------------------- |
| ![Home on a phone](docs/screenshots/phone-home.png) | ![Calendar on a phone](docs/screenshots/phone-calendar.png) | ![Reports on a phone](docs/screenshots/phone-reports.png) |

![The admin page Today on a computer](docs/screenshots/desktop-admin-today.png)

All people and times in the pictures are made up.

## What it does

- Punch in and out with one tap, with Undo, and correct a missed or wrong punch later
- Show the late minutes left this month and the latest safe arrival time
- Mark the largest late day as a half-day salary cut when the monthly limit is crossed, and explain why
- Weekly shifts, night shifts, week-offs, holidays and half-day leave
- A calendar, reports by month or custom dates, and an Excel download with the punch times
- Sign-up with an invite code. A forgotten password needs only a recovery code, no email and no one-time code
- An admin area for a desktop: who is in today, every record, a monthly summary, and the accounts
- Works like an app: add it to the home screen of a phone

The full list is in [docs/features.md](docs/features.md).

## Run it

You need Node.js 22 or newer. There is no database to install.

```bash
npm install
npm run demo
```

It builds the app, which takes about half a minute. Then open http://localhost:3000 and log in as `nila.varma`, or as the admin `sample.admin`. The password of all
made-up people is `sample-password`. In the demo it is always the morning of 17 June 2026.

To use the app with real times and your own people, run `npm run admin:create` once, then `npm run dev`. The two
databases are separate.

## How it is built

Next.js 16, React 19, TypeScript, Tailwind CSS 4, PostgreSQL with Drizzle, and Better Auth.

| Folder               | Holds                                                     |
| -------------------- | --------------------------------------------------------- |
| `src/domain`         | The rules: late minutes, leave, night shifts, salary cuts |
| `src/application`    | The actions: punch in, fix a time, mark leave, reports    |
| `src/infrastructure` | Database, login and Excel                                 |
| `src/app`, `src/ui`  | Pages and components                                      |

The rules know nothing about the database or the pages, and ESLint checks this. More is in
[docs/architecture.md](docs/architecture.md).

## Checks

| Command                | What it does                                                |
| ---------------------- | ----------------------------------------------------------- |
| `npm run lint`         | Finds code problems                                         |
| `npm run format:check` | Checks the formatting                                       |
| `npm run typecheck`    | Checks the TypeScript types                                 |
| `npm test`             | Runs the unit tests                                         |
| `npm run build`        | Builds the app for production                               |
| `npm run e2e`          | Uses the built app in Chrome, on a phone and a desktop size |

The same checks run on GitHub for every push. There the database tests also run on a PostgreSQL server.

What is tested, and the last results: [test cases](docs/testing/test-cases.md) and
[test report](docs/testing/test-report.md).

## Design

Open [docs/design/index.html](docs/design/index.html) in a browser to try the clickable prototype. All names
and times in it are made up. The design rules are in [docs/design/README.md](docs/design/README.md).

`npm run design:check` tests the prototype at seven screen widths. It needs Chrome.

## Plan and decisions

The build, test, security and release plan is in [docs/plan.md](docs/plan.md). Choices made along the way are
listed in [docs/decisions.md](docs/decisions.md).

## Licence

[MIT](LICENSE)

# Architecture

The rules of the app do not know about the web, the database or the screen. This makes them easy to read and to test.

| Folder                          | Holds                                                     | May use                                 |
| ------------------------------- | --------------------------------------------------------- | --------------------------------------- |
| `src/domain`                    | The rules: late minutes, leave, night shifts, salary cuts | Nothing else                            |
| `src/application`               | The actions, the input checks, and what they need (ports) | `domain`                                |
| `src/infrastructure`            | Database, login, Excel, clock                             | `application`, `domain`                 |
| `src/ui`                        | Components and screens                                    | `application`, `domain`, server actions |
| `src/app`                       | Pages, server actions, downloads                          | `ui`, `application`, `domain`, start-up |
| `src/composition.ts` (start-up) | Connects the database and the login to the actions        | Everything except pages                 |

ESLint stops an import that breaks this table (`eslint.config.mjs`).

## How a change is saved

Example: someone presses Punch in.

1. The button calls a server action in `src/app/actions`. It finds out who is logged in and checks the input with Zod.
2. `members.change` starts one database transaction. It locks the row of this person, so two taps cannot both win.
3. The use case `punchIn` gets the person and the current time. It answers with a `Change` or with a problem to show. It
   does not touch the database.
4. The change is saved, together with its opposite. Undo runs that opposite, so the browser cannot send a made-up old
   value.
5. The page gets the new data. The browser had already shown the same `Change` with the same code.

## Times

- A punch is saved as an instant in UTC.
- The rules use minutes after midnight on the work date, in the time zone of the person. 9:41 am is 581.
- A night shift belongs to the date it starts on, so 6:00 am the next day is 1800. `work-date.ts` decides which date a
  punch belongs to.
- The time comes from the server. A wrong clock on a phone changes nothing.

## Old reports stay the same

Shifts and limits are saved as versions with a start date. A change adds a version and never touches an older one. Late
minutes and salary cuts are always worked out from the punches, so they cannot disagree with them.

## Login

Better Auth checks passwords and keeps the sessions. Its web addresses are not published. Sign-up, login and recovery are
server actions, so nobody can go around the invite code or the limit on tries.

Every page and every action asks the server who is logged in. `src/proxy.ts` only sends visitors without a login to the
login page early. It is not the protection.

## Database

Local work uses PGlite, a small PostgreSQL in the folder `.data`. It creates its own tables. With `DATABASE_URL` the
same code uses an online PostgreSQL. Table changes are numbered files in `drizzle/`, made with `npm run db:generate`.

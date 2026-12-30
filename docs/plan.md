# Plan

How Office Tracker is built, checked, put online and kept safe. Steps 1 to 4 are done. Step 5 waits for the owner.

## 1. Tech stack

| Part            | Tool                   | What it does here                                                                  |
| --------------- | ---------------------- | ---------------------------------------------------------------------------------- |
| App and server  | Next.js 16, React 19   | Shows the pages and runs the server code. One project for both                     |
| Language        | TypeScript, strict     | Finds many mistakes before the app runs                                            |
| Look            | Tailwind CSS 4         | Uses the colours, type and space from the approved design                          |
| Database        | PostgreSQL             | Stores users, shifts, punches, leave and holidays                                  |
| Local database  | PGlite                 | A small PostgreSQL inside the project folder. Nothing to install                   |
| Online database | Neon, free plan        | The same PostgreSQL, online, in Frankfurt. One for real use, one for test versions |
| Database code   | Drizzle ORM            | Typed queries, and numbered files for every change to the tables                   |
| Login           | Better Auth            | Usernames, passwords and sessions. No home-made password code                      |
| Input checks    | Zod                    | Checks everything a user sends, on the server                                      |
| Excel           | write-excel-file       | Makes the report files on the server                                               |
| Rule tests      | Vitest                 | Tests the late-minute and salary-cut rules                                         |
| Browser tests   | Playwright, axe        | Uses the app in a real browser and checks accessibility                            |
| Hosting         | Vercel, free plan      | Puts the app online with HTTPS, in Frankfurt                                       |
| Error reports   | Sentry                 | Tells us when something breaks. It gets only the technical error                   |
| Code and checks | GitHub, GitHub Actions | Keeps the code and runs all checks on every push                                   |

Better Auth needs an email for each account. The app makes a hidden internal one, so nobody types an email.

## 2. Structure

| Folder               | Holds                                                        | May use                 |
| -------------------- | ------------------------------------------------------------ | ----------------------- |
| `src/domain`         | The rules: late minutes, leave, night shift, half-day cut    | Nothing else            |
| `src/application`    | The actions: punch in, fix a time, mark leave, make a report | `domain`                |
| `src/infrastructure` | Database, login and Excel                                    | `application`, `domain` |
| `src/app`, `src/ui`  | Pages and components                                         | `application`, `domain` |

One small start-up file connects the database to the actions. ESLint stops an import that breaks this table.

Example, when someone presses Punch in: the page calls the action. The server checks the login and the input.
The action uses the server's clock and saves the time in UTC. The rules work out the late minutes, and the page
shows them.

## 3. Build order

| Step | Work                                                           | Done when                                    |
| ---- | -------------------------------------------------------------- | -------------------------------------------- |
| 1    | Folders, import rules, database tables, `docs/architecture.md` | All checks pass and the app starts           |
| 2    | Rules, with the tests written first                            | Every agreed example passes                  |
| 3a   | Sign-up, login, recovery code, first setup                     | Works in the browser, on phone and desktop   |
| 3b   | Settings: shift, limit, holidays, account                      | Same                                         |
| 3c   | Home: punch in, punch out, Undo, leave                         | Same                                         |
| 3d   | Calendar: past days, corrections, night shift                  | Same                                         |
| 3e   | Reports and Excel                                              | Same, and the file opens with correct totals |
| 3f   | Admin: Today, Attendance, Summary, Users, action log           | Same, and a normal user cannot open it       |
| 4    | Full browser test, security review, test report                | No open serious bug                          |
| 5    | Put it online                                                  | The checklist in section 8 is complete       |

## 4. Code review

Each feature has its own branch. `main` is protected. A feature reaches it only after this:

1. Format, lint, types, tests and build pass.
2. A fresh AI reviewer, which did not write the code, looks for bugs, security problems and broken structure.
3. Every real problem is fixed, a test is added for it where possible, and the checks run again.
4. The feature is used in a real browser.
5. GitHub runs all checks on the branch, on a clean machine, with the browser tests too.
6. `main` moves forward to that same commit.

After all features there is one security review of the whole app. These reviews are done by AI. A review by a
person is still a good idea before many people use the app.

## 5. Testing

| Kind           | What is tested                                                                       |
| -------------- | ------------------------------------------------------------------------------------ |
| Rules          | Late minutes, limits, cuts, half-day leave, night shifts, month ends, changed shifts |
| Database       | Actions run against a real local PostgreSQL, not a fake one                          |
| Real browser   | Chrome does every feature like a person: types, clicks, downloads                    |
| Sizes          | Phone, tablet and desktop                                                            |
| Other browsers | Before version 1.0: the same tests in the Firefox and Safari engines (Playwright)    |
| Access         | One user tries to read or change another user's data, and to open admin pages        |
| Accessibility  | Keyboard, labels, contrast and touch size                                            |

Test data is made up. The steps are in `docs/testing/test-cases.md`. The results, screenshots and fixed bugs are in
`docs/testing/test-report.md`. A bug gets a test first, then the fix. The owner also tries the app on a real phone,
because the automatic tests cannot replace one.

## 6. Security

**Accounts**

- Passwords and recovery codes are stored only as hashes. Nobody can read them, not even the admin.
- A recovery code is shown once, works once, and is then replaced.
- A temporary password from the admin must be changed at the next login.
- A login lasts 90 days and is renewed with use.
- A new password logs out every other phone. A reset by the admin or a disabled account logs out all phones.
- Login, sign-up and recovery have a limit on tries, kept in the database. For a login it is strict and counts for each
  username. The limit for each network address is looser, because friends in one office share one address. Recovery has
  only the looser one: its code cannot be guessed, and a stranger must not be able to close this last way in.
- A wrong username and a wrong password show the same message.
- Sign-up needs the invite code. The admin can change it at any time.

**Data**

- Every action checks on the server who is asking. Hiding a button is not protection.
- A user can reach only their own data. Only an admin can see everyone.
- All input is checked on the server. Queries are safe against SQL injection.
- Names are shown as text on the pages. In Excel, every text from a user is a text cell, never a formula.
- Sentry gets no names, usernames or punch times.
- Admin actions are written to a log: who, what and when.
- Session cookies cannot be read by scripts and are sent only over HTTPS. Security headers are on.

**Public code**

- The public repository never holds passwords, keys, `.env` files, database files, backups, the office name or real people.
- Secrets are only in the settings of the services and on the owner's computer.
- GitHub secret scanning and package update alerts are turned on.

**Limits to know**

- No app is 100% safe. These steps remove the common risks.
- People can correct their own past times. This is a personal tracker and not proof for payroll.
- The admin can see everyone's attendance. Every user is told this before they join.

## 7. The first admin

There is no public "become admin" page, and no default password.

1. After the online database is ready, the owner runs `npm run admin:create` on their own computer.
2. The command asks for a name, a username and a password. The password is hidden while typing.
3. It saves the admin in the online database. It stops if an admin already exists.
4. The owner logs in on the website and sets their working hours, because the admin is also a normal user. Then they
   copy the invite code from Admin panel, Users.
5. The address of the online database is then removed from `.env.local`. `npm run dev` refuses to open it.

If the admin forgets the password, they use their recovery code, or the owner runs `npm run admin:reset`. Both
commands need the database key, which only the owner has.

## 8. Going online

This starts only when the owner asks for it. The owner makes the accounts and types the secrets.

**Prepare once**

1. The owner signs in to Vercel with GitHub, and creates the free Neon and Sentry accounts.
2. Connect the GitHub repository to Vercel. The app runs in Frankfurt (`fra1`).
3. Connect two free Neon databases, both in Frankfurt (`aws-eu-central-1`): one for Production with real use, one for
   Preview with made-up users only. Neon's automatic branch for each preview stays off, because it copies the real
   data.
4. Paste two settings in Vercel: `BETTER_AUTH_SECRET` and `SENTRY_DSN`. Neon adds both database addresses. The app
   reads its own web address from `VERCEL_PROJECT_PRODUCTION_URL`, and from `VERCEL_BRANCH_URL` on test versions.
5. Set up the backup job in a second, private GitHub repository.

**Each release**

1. All checks and browser tests pass on the feature branch.
2. If the tables change, run the backup job first.
3. Move `main` forward. Vercel starts by itself.
4. Vercel builds the app, then runs the numbered table changes once with the direct address
   (`DATABASE_URL_UNPOOLED`). Only then the new version goes live. If a part fails, the old version stays online.
5. Run a short test on the live site: sign up, log in, punch in, punch out, report, admin.
6. Write the changes in `CHANGELOG.md` and tag the version.

**If a release is bad:** go back one version in Vercel. The free plan can go back one version only. This does not turn
back the database, so each table change must also work with the version before it.

**Backup:** a weekly job in the private repository makes an encrypted copy of the database. It also runs before a table
change. Only the owner has the key. This is needed because Neon's free plan can go back only about 6 hours.

**Trial:** the owner uses the app alone for one week, beside the office machine. Friends join after version 1.0.

**Version 1.0 ships only when all of this is true**

- Every test case passes on phone and desktop, and no serious bug is open.
- The security review has no open problem.
- The app works on the owner's phone.
- Lighthouse gives 90 or more for speed on a phone.
- One backup was restored as a test.
- A test error reached Sentry without private data.
- The one-week trial matches the office machine.
- The README, screenshots and `CHANGELOG.md` are ready.

**Cost:** 0 to start. The free plans have limits. If Vercel or Neon reaches a limit, it pauses and does not charge.

- Vercel's free plan is for personal, non-commercial use. If the office uses the app officially, it needs a paid
  plan or another host.
- Neon's free plan sleeps after 5 minutes without use, so the first page after that can be a little slower.

## 9. After release

- Errors are watched in Sentry and Vercel.
- Package updates are checked each month, and security updates sooner.
- The README gets screenshots with made-up data, the live link and the structure, for the portfolio.

## Sources

Checked on 30 December 2026. Plan limits can change, so they are checked again before release.

- [Vercel pricing](https://vercel.com/pricing) and [Vercel plans](https://vercel.com/docs/plans)
- [Neon plans](https://neon.com/docs/introduction/plans)
- [Better Auth usernames](https://better-auth.com/docs/plugins/username),
  [rate limits](https://better-auth.com/docs/concepts/rate-limit) and
  [passwords](https://better-auth.com/docs/authentication/email-password)
- [Drizzle with Neon](https://neon.com/docs/guides/drizzle)

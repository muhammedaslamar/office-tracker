# Test report

31 December 2026, before version 1.0. The steps of each case are in [test-cases.md](test-cases.md). All people and
times are made up.

## Result

| Check                                                                                        | Result                                                                                                       |
| -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Format, lint, types, production build                                                        | Pass                                                                                                         |
| Rules, actions, database and login (`npm test`)                                              | 154 tests pass                                                                                               |
| Database and login tests on PostgreSQL 16                                                    | 37 tests passed on a second, clean computer                                                                  |
| Real browser (`npm run e2e`), phone and desktop                                              | 81 tests pass, 2 are skipped: one is only for a keyboard, one only for a phone                               |
| Accessibility (axe) on every page and sheet                                                  | No problem found                                                                                             |
| Firefox 162, desktop and phone width                                                         | The 15 main steps work, done by a script on the clean computer                                               |
| Engine of Safari (WebKitGTK 2.52), phone width                                               | The same 15 steps work                                                                                       |
| Excel files, compared with the screen                                                        | Same numbers, real dates and times, no formulas                                                              |
| Speed and page quality (Lighthouse 13.9, slow phone setting, production build on a computer) | Login, Home, Calendar, Reports and admin Today: speed 99 to 100, accessibility 97 to 100, best practices 100 |
| Security scan by GitHub (CodeQL), every code file                                            | Nothing found in the app. Two findings in the files of the design prototype are fixed                        |
| Same design as the prototype                                                                 | Compared at 390 and 1440 pixels, and looked at on a tablet size                                              |

Cases A1 to D6 pass. The browser was Chrome on Linux, with the production build and the clock at 9:41 am on Wednesday
17 June 2026 in Dubai.

## Code reviews

An AI reviewer that did not write the code read each part and tried to break it. Every problem below is fixed. Most
have an automatic test.

| Review                    | Problems | The most serious one                                                                                                    |
| ------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------- |
| Rules, database and login | 11       | A night worked on a day off could not be punched out                                                                    |
| Accounts and the user app | 10       | Saving a day in an old tab removed a punch-out that was made on another phone                                           |
| Admin area                | 13       | The page of one person could show another month than its link                                                           |
| Security of the whole app | 7        | A failed query could write names or a password hash into the server log. No way to the data of another person was found |

The reviewer checked the security fixes once more and found two small bugs in them, which are fixed too.

Lighthouse gives Reports 97 for accessibility, because one row of the list is half behind the tab bar. After scrolling it
is a full row of at least 52 pixels.

The browser tests also play an older iPhone (iOS 16.4) by taking the newer functions away from Chrome. `npm audit` finds
no known problem in the packages.

## Not tested

- A real phone, and real screen readers. The phone size is a simulation in Chrome.
- Safari on a real iPhone or Mac. Only its engine was tested, on Linux.
- The website online: Vercel, Neon and Sentry are step 5 of the [plan](../plan.md).
- A real older iPhone, and a real slow phone connection. Lighthouse only simulates one.
- A review by a person. All reviews were done by AI.

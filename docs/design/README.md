# Office Tracker design

A clickable prototype with made-up people and times. It is a mock-up, separate from the app in `src`.

Open [index.html](index.html) in a browser. The bar at the top switches between the user app, the admin
app, all screens and the design system. "Sample day" shows Home before punch-in, after punch-in and
when the late limit is crossed.

## The direction

Three designers each drew Home, Calendar and admin Today in a different direction. Two reviewers who
saw only the pictures scored them.

| Direction                | Design director (of 50) | First-time user (of 30) |
| ------------------------ | ----------------------- | ----------------------- |
| Native phone app         | 31                      | 21.5                    |
| Friendly HR product      | 31                      | 26                      |
| **Precise product tool** | **39**                  | 24                      |

The precise product tool was chosen. It was the only one the director believed was a paid product, and
the first design was rejected for not looking professional. The friendly direction was easier to read, so
its best ideas were added:

- One plain bar for the minutes left. The version cut into pieces confused the test user.
- Punch out fills the width of the card. Mark leave moved away from it, because the test user could read
  it as "I am leaving now".
- One line sums up a day: "25 min late, edited 13 June".

From the native direction came the person panel in admin, opened by selecting a row.

A row of initials that showed who arrived when was removed, because it was slow to understand.

## Reviews

New reviewers, who had not seen the earlier work, tested the finished prototype twice.

| Review                  | Round 1 | Round 2 |
| ----------------------- | ------- | ------- |
| Design director (of 50) | 40      | 42      |
| First-time user (of 30) | 24      | 24.5    |

The reviewers were AI agents, not real users. Everything marked "must fix" was fixed after each round.
Examples: a double tap no longer punches out, Back closes an open sheet, a code that is shown once cannot be
lost, and dates can be typed with the keyboard.

Known limits:

- Real phones, real screen readers, Safari and Firefox were not tested.
- With text enlarged to 200% (text only, not page zoom), some phone screens scroll sideways.
- Selected choices keep a dark outline, so that they are clear to people with low vision.

## Rules

1. One main button on each screen.
2. The brand colour is for the main action, selection and progress. Nothing else.
3. Status is a small mark and a word. Never a large coloured area, and never colour alone.
4. Home shows the late minutes that are left. Used minutes are the smaller text.
5. Every change that can be undone offers Undo. Deleting a user needs their username typed.
6. Layout space follows a 4 px grid. Corners of boxes and controls are 6, 8 or 12 px. Large shadows are only
   for things that float.
7. Touch targets are at least 44 px high below 1024 px wide.
8. Times are always written as 9:41 am. Words are short and in sentence case.
9. Shared colours, type and space come from `css/tokens.css`. They are named by their job, so a dark theme can be
   added later.

## Layout

| Width            | Navigation                 | Tables              |
| ---------------- | -------------------------- | ------------------- |
| Below 700 px     | Tabs at the bottom         | Two-line rows       |
| 700 to 1023 px   | Narrow side bar with icons | Full table          |
| 1024 px or wider | Side menu                  | Full, compact table |

"This week" on Home is a strip of days below 1024 px. From 1024 px it is a table with the punch times, the
same table as in Reports.

## Files

| Path                                               | What it holds                                                   |
| -------------------------------------------------- | --------------------------------------------------------------- |
| `css/tokens.css`                                   | Colours, type, space, corners, shadows, motion                  |
| `css/components.css`                               | Buttons, fields, tables, sheets and the other parts             |
| `css/shell.css`                                    | Page frame and navigation                                       |
| `css/user.css`, `css/admin.css`, `css/gallery.css` | Styles for one group of screens                                 |
| `js/app.js`                                        | Routes, page frame and clicks                                   |
| `js/rules.js`                                      | Dates and late-minute rules for the sample data                 |
| `js/data.js`                                       | Made-up people and times                                        |
| `js/ui.js`                                         | The parts as functions                                          |
| `js/user`                                          | User app screens                                                |
| `js/admin`                                         | Admin screens                                                   |
| `js/screens.js`, `js/system.js`                    | The All screens and Design system pages                         |
| `js/icons.js`                                      | Lucide icons, built by `tools/icons.mjs`                        |
| `tools/check.mjs`                                  | `npm run design:check`: errors, layout and accessibility checks |

## Research

What was seen at each source, and how it shaped the design:

- [Jibble dashboard](https://www.jibble.io/help/managing-your-team-on-the-dashboard): counts above the
  list work as filters. Used on admin Today.
- [Factorial time entries](https://help.factorialhr.com/how-to-record-and-edit-your-clock-in-out-manually):
  select a time to edit it, and night shifts belong to the day they start.
- [Jibble time edits](https://www.jibble.io/help/adding-and-editing-time-entries-on-mobile): changed times
  keep a mark. Used in the calendar and the day details.
- [greytHR attendance](https://www.greythr.com/help-ess-web/attendance-activities/view-team-attendance-info):
  its coloured dates need a legend. Here the days stay neutral and use words.
- [Google Calendar sheet](https://9to5google.com/2019/05/16/google-calendar-bottom-sheet/): the calendar
  stays visible behind the sheet.
- [Google Calendar hours](https://9to5google.com/2021/02/22/google-calendar-split-working-hours/): copy one
  time to all days. Used in the shift editor.
- [Stripe list pages](https://docs.stripe.com/stripe-apps/components/listpage) and
  [filters](https://docs.stripe.com/stripe-apps/patterns/filter-controls): rows open details, other actions
  sit in a menu, and "Clear filters" appears only when needed.
- [Linear design notes](https://linear.app/now/behind-the-latest-design-refresh): quiet navigation, so the
  task stands out.

Keka's help pages could not be opened, and Deel showed too little to use. Most sources were help pages, not
live apps.

Fonts: Geist (SIL Open Font License, see `fonts/LICENSE.txt`). Icons: Lucide (ISC).

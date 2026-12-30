# Features

What the app does. The approved design in [docs/design](design/README.md) decides the look. This list decides the
behaviour.

The app works like a normal mobile app. It opens from a phone icon, fills the screen and has four tabs at the bottom:
Home, Calendar, Reports and Settings. On a computer the same app uses the wider screen.

## Login and sign-up

- Sign up with a name, username, password and an invite code from the admin. The page says that the admin can see your
  attendance.
- Log in once and stay logged in.
- A secret recovery code is shown once at sign-up, to save or screenshot.
- Forgot password: enter the recovery code and set a new password. No one-time codes.
- First setup: weekly shift, week-offs and the monthly late limit.
- The time zone comes from the browser at sign-up. It decides "today", late minutes and month limits.

## Home

- A large number for the late minutes left this month, with a colour bar.
- A large Punch in or Punch out button.
- Today's shift, punch-in, punch-out and late minutes.
- Safe to arrive by: the latest arrival time today that stays within the limit.
- Mark leave: full day, first half or second half, for today or a future date.
- Edit or undo a wrong punch.
- An alert when an earlier punch-out is missing.
- The half-day salary cuts of this month.

## Calendar

- A month view with a colour for each day: on time, late, leave, week-off, holiday, missing punch and half-day cut.
- Tap a day for its details. Add or correct punch times and leave for past dates. Days edited later have a small mark.

## Reports

- By month or by custom dates. Each day shows punch-in, punch-out, late minutes and status.
- Sort by date or by late minutes. Show late days only.
- Totals for late minutes, late days, leave days and half-day cuts, and the reason for each cut.
- Download for Excel with the punch times.

## Settings

- Start and end time for each day, Monday to Sunday. Week-offs, holidays, and a different timing for one date. Night
  shifts that end after midnight.
- Monthly late limit. Change password, get a new recovery code, log out.

## Admin

Made for a desktop first, with a side menu and wide tables. It also opens on a phone. Only the admin sees it.

- Today: all users in one table with punch-in, punch-out, late minutes and status, and counts of who is in, late, on
  leave or not punched in.
- Attendance: every user's records by month or custom dates, with search, a user filter and sorting by late minutes.
- Monthly summary: one row for each user with late minutes used, minutes left, late days, leave days and half-day cuts.
- User page: calendar, shift and full report of one user.
- Excel download for one user or all users, with the punch times.
- Users: search, disable or delete a user, reset a password, change the invite code.
- The admin can view the attendance of others but not change it.
- The admin is also a normal user, with own attendance and one account for both.

## Rules

- Late minutes are the punch-in time minus the shift start. Seconds are ignored. There are no free minutes.
- The monthly limit is 120 minutes, and each user can change it. It resets on the 1st of every month.
- Half-day cut: when the total goes above the limit, the largest late day becomes a half-day cut and leaves the total.
  If the rest is still above the limit, the next largest is cut too. A total equal to the limit is not a cut. With equal
  late days, the earlier date is cut.
- Leaving early is shown separately and does not use late minutes.
- First-half leave: late time counts from the start of the second half, which is the middle of the shift.
- A shift change applies from that day on. Old reports stay the same.
- A night shift belongs to the date it starts on, also at the end of a month.

Examples:

1. Limit 120. Late days of 50, 40, 30 and 25 minutes total 145. The 50 becomes a cut, the total is 95, and 25 minutes
   are left.
2. From late days of 4, 2, 9, 7 and 25 minutes, the 25 is the one to cut when the limit is passed.

## Left out on purpose

Notes on days, free minutes per day, another month start day, reminders, overtime, salary as money, GPS, selfies, face
scan, manager approval and chat.

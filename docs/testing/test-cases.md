# Test cases

Each case runs automatically in Chrome, on a phone size (Pixel 7) and a desktop size (1440 x 900), with
`npm run e2e`. A test also fails when the page logs an error. The code is in `e2e`. Rules, database and login have their
own tests beside the code (`npm test`). All people are made up.

## Accounts

| Case | Steps                                                                            | Expected                                                                          |
| ---- | -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| A1   | Sign up with an invite code, save the recovery code, set the hours, open the app | Home opens, and a reload keeps the login                                          |
| A2   | Open the recovery code page again                                                | The code is not shown a second time                                               |
| A3   | Sign up with a mistake in each field                                             | Each field explains its mistake. The page says that the admin sees the attendance |
| A4   | Log in and log out                                                               | Home, then the login page                                                         |
| A5   | Open any page without a login                                                    | Only the login page is shown                                                      |
| A6   | Log in to a disabled account                                                     | A message says that the account is disabled                                       |
| A7   | Forgot password with the recovery code                                           | The new password works, the code works only once, other phones are logged out     |
| A8   | Type a wrong password many times                                                 | The login closes for 15 minutes                                                   |
| A9   | Change the name, the password and the recovery code                              | Each needs a correct current value and works after the next login                 |
| A10  | Log out in one tab and tap a button in another                                   | The login page opens                                                              |

## Attendance

| Case | Steps                                                    | Expected                                                               |
| ---- | -------------------------------------------------------- | ---------------------------------------------------------------------- |
| B1   | Punch in, Undo, punch in again                           | The day is empty after Undo, also after a reload                       |
| B2   | Correct a punch-in time                                  | The late minutes and the minutes left change at once                   |
| B3   | Type a time in the future                                | A message explains it, and Save is off                                 |
| B4   | Add two late days that go above the limit                | The largest becomes a half-day cut, with the reason                    |
| B5   | Leave the day editor without saving                      | A message offers to open the typed times again                         |
| B6   | Mark leave for tomorrow, replace it, remove it           | Each step says what changes. A week-off needs no leave                 |
| B7   | Change shift, limit and a holiday                        | The new values count from today, and Undo works                        |
| B8   | Reports by month and custom dates, sort, download        | Totals match, wrong dates are explained, the Excel file opens          |
| B9   | Punch out on one phone, then save an old page on another | The punch-out is not lost                                              |
| B10  | Punch in without a connection                            | Nothing is saved and the app says so. It works again with a connection |

## Admin

| Case | Steps                                                            | Expected                                                                             |
| ---- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| C1   | Log in as the admin                                              | Home opens with own attendance. A link leads to the admin panel and back             |
| C2   | Open every admin page and file as a normal user                  | Home opens. No file is given                                                         |
| C3   | Send a copied admin request as a normal user and without a login | Nothing changes                                                                      |
| C4   | Today: search, open one person, open the full record             | The numbers match the reports of that person                                         |
| C5   | Attendance: search, pages, custom dates, another month, Excel    | The table and the file have the same records                                         |
| C6   | Summary: another month, search, totals, Excel                    | The totals match the rows                                                            |
| C7   | Reset a password                                                 | The person is logged out and must choose a new password and save a new recovery code |
| C8   | Disable, Undo, delete                                            | The person is logged out at once. Delete needs the typed username                    |
| C9   | Open the menu of an admin                                        | It has no reset, disable or delete                                                   |
| C10  | Change the invite code                                           | The old code stops at once                                                           |
| C11  | Disable a person, and enable the account after some weeks        | The days between show no missing punches                                             |
| C12  | Open the menus and Reports in a browser like iOS 16.4            | They work                                                                            |

## Every page

| Case | Steps                                                    | Expected                             |
| ---- | -------------------------------------------------------- | ------------------------------------ |
| D1   | axe on every page and sheet                              | No accessibility problem             |
| D2   | Every page at 320, 390, 768, 1024 and 1440 pixels        | No page scrolls sideways             |
| D3   | Every button on a phone and a tablet                     | At least 44 pixels high for a finger |
| D4   | Punch in with only the keyboard, and Undo with Control Z | Works                                |
| D5   | An unknown address                                       | A page with a way back               |
| D6   | Icon and manifest                                        | The app can be put on a home screen  |

C10 runs once, after all other tests, because nobody can sign up with the old code after it. D4 runs only on the desktop size.

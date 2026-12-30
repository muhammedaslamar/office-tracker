# Decisions

Small choices made while building, with the reason for each.

| Date       | Decision                                                        | Reason                                                                    |
| ---------- | --------------------------------------------------------------- | ------------------------------------------------------------------------- |
| 2026-12-30 | Commits use the GitHub username and its noreply address         | The repository is public, so no personal email or full name is published  |
| 2026-12-30 | Design skills are installed in `.claude/settings.json` only     | They belong to this project and do not change other projects              |
| 2026-12-30 | No connectors (Slack, Figma and others) are signed in           | The design plugin offers them, but this project does not need them        |
| 2026-12-30 | CI runs on Node 24                                              | It is a long-term support version, and Next.js 16 needs 20.9 or newer     |
| 2026-12-30 | No app code until the design is approved                        | The owner asked to check the design first                                 |
| 2026-12-30 | Times are shown as 9:41 am                                      | It is easy to read. A field being edited follows the device's own setting |
| 2026-12-30 | The first design was replaced                                   | The owner found it unprofessional. A team of agents redesigned it         |
| 2026-12-30 | "Precise product tool" direction, with ideas from the other two | It looked most like a paid product. See docs/design/README.md             |
| 2026-12-30 | Few minutes left means a quarter of the limit or less           | The bar turns amber early enough to act                                   |
| 2026-12-30 | Light theme only for now                                        | Colours are named by their job, so a dark theme can come later            |

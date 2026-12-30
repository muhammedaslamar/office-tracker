# Decisions

Small choices made while building, with the reason for each.

| Date       | Decision                                                    | Reason                                                                   |
| ---------- | ----------------------------------------------------------- | ------------------------------------------------------------------------ |
| 2026-12-30 | Commits use the GitHub username and its noreply address     | The repository is public, so no personal email or full name is published |
| 2026-12-30 | Design skills are installed in `.claude/settings.json` only | They belong to this project and do not change other projects             |
| 2026-12-30 | No connectors (Slack, Figma and others) are signed in       | The design plugin offers them, but this project does not need them       |
| 2026-12-30 | CI runs on Node 24                                          | It is a long-term support version, and Next.js 16 needs 20.9 or newer    |

# Security policy

KEV Watch is a portfolio project, but security reports are welcome.

## Reporting a vulnerability

Please report privately through GitHub: open the repository's **Security** tab and choose **Report a vulnerability**. Do not open a public issue.

Include what you found, how to reproduce it, and the impact you expect. You should get a reply within a week.

## Scope

The app has no backend: accounts and sessions live in the user's own browser. The [Security model](README.md#security-model) section of the README explains which controls are demonstrations of the pattern and what a production system would do instead. Findings that only restate those documented limits (for example, that a user can clear their own browser storage to reset the lockout) are out of scope.

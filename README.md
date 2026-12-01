# KEV Watch

[![CI](https://github.com/ramezemad/kev-watch/actions/workflows/ci.yml/badge.svg)](https://github.com/ramezemad/kev-watch/actions/workflows/ci.yml)
[![CodeQL](https://github.com/ramezemad/kev-watch/actions/workflows/codeql.yml/badge.svg)](https://github.com/ramezemad/kev-watch/actions/workflows/codeql.yml)

KEV Watch is a React and TypeScript dashboard for CISA's [Known Exploited Vulnerabilities](https://www.cisa.gov/known-exploited-vulnerabilities-catalog) (KEV) catalog: the vulnerabilities that attackers are confirmed to be exploiting right now. It shows what was added recently, which vendors and weakness types dominate, and which entries are linked to ransomware.

**Live demo: [kev-watch-two.vercel.app](https://kev-watch-two.vercel.app)**

The project is also a study in building a frontend with a security mindset: careful password handling, session expiry, brute-force protection, breached-password checks, validation of untrusted data, and a strict Content Security Policy, all covered by tests.

![Dashboard](docs/dashboard.png)

## Features

- **Live KEV data.** Summary figures, additions per month, the most affected vendors, the most common CWE weaknesses, and a searchable table with a ransomware-only filter and links to NVD.
- **Accounts with sensible security.** Salted PBKDF2 password hashes, generic login errors, account lockout, idle and absolute session timeouts.
- **Breached-password check.** New passwords are checked against Have I Been Pwned without the password or its full hash leaving the browser.
- **Hardened delivery.** Strict CSP and security headers, CI with linting, type checks, tests and a dependency audit, CodeQL scanning, and Dependabot.

## Getting started

Requires Node.js 22 (see `.nvmrc`).

```bash
git clone https://github.com/ramezemad/kev-watch.git
cd kev-watch
npm ci
npm run dev        # http://localhost:5173
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Type-check and build for production |
| `npm run preview` | Serve the build locally with the production security headers |
| `npm test` | Run tests in watch mode (`npm run test:run` for a single run) |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run the TypeScript compiler |

## Security model

KEV Watch has no backend, so accounts live in the browser. That is a demo constraint, and the design treats it honestly: the browser is never a trust boundary, so these controls show the right patterns rather than claim protection a client cannot give. The table below lists what each control does here and what a production system would do.

| Area | In this app | In production |
| --- | --- | --- |
| Password storage | PBKDF2-HMAC-SHA256 via Web Crypto, 600,000 iterations (OWASP's current guidance), 16-byte random salt per user. Parameters are stored with each hash so the cost can rise later. | Hash on the server with Argon2id or bcrypt; the client never sees hashes. |
| Password policy | NIST SP 800-63B style: 12 to 128 characters, a common-password blocklist, no username in the password, no composition rules. | Same, enforced on the server. |
| Breached passwords | Have I Been Pwned range API with k-anonymity: only the first 5 hex characters of the SHA-1 hash are sent. Fails open if the service is down. | Same check on the server, with a decision on failing open or closed. |
| Login errors | One message for an unknown user and a wrong password. Unknown users still cost one PBKDF2 run, so timing does not reveal which accounts exist. | Same. |
| Brute force | Account locks for 5 minutes after 5 failed attempts. A user can clear browser storage to reset it, which is why this belongs on a server. | Per-account and per-IP rate limiting on the server. |
| Sessions | `sessionStorage` (cleared when the tab closes) holding only a random id, the username and timestamps. Expires after 30 minutes idle or 8 hours total. | Server-side session in an `HttpOnly`, `Secure`, `SameSite` cookie, so scripts cannot read it. |
| Untrusted data | Every KEV record is validated (CVE id and date formats, field types, length caps) before use; bad records are dropped. Outbound links are built only from validated ids. React escapes all text, and a test confirms HTML in the feed renders as text. | Same, plus validation at the API boundary. |
| Browser hardening | CSP with no inline scripts or styles and `connect-src` limited to the two data sources, plus HSTS, `frame-ancestors 'none'`, `nosniff`, a referrer policy and a permissions policy (`vercel.json`). | Same. |
| Supply chain | Small dependency tree (axios was removed), `npm audit` in CI, CodeQL, Dependabot. | Same, plus lockfile review and SBOMs. |

The first version of this project stored passwords in plaintext in `localStorage`. On startup the app deletes any of those legacy records. See [SECURITY.md](SECURITY.md) for how to report a problem.

## Project structure

```
src/
  api/kev.ts                 KEV client and record validation
  auth/                      Password policy, user store, sessions, login and registration
  lib/                       Password hashing, breached-password check, safe storage helpers
  features/kev/analytics.ts  Pure functions behind the dashboard figures
  context/AuthContext.tsx    Auth state, activity tracking and session expiry
  pages/                     Login, Register, Dashboard
  components/                Navbar, Loader, Field
```

Logic sits in plain TypeScript modules, and React components stay thin, so most behaviour is tested without rendering anything.

## Testing

61 tests with Vitest and Testing Library cover password hashing, the password policy, sessions and expiry, lockout, user enumeration, the breached-password check, KEV record validation, the analytics, and the login, registration and dashboard flows end to end.

```bash
npm run test:run
```

## Design decisions

- **TypeScript in strict mode**, with `noUncheckedIndexedAccess`, so data from storage and the network is checked before use.
- **`fetch` instead of axios**: two GET requests do not justify a dependency.
- **Recharts** for charts, with animation turned off so charts render reliably and respect users who prefer less motion.
- **Plain CSS** with custom properties; one stylesheet for the app and one for the dashboard.

## Roadmap

- A small backend (Node.js and PostgreSQL) to move accounts, sessions and rate limiting server-side.
- An AI summary of new KEV entries, run on the server so no API key reaches the browser, with the feed text treated as untrusted input to resist prompt injection.
- Saved watchlists by vendor or product, with alerts when a match is added.

## Data sources

- [CISA Known Exploited Vulnerabilities catalog](https://www.cisa.gov/known-exploited-vulnerabilities-catalog), via CISA's [kev-data](https://github.com/cisagov/kev-data) GitHub mirror.
- [Have I Been Pwned: Pwned Passwords](https://haveibeenpwned.com/Passwords).

# AGENTS.md

Guide for agents working on CinemaReserve. Add a section per area as conventions
emerge — do not pad sections with content that is not established yet.

## What this project is

The website of a made-up cinema chain: Angular 20 standalone components on the
frontend, Node/Express with Sequelize on the backend, MySQL for persistence and
Nginx in front, all orchestrated with Docker Compose. The public demo in `deploy/`
is one Node process with SQLite; a write it allows is listed with its reason in
`backend/src/config/demo.js`, and everything else is refused.

Read [README.md](README.md) first — it documents the architecture and the
commands used day to day.

## Language

**Code, comments, docs and commits are English. The site speaks Polish and
English.** Every visible text lives in `frontend/src/i18n/pl.json` and `en.json`
with the same keys; `cd frontend && npm test` compares them. Data that visitors
see has a field for each language (`titlePl`, `nameEn`). An API error carries a
`code`, and the frontend translates `error.<code>`. Polish lies under `/`,
English under `/en`, and `backend/src/seo.js` reads the same dictionaries.
User-supplied data is rendered exactly as entered and never normalised.

No long dash in visible texts.

## Comments

Comments explain **why**, not what. The code already says what it does.

- Use multi-line block comments for anything that needs explaining; avoid
  trailing one-line comments tacked onto the end of a statement.
- A comment that restates the code is deleted rather than reworded.
- Document the constraint, the trade-off or the failure mode that made the code
  look the way it does — that is the part a reader cannot recover from the code.

## Accessibility

Non-negotiable, and cheap if you keep to the existing components:

- Never remove the global `:focus-visible` outline.
- Decorative icons are `aria-hidden="true"`; a meaningful icon gets a
  visually-hidden text equivalent.
- One `<h1>` per page and no skipped heading levels.
- Every page has `<header>`, `<nav>`, `<main id="main-content">` and `<footer>`,
  with a skip link as the first focusable element.
- Every form control has an associated label; errors use `role="alert"`.
- Honour `prefers-reduced-motion`.

## Docker

The container stack is the supported way to run this project end to end. Keep
`README.md` and the compose file in step: if you add a service, an environment
variable or a port, document it in the same commit.

## Bookings

Seat booking is the part that must not regress.

- A booking holds its seats for a few minutes, one `Reservation` row per seat. The
  unique `lockKey` (showing and seat) makes a second sale impossible; it is freed
  when a booking ends. Check and write inside one `inTransaction`
  (`backend/src/lib/transaction.js`), never before it.
- Prices are whole grosze and are computed in `backend/src/lib/prices.js` only.
  The frontend shows what the server answers.
- A showing takes its hall for advertisements, film and cleaning. The planner
  refuses an overlap inside the transaction that writes.
- `backend/test/booking.test.js` sells the same seat in parallel. Keep it green.

## Films and pictures

Only films that anyone may show. A film in the programme needs a poster, a wide
still, at least three more stills and a clip; a test checks it. Every file in
`frontend/public/media` has an entry in `credits.json` and a line in
[CREDITS.md](CREDITS.md). After a change of a file run `npm run media` in
`backend/`, which renews the versions in the addresses. A photograph of a real
place never pretends to be one of the made-up cinemas.

## Before finishing

- [ ] The stack boots: `docker compose -f .tools/docker/docker-compose.yml up --build`.
- [ ] Seeding produces a usable database (films, cinemas, showings, users).
- [ ] `npm test` passes in `backend/` and in `frontend/`.
- [ ] No secrets committed.
- [ ] Every visible text exists in Polish and English.

<!-- standard:start -->
## Shared rules

The same in every repository of the owner. Their source is `standard/` in [dawidolko/dawidolko](https://github.com/dawidolko/dawidolko/tree/main/standard).

- Code, file names, commits and docs are in English. Visible texts live in the language files, with the same keys in every language, where the project has them.
- A source file opens with one block comment that says what it is for. No other comments unless the reason cannot be read from the code, and then as a block.
- Never invent a number, a review, a client or a source. An unknown value stays empty.
- Never commit a secret. Keys come from the environment.
- A change that a user can see updates `README.md`, `CHANGELOG.md` and the docs in the same commit.
- Interface: WCAG 2.2 AA, no sideways scroll at 320 px, reduced motion respected. Look at real pictures before calling it done (skill `ui-review`).
- Commits are short, in the imperative, and carry no trailers of tools.
- Skills for this repository: `release`, `repo-standard`, `ui-review`.
<!-- standard:end -->

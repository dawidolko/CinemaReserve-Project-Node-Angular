# Changelog

What changed for the people who use the project. Versions follow [SemVer](https://semver.org).

## 2.0.0 (2026-12-26)

### Highlights
- A new site for a chain of five made-up cinemas, in Polish and English, with a light and a dark theme.
- Films that anybody may show, with their real posters, stills and clips: open films made with Blender and classics out of copyright.
- A booking from the seat map to a ticket with a QR code. The seats are held on the server while you choose.

### Added
- Five cinemas with 17 halls, formats and opening hours worked out from the programme. The site remembers your cinema.
- A programme for 14 days with filters by genre, format, language, age and time of day.
- Seats for two and wheelchair places, a map that can be zoomed, a proposal of the best seats, and a word when one empty seat would stay alone.
- Normal, reduced, senior and family tickets, the bar, offers that change the price, and a payment step marked as a demo.
- Booking without an account, a calendar file and a page for printing.
- My tickets with returns, the cinema club with points, and a list of films to see.
- Events, coming films, an offers page and a page with the sources of every picture and clip.
- Panel: a planner with a lane for every hall that refuses overlaps, a seat map editor, income and occupancy in charts, cinemas, offers and the bar. In the demo it can be looked at but not changed.
- Titles, descriptions and structured data in the HTML of the server, a sitemap, a manifest and an install button.
- `deploy/`: a public demo in one small container, reset to the sample data every night.
- Demo mode: a one-click sample account, no registration, and no visitor's text is stored.
- The backend can run on SQLite, and both parts have tests.
- Sign-in is limited to five tries a minute for one account. An e-mail or a password that is not text is refused.

### Changed
- A database of version 1 is brought up to date at the start or with `npm run migrate`. Make a copy first.
- With Docker the sample data is written only into an empty database, so a restart keeps your data.
- `/api/reservations` is gone. `/api/bookings` takes its place.
- The fonts are served from the project instead of Google.
- Sample accounts use example.com addresses.
- The Docker stack passes the visitor's address to the API and opens port 3000 only on this computer.
- An expired session leads to the login page.

### Fixed
- The buttons for support and accessibility stand above the summary of a booking on a phone and no longer cover it, and they stay off a printed ticket.
- Two visitors who confirmed the same seat in the same moment could both get it.
- The order and visibility of the home page sections can be saved again.
- On a phone the menu of the admin panel no longer covers the page when it opens, and no page scrolls sideways.

### Removed
- Film titles and posters of the studios.

**Live demo:** https://cinema.dawidolko.pl

**Full changelog:** https://github.com/dawidolko/CinemaReserve-Project-Node-Angular/compare/ver1.1...v2.0.0

## 1.1 (2026-12-07)

CinemaReserve adds a profile page and the shared accessibility panel, and moves to Angular 20.3.

### Highlights
- Profile page where users update their details.
- Shared accessibility panel.
- Angular upgraded to 20.3 to clear framework advisories.
- README with architecture diagrams, screenshots and a demo.

### Added
- Profile page and profile update.
- Shared accessibility panel.
- TMDB attribution notice in the footer and README.
- Architecture diagrams and screenshots from the Docker stack.

### Changed
- README unified and extended with a demo.
- The Docker Compose project has an explicit name.

### Fixed
- Angular upgraded to 20.3.
- The frontend Docker build uses `npm install`, since the lockfile is not committed.

**Live demo:** https://youtu.be/7ygXIAm0sFc (video)

**Full changelog:** https://github.com/dawidolko/CinemaReserve-Project-Node-Angular/compare/ver1.0...ver1.1

## 1.0 (2026-02-22)

First release of CinemaReserve, a full-stack cinema seat reservation app built with Node.js, Angular, MySQL and Docker.

### Highlights
- Seat selection for screenings.
- Registration and sign-in.
- My Reservations view.

### Added
- Seat Select, Register and My Reservations components.
- Node.js backend with MySQL, run with Docker.

**Live demo:** https://youtu.be/7ygXIAm0sFc (video)

**Full changelog:** https://github.com/dawidolko/CinemaReserve-Project-Node-Angular/commits/ver1.0

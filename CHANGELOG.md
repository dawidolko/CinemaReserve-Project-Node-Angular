# Changelog

What changed for the people who use the project. Versions follow [SemVer](https://semver.org).

## Unreleased

### Added
- `deploy/`: a public demo in one small container, reset to the sample data every night.
- A shared link of the demo shows a picture of the films above a band with the logo, the name and the address.
- Demo mode: a one-click sample account, no registration, and no visitor's text is stored.
- The backend can run on SQLite, and it has tests.
- Sign-in is limited to five tries a minute for one account. An e-mail or a password that is not text is refused.

### Changed
- The font is served from the project instead of Google, and trailers play from youtube-nocookie.com.
- Sample accounts use example.com addresses.
- The Docker stack passes the visitor's address to the API and opens port 3000 only on this computer.
- Lighter grey and red texts, dark numbers on selected and VIP seats, names for the menu and the seats in screen readers, and a skip link.
- An expired session leads to the login page.

### Fixed
- Two visitors who confirmed the same seat in the same moment could both get it. A booking is now saved whole or not at all.
- The order and visibility of the home page sections can be saved again.
- On a phone the menu of the admin panel no longer covers the page when it opens.
- The seat map no longer makes the whole page scroll sideways on a phone.
- A trailer that YouTube no longer has is gone.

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

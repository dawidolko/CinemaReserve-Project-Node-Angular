# Changelog

What changed for the people who use the project. Versions follow [SemVer](https://semver.org).

## Unreleased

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

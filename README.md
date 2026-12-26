<p align="center">
  <a href="https://cinema.dawidolko.pl/"><img src="docs/readme/share-banner.jpg" alt="CinemaReserve: the home page of a made-up cinema chain with a film still, the times of today and the address cinema.dawidolko.pl" width="100%"></a>
</p>

# CinemaReserve

> **The website of a cinema chain** - pick a cinema and a time, hold the seats, add popcorn, get a ticket with a QR code

**CinemaReserve** is what a visitor of a big cinema chain expects, rebuilt from the start: a network of five made-up cinemas, a programme for fourteen days, a booking that holds the seats on the server while you choose, offers that change the price, tickets you can return, a club with points, and a panel where the staff plan the halls. The site speaks Polish and English and has a light and a dark theme.

The films are real and may be shown by anybody: open films made with Blender and classics that are out of copyright, with their own posters, stills and clips. The cinemas, prices and customers are sample data.

The project demonstrates **Angular 20** with standalone components and signals, a **Node.js / Express** REST API on **Sequelize**, **MySQL 8** in the ordinary installation and **SQLite** in the public demo, JWT sign-in, and pages whose texts and structured data are in the HTML the server sends.

![Angular](https://img.shields.io/badge/Angular-20-DD0031?logo=angular&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=nodedotjs&logoColor=white)
![Sequelize](https://img.shields.io/badge/Sequelize-ORM-52B0E7?logo=sequelize&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?logo=mysql&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-3-06B6D4?logo=tailwindcss&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green)

**[Live demo](https://cinema.dawidolko.pl)** · [Screenshots](#screenshots) · [Getting started](#getting-started)

## Features

### Public Pages

- **Home**: a film with its times of today in your cinema, bookable at once, the programme of the day, films with clips, classics, events, coming films, offers and the five cinemas
- **Programme**: your cinema, a strip of 14 days, filters for genre, format, language, age and time of day, and time buttons grouped by format; past times are off, nearly full and sold out ones are marked
- **Film**: a clip that plays on the page, stills, facts, and the times in your cinema first and the others after it
- **Coming soon, events, offers**: films to put on your list, a series, an evening of open films and school mornings, and offers that count themselves in while you book
- **Cinemas**: opening hours worked out from the programme, halls with their size and formats, and the programme of the day

### Booking

- **Seats**: a map of the hall with aisles, VIP seats, seats for two and wheelchair places; it can be zoomed on a phone, proposes the best seats and explains kindly why one empty seat should not stay alone
- **Held for you**: the seats are kept on the server for 8 minutes with a visible clock, and one seat can never be sold twice
- **Tickets, bar, summary**: normal, reduced, senior and family tickets, snacks and sets, one offer, and a payment step that is marked as a demo and asks for no card
- **Ticket**: a QR code made in the browser, a calendar file and a page for printing
- **My tickets**: upcoming and past ones, a return up to 60 minutes before the start, the points of the cinema club and the films you want to see

### Admin Panel

- **Dashboard**: income by day, occupancy by day and hour, and tables by film and cinema, counted from the bookings
- **Planner**: the day of a cinema as a timeline with a lane for every hall; a showing that would overlap with another one, its advertisements and the cleaning is refused
- **Halls**: an editor that paints the seats, aisles and special places
- **Films, cinemas, offers, bar**: add, change, switch off
- **Bookings and accounts**: filters by state and day, roles
- **Site texts and home page order**: in both languages
- In the public demo the panel can be opened with one click and looked at; every change is refused by the server

### Across the App

- **Two languages**: Polish under `/`, English under `/en`, with equal dictionaries checked by a test
- **Two themes**, a layout from 320 px up, WCAG 2.2 AA as the target, reduced motion respected
- **Search engines**: titles, descriptions, canonical and hreflang links, a sitemap and JSON-LD (`Movie`, `ScreeningEvent`, `MovieTheater`) in the HTML of the server
- **An app**: a manifest and an install button in the footer
- **Nothing from outside**: fonts, pictures and clips are served from the project, and nobody is tracked

## Screenshots

| Home | Programme |
|---|---|
| [<img src="docs/screenshots/home.webp" alt="Home page: a wide film still, the title, a button for the clip and the times of today on a sheet of pink ticket paper"/>](docs/screenshots/home.webp) | [<img src="docs/screenshots/programme.webp" alt="Programme of one cinema: a strip of days, filters, and films in rows with posters and time buttons"/>](docs/screenshots/programme.webp) |

| Film | Seats |
|---|---|
| [<img src="docs/screenshots/movie-detail.webp" alt="Page of the film Sintel with its poster, facts and the times in five cinemas, each in its own colour"/>](docs/screenshots/movie-detail.webp) | [<img src="docs/screenshots/seat-selection.webp" alt="Map of a hall with VIP seats, seats for two and wheelchair places, two chosen seats and the price beside it"/>](docs/screenshots/seat-selection.webp) |

| Ticket | My tickets in the dark theme |
|---|---|
| [<img src="docs/screenshots/ticket.webp" alt="Paid ticket with a QR code, the hall, the seats and buttons for the calendar and printing"/>](docs/screenshots/ticket.webp) | [<img src="docs/screenshots/my-reservations.webp" alt="Upcoming tickets with film stills and the points of the cinema club in the dark theme"/>](docs/screenshots/my-reservations.webp) |

| Panel: numbers | Panel: planner |
|---|---|
| [<img src="docs/screenshots/admin-dashboard.webp" alt="Dashboard with the income of the week, columns for every day and hour, and tables by film and cinema"/>](docs/screenshots/admin-dashboard.webp) | [<img src="docs/screenshots/admin-planner.webp" alt="Timeline of one day with a lane for every hall and blocks with stills for the showings"/>](docs/screenshots/admin-planner.webp) |

> Taken from the running application with its sample data. The films are real, the cinemas, prices and customers are made up.

## Architecture

### Application Layer

![Application Layer](docs/diagrams/app-layer.svg)

### Application Architecture

![Application Architecture](docs/diagrams/architecture.svg)

Request flow at a glance:

```
Browser → Nginx (port 80)
            ├── Static files (Angular SPA)
            └── /api/* → Express (port 3000) → MySQL (port 3306)
```

The public demo is one Node process: Express sends the pages, the media and the API, and SQLite is a file in memory. See [deploy/README.md](deploy/README.md).

## Modules / Services

| Service | Description | Stack |
|---|---|---|
| `cinema-frontend` | Angular SPA built to static assets, served by Nginx which also proxies `/api/*` | Angular 20, Tailwind CSS 3, Nginx |
| `cinema-backend` | REST API: programme, held seats, bookings, prices, offers, reports and the panel | Node.js, Express 4, Sequelize 6 |
| `cinema-db` | Relational store with a health-checked startup gate | MySQL 8.0 |

## Demo

The site runs at [cinema.dawidolko.pl](https://cinema.dawidolko.pl): seats can be booked, the panel can be looked at, and the data is reset every night. The video shows version 1, before the site was rebuilt.

[![Watch the demo on YouTube](https://img.youtube.com/vi/7ygXIAm0sFc/hqdefault.jpg)](https://youtu.be/7ygXIAm0sFc)

## Technology Stack

### Frontend

- **Angular 20**: standalone components, signals, lazy routes
- **TypeScript 5.8**
- **Tailwind CSS 3**: utilities on top of the project's own colours
- **uqr**: the QR code of a ticket, made in the browser

### Backend

- **Node.js** with **Express 4**
- **Sequelize 6** ORM over **mysql2**, or **sqlite3** without a database server
- **express-rate-limit**: limits for signing in and booking
- Node's own test runner
- **jsonwebtoken**: JWT issuing and verification
- **bcryptjs**: password hashing
- **cors**, **dotenv**: CORS handling and environment configuration
- **nodemon**: development auto-reload

### Infrastructure

- **MySQL 8.0**: relational database with a Docker healthcheck
- **Docker** & **Docker Compose**: multi-service orchestration
- **Nginx**: static asset serving and API reverse proxy

## Getting Started

### Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed and running
- For local development without Docker: **Node.js 18+** and a running **MySQL 8** instance

### 1. Clone the Repository

```bash
git clone https://github.com/dawidolko/CinemaReserve-Project-Node-Angular.git
cd CinemaReserve-Project-Node-Angular
```

### 2. Install Dependencies

Docker installs everything during the image build. For a local setup:

```bash
cd backend && npm install
cd ../frontend && npm install
```

### 3. Run

With Docker Compose (recommended):

```bash
docker compose -f .tools/docker/docker-compose.yml up --build
```

The app is available at **http://localhost** (port 80). The API is exposed on **http://localhost:3000** and MySQL on **3307**.

> See [.tools/docker/README.md](.tools/docker/README.md) for detailed Docker setup instructions.

Running locally without Docker:

```bash
# Terminal 1: backend
cd backend
npm install
npm run seed    # seed the database (requires MySQL running)
npm start       # http://localhost:3000

# Terminal 2: frontend
cd frontend
npm install
npx ng serve    # http://localhost:4200
```

Backend environment variables: `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `JWT_SECRET`, `PORT`. With `DB_DIALECT=sqlite` and `DB_STORAGE=<file>` the backend runs without MySQL.

Tests: `npm test` in `backend/` (SQLite, nothing to install or start) and in `frontend/` (the two dictionaries).

### Moving From Version 1

Make a copy of the database, then start the new version. The server adds the missing tables and columns itself, or run `npm run migrate` in `backend/`. Your films, halls, showings, accounts and reservations stay: the halls go to a first cinema called CinemaReserve, and every old reservation becomes a booking. Rename the cinema, set its city and address and give the films their pictures in the panel. Nothing is deleted, and the step may run again.

With Docker the sample data is written only when the database is empty.

The public demo, one small container with SQLite that is reset every night, is described in [deploy/README.md](deploy/README.md).

### Seed Accounts

| Email | Password | Role |
|-------|----------|------|
| admin@example.com | Admin123! | Admin |
| manager@example.com | Manager123! | Admin |
| jan.wisniewski@example.com | User123! | User |

## API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register`, `/api/auth/login` | - | Register, log in, returns JWT |
| GET, PUT | `/api/auth/me`, `/api/auth/profile` | User | The account |
| GET | `/api/cinemas`, `/api/cinemas/:slug` | - | The network, one cinema with halls and hours |
| GET | `/api/cinemas/:slug/programme` | - | The films and times of a day |
| GET | `/api/movies`, `/api/movies/:slug` | - | Films, one film with its times |
| GET | `/api/events`, `/api/events/:slug` | - | Special showings |
| GET | `/api/offers`, `/api/bar`, `/api/rules` | - | Offers, the bar, prices and limits |
| GET | `/api/screenings/:id` | - | A showing with its hall and taken seats |
| POST | `/api/bookings` | - | Hold seats |
| GET, PUT, DELETE | `/api/bookings/:code` | Code | Read, choose tickets, bar and offer, give the seats back |
| POST | `/api/bookings/:code/pay`, `/cancel` | Code | Demo payment, return |
| GET | `/api/bookings/:code/calendar.ics` | Code | Calendar file |
| GET | `/api/bookings/my` | User | Tickets and points of the club |
| GET, PUT, DELETE | `/api/watchlist`, `/api/watchlist/:movieId` | User | Films to see |
| GET | `/api/content`, `/api/content/sections` | - | Texts and order of the home page |
| GET, POST | `/api/demo`, `/api/demo/login`, `/api/demo/panel` | - | One-click accounts, only in the demo |
| POST, PUT, DELETE | `/api/movies`, `/api/cinemas`, `/api/screenings`, `/api/halls`, `/api/offers`, `/api/bar` | Admin | Manage the data |
| PUT | `/api/content/:key`, `/api/content/sections` | Admin | Texts and order of the home page |
| GET | `/api/admin/stats`, `/report`, `/planner`, `/reservations`, `/users` | Admin | Numbers and lists of the panel |
| PUT | `/api/admin/users/:id/role` | Admin | Change user role |

A code is a random word of 17 characters that only the buyer gets. A booking of an account also needs that account.

## Seed Data

Running `npm run seed` (also executed for the Docker setup when the database is empty) deletes what is there and writes:

- **24 films** with posters, stills and clips, see [CREDITS.md](CREDITS.md)
- **5 made-up cinemas** with **17 halls** in Warszawa, Kraków, Gdańsk, Wrocław and Rzeszów
- a programme for the past week and the coming two, with sold tickets for the charts
- **12 users** (2 admins, 10 customers), 5 offers, 9 things at the bar and 3 events
- the texts and the order of the home page

## Styling

Every cinema prints its tickets on paper of its own colour, and that paper is the only accent of the interface: pink in Warszawa, yellow in Kraków, blue in Gdańsk, green in Wrocław, orange in Rzeszów. The rest is black print on white, or white on graphite in the dark theme.

- Colours are CSS variables in `styles.scss` (`--ground`, `--ink`, `--paper`, `--print` and a few more), used through Tailwind
- Typefaces: Special Gothic Expanded One and Special Gothic, served from the project
- `.btn`, `.stub` (a time as a torn ticket), `.ticket`, `.chip`, `.table` and `.field` are the shared classes

## Project Structure

```
CinemaReserve-Project-Node-Angular/
├── 📁 .tools/docker/
│   ├── 🐳 docker-compose.yml      # Orchestrates all services
│   ├── 🐳 Dockerfile.backend      # Node.js Express container
│   ├── 🐳 Dockerfile.frontend     # Angular build → Nginx container
│   ├── ⚙️ nginx.conf              # Nginx reverse proxy config
│   └── 📖 README.md               # Docker setup instructions
├── 📁 backend/
│   ├── src/
│   │   ├── config/                # Database, the rules of the public demo
│   │   ├── lib/                   # Prices, bookings, programme, seats, reports
│   │   ├── middleware/            # Sign-in, request limits, demo, pages
│   │   ├── models/                # Cinema, Hall, Seat, Movie, Screening, Booking, ...
│   │   ├── routes/                # One file for each part of the API
│   │   ├── seeders/               # Sample data
│   │   ├── migrate.js             # Brings an older database up to date
│   │   ├── seo.js                 # Titles, JSON-LD and the sitemap
│   │   └── server.js              # Server entry point
│   ├── test/                      # Prices, holds, double booking, demo, migration
│   └── 📦 package.json
├── 📁 deploy/                     # The public demo in one container
├── 📁 frontend/
│   ├── public/media/              # Films and photographs with credits.json
│   ├── src/
│   │   ├── app/
│   │   │   ├── core/              # Services, guards, languages
│   │   │   ├── shared/components/ # Navbar, seat map, selects, player
│   │   │   └── pages/             # Public pages, booking/*, admin/*
│   │   ├── i18n/                  # pl.json, en.json
│   │   ├── 🎨 styles.scss         # Colours, type and shared classes
│   │   └── index.html
│   ├── test/                      # The dictionaries have equal keys
│   └── 📦 package.json
├── 📁 docs/                       # Diagrams, screenshots
└── 📖 README.md                   # Project documentation
```

## Accessibility

An accessibility panel in the corner of every page changes text size, contrast, font and motion, and remembers the choice on the device. It sits on top of the markup and does not replace accessible markup.

## Support

If CinemaReserve was useful to you, you can support further work through [GitHub Sponsors](https://github.com/sponsors/dawidolko) or [Buy Coffee](https://buycoffee.to/dawidolko).

## License

[MIT](LICENSE) © [Dawid Olko](https://dawidolko.pl). The MIT licence covers the project's code only. Films, photographs and typefaces keep their own licences, see [CREDITS.md](CREDITS.md).

## Author

**Dawid Olko**, Fullstack / AI Developer

[Website](https://dawidolko.pl) · [Portfolio](https://olkodawid.dawidolko.pl) · [CV](https://cv.dawidolko.pl) · [LinkedIn](https://www.linkedin.com/in/dawidolko/) · [GitHub](https://github.com/dawidolko)

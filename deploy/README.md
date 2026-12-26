# The public demo

`cinema.dawidolko.pl` runs from this folder: one Node process of at most 160 MB that serves the API and the built Angular app, with one SQLite file in memory. The file is built from the seeder at every start. The process ends itself at 02:00 UTC and Docker starts it again, so there is no database server, no volume and nothing to back up.

| File | What it is |
| --- | --- |
| `Dockerfile`, `Dockerfile.dockerignore` | The image, built on the server |
| `compose.yaml`, `.env.example` | Project `demo-cinema`, no published port, the network of the shared nginx |
| `demo.env.example`, `init-env.sh` | The settings, with a token secret and an administrator password made on the server |
| `release.sh` | Builds a commit, starts it, checks two pages and goes back when they do not answer |
| `cinema.dawidolko.pl.conf` | The server block for the shared nginx |

## First start

On the server, in a clone of this repository:

```bash
sudo deploy/init-env.sh
sudo deploy/release.sh main
```

Then point the DNS name at the server, add it to the certificate, copy `cinema.dawidolko.pl.conf` to the sites of the shared nginx, test the configuration and reload it.

```bash
curl -sI https://cinema.dawidolko.pl/ | grep -iE '^HTTP|x-robots-tag|content-security-policy'
```

The Angular build needs about 1.5 GB of memory for a minute; `release.sh` refuses when less than 1.8 GB is free.

## A new version

```bash
sudo git fetch origin
sudo deploy/release.sh origin/main
```

## What the demo does differently

`DEMO_MODE=true` turns on `backend/src/middleware/demo.js` (settings in `backend/src/config/demo.js`):

- Registration is off. One button on the login page signs in as a sample customer.
- Only the writes named in `config/demo.js` pass, each with its reason: signing in, the steps of a booking, and the list of films to see. They take ids and words from fixed lists. Profile data and every change in the panel are refused, so no text of a visitor is stored.
- A second button opens the panel for looking. Its token reads the panel and changes nothing (`look` in `backend/src/middleware/auth.js`), and it sees only the sample customers.
- `SITE_URL` in `compose.yaml` is the address in canonical links, the sitemap and structured data.
- Search engines are kept out until `DEMO_INDEX=true`.

The administrators are the first two accounts in `backend/src/seeders/seed.js`; their password on the server is `DEMO_ADMIN_PASSWORD` in `/etc/demos/cinema.env`, readable by root only.

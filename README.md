# Kappiness Online

The website where people book an online session with a Kappiness psychologist. Clients choose a psychologist,
pick a time, pay by UPI and join on Google Meet.

**Status:** in development. It runs on a developer's computer with sample psychologists, and is not ready for
real clients.

## How a booking works

1. A client listens to voice intros, chooses a psychologist and picks a time.
2. They log in or create an account. The time is held for 20 minutes.
3. They pay by UPI and upload a screenshot of the payment.
4. The Kappiness team checks that the money arrived and confirms it.
5. The client gets a receipt and the Google Meet link. The psychologist sees the session on their page, and in
   Google Calendar if it is connected.

WhatsApp messages with the link go out when a booking is confirmed and before the session. Until WhatsApp is
connected, the team sends each prepared message by hand.

## Run it

You need [Node.js](https://nodejs.org) 22.9 or later.

```bash
git clone -b aavani https://github.com/Kappiness111/Kappiness-Online.git
cd Kappiness-Online
npm install
npm run dev
```

Open http://localhost:3000. The first start creates a database on your computer and adds the sample
psychologists, so there is nothing else to set up. Sample logins are in
[docs/setup.md](docs/setup.md#sample-logins-development).

If you clone into a folder that OneDrive or Dropbox syncs, read the
[database notes](docs/setup.md#database) first.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Runs the site and backend together |
| `npm test` | Tests the booking, payment and account rules |
| `npm run lint` | Checks the code for mistakes |
| `npm run build` | Makes the production version |
| `npm run db` | Creates or updates the database tables |
| `npm run db -- team <email> <name>` | Adds a payments team login |
| `npm run db -- password <email>` | Sets a new password for anyone |
| `npm run db -- move` | Copies this computer's records to an empty hosted database |

Stop the site before using a `db` command on the local database.

## Where things are

| Folder | What is in it |
|---|---|
| `app/` | Pages, and the backend's address in `app/api/mock` |
| `components/` | The parts pages are made of |
| `lib/mock/` | Booking rules, accounts and sample psychologists. The name is left from an early stand-in: this is the real backend |
| `lib/server/` | Database, Google Calendar and WhatsApp connections |
| `db/` | Database tables |
| `tests/` | Tests |
| `docs/` | Guides |

Built with Next.js 16, React 19, Tailwind CSS 4 and Postgres. This version of Next.js differs from older ones, so
read [AGENTS.md](AGENTS.md) before changing code.

## Guides

- [Setup](docs/setup.md): database, UPI, Google Calendar, WhatsApp, and what to do before launch
- [API contract](docs/api-contract.md): every backend address, and decisions the team still has to make
- [Page map](docs/page-map.md): every page, who can see it, and what is not built yet

## Working on it

- Use your own branch and open a small pull request. Someone else reviews it before it is merged.
- Keep passwords and keys in `.env.local`. Git ignores that file: never commit it or send it to anyone.
- Use made-up people while developing, never real client details.
- Never edit a file in `db/` that has already run. Add a new numbered one.

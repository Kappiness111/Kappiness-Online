# Setting up the database, payments, Google and WhatsApp

Everything works without these settings, with a manual step in place of each one. Put them in
`.env.local` in the project folder, then restart the server. That file is ignored by git: never commit it.

    # Database. Leave both empty to use the one on this computer.
    DATABASE_URL=                # the Postgres connection string
    DATABASE_CA_FILE=            # path to that server's certificate file
    KAPPINESS_DATA_DIR=          # where the local database is kept, normally .data

    # Payments
    KAPPINESS_UPI_ID=            # the UPI ID clients pay. The QR code is made from it.
    KAPPINESS_PAY_LINK=          # optional: a upilink.org page, shown as an extra button

    # Google Calendar and Meet
    GOOGLE_CLIENT_ID=
    GOOGLE_CLIENT_SECRET=

    # WhatsApp Cloud API
    WHATSAPP_TOKEN=              # a permanent system-user token, not the 24-hour test one
    WHATSAPP_PHONE_NUMBER_ID=

    # Server
    SITE_URL=http://localhost:3000   # the public address, used in links and by Google
    CRON_SECRET=                     # lets a scheduler call the reminder address
    DEMO_PASSWORD=                   # password for the sample staff logins

## Database

Accounts, psychologists, bookings, payment screenshots and messages are in Postgres. The tables are in
`db/001_booking.sql`. To change them, add `db/002_....sql`: never edit a file that has already run.

**On this computer** there is nothing to install or start. `npm run dev` creates the database in
`.data/postgres` with sample psychologists. Only one program can open it at a time. If the project is in a
folder that OneDrive or Dropbox syncs, point `KAPPINESS_DATA_DIR` somewhere outside it, because syncing can
damage a database that is in use.

**On Supabase** (or any Postgres server):

1. Copy the connection string from Connect, Session pooler, into `DATABASE_URL`. It contains the database password.
2. Set `DATABASE_CA_FILE=db/supabase-ca.crt`. That is Supabase's public certificate, not a secret.
3. Run `npm run db`. It creates a separate schema, `kappi`, and does not touch the tables in `public`.
   Keep `kappi` out of the API's exposed schemas.
4. To bring the records from this computer, stop the site and run `npm run db -- move`. Otherwise run `npm run db -- team <email> <name>` to add the payments desk. It prints the password once.

No sample people are added to a shared database unless `DEMO_PASSWORD` is set. Real psychologists are rows in
`kappi.psychologists`, each with a login in `kappi.users`. There is no screen for adding them yet.

If someone forgets their password, run `npm run db -- password <email>`.

To run the booking tests on a Postgres server on this computer, set `TEST_DATABASE_URL`. They erase that database.

## Google Calendar

1. In Google Cloud, create a project and turn on the Google Calendar API.
2. Set up the consent screen with the scope `.../auth/calendar.events`. While it is in testing, add each
   psychologist's Google address as a test user. In testing, Google ends each connection after 7 days, so publish the app before launch.
3. Create an OAuth client of type Web. Its redirect address is `SITE_URL` + `/api/mock/google/callback`.
4. Each psychologist opens `/portal` and presses Connect Google Calendar once.

Confirming a payment then adds the event and its Meet link. Failed attempts are retried every two minutes.

## Without Google keys

Each psychologist saves one Google Meet room on `/portal`, or the team saves it for them on `/team`. Every
session then gets that link the moment its payment is confirmed. The same link serves all of that
psychologist's clients, so they must let people in one at a time from Meet's waiting screen.

## WhatsApp

Meta only allows a business to start a chat with a message template it has approved. Create these four, in
English, category Utility. `{{1}}` is the date and time, `{{2}}` is the link.

| Name | Suggested text |
|---|---|
| `session_booked` | Your Kappiness session is booked for {{1}}. Join here: {{2}} when it's time. |
| `session_link` | Here is the Google Meet link for your Kappiness session on {{1}}: {{2}} when it's time. |
| `session_in_an_hour` | Your Kappiness session is soon: {{1}}. Join here: {{2}} when it's time. |
| `session_starting` | Your Kappiness session ({{1}}) is starting now. Join here: {{2}} and take your time. |

The server checks for due reminders every 30 seconds while it is running. On hosting that sleeps between
visits, have a scheduler call `POST /api/mock/cron/reminders` every minute with the header
`Authorization: Bearer <CRON_SECRET>`.

## Sample logins (development)

Password `kappiness-demo`, unless `DEMO_PASSWORD` is set. Emails are the first name of each sample psychologist,
such as `devika@kappiness.test`, and `team@kappiness.test` for the payments desk.

## Before real clients use this

- Move to a hosted database with backups. The one on this computer has none.
- Replace the sample psychologists, and don't set `DEMO_PASSWORD`.
- Decide how long payment screenshots and session notes are kept, and publish a privacy policy.
- Let people reset their own password, which needs an email or WhatsApp sender.

A production server refuses to run without `DATABASE_URL`, unless `ENABLE_MOCK_API=true` is set for testing.

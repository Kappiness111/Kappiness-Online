# API contract

For Aswathy and Sariga to review. The backend follows this document and keeps everything in Postgres: rules in
`lib/mock/backend.js`, accounts in `lib/mock/accounts.js`, tables in `db/`, tests in `tests/booking.test.js`.
The addresses still start with `/api/mock` from when it was a stand-in. Changing that also means changing
`NEXT_PUBLIC_API_BASE` and the redirect address registered with Google.

## Rules

- Times are UTC ISO strings. The screens show them in Asia/Kolkata.
- Every success response includes `serverTime`. Countdowns use it, never the device clock.
- Errors look like `{ "error": { "code", "message", "fields?" } }`. `message` is shown to people.
- Login is an HttpOnly, SameSite=Lax cookie. The server checks role and ownership on every call.
- Another person's booking returns 404, the same as one that doesn't exist.

## Endpoints

| Method and path | Who | Returns |
|---|---|---|
| `GET /me` | Anyone | `{ user }` or `{ user: null }` |
| `POST /auth/signup` `{ name, email, phone, password }` | Anyone | `{ user }`. Always creates a client |
| `POST /auth/login`, `POST /auth/logout` | Anyone | `{ user }`. 401 `wrong_login`, 429 `too_many_tries` |
| `GET /psychologists?q&type&concern&language&maxFee&sort` | Anyone | `{ items }` |
| `GET /psychologists/:slug` and `/availability` | Anyone | `{ psychologist }`, `{ timeZone, days }` |
| `POST /bookings` `{ psychologistSlug, startsAt, phone, concern?, note?, consent }` | Client | `{ booking }`. 409 `slot_unavailable` or `too_many_open`, 422 `invalid`. Repeating it returns your own hold |
| `GET /bookings`, `GET /bookings/:id` | Its client | `{ items }`, `{ booking }` |
| `POST /bookings/:id/proof` (form: `screenshot`) | Its client | `{ booking }`. 422 `invalid` |
| `GET /team` | Team | `{ review, stuck, confirmed, messages, receivedTodayInr, whatsappConnected, rooms }` |
| `POST /rooms` `{ url, slug? }` | Psychologist, team | `{ room }`. `slug` is for the team |
| `GET /proofs/:bookingId` | Team | The screenshot |
| `POST /team/:id/approve`, `/reject` `{ reason }` | Team | `{ booking }`. 409 `already_done` |
| `POST /team/:messageId/sent` | Team | `{}` |
| `GET /portal` | Psychologist | `{ profile, calendar, items }`, own confirmed sessions only |
| `POST /portal/:id/meet` `{ url }`, `POST /portal/disconnect` | Psychologist | `{ booking }`, `{}` |
| `GET /google/connect`, `/google/callback` | Psychologist | Redirects |
| `POST /cron/reminders` | Scheduler | `{}` |

## Booking statuses

| Status | Meaning |
|---|---|
| `pending_payment` | Slot held until `holdExpiresAt` |
| `payment_review` | Screenshot sent. Slot stays held until the team decides |
| `confirmed` | The team found the money. Receipt, calendar event and messages follow |
| `expired` | Hold ended without payment details. They can still be sent |
| `paid_slot_lost` | The money arrived but the time could not be kept. Staff must act |

A screenshot never confirms a booking. UPI and upilink.org don't tell a website that money arrived. Only a payment
gateway, such as Razorpay, can remove the manual check.

## To decide as a team

1. Hold length (20 minutes), session length (50) and minimum notice (60, so there is time to check a payment).
2. Who checks payments, and at what hours.
3. Refunds for `paid_slot_lost`, and cancellation and rescheduling. None of these are built.
4. Whether the real backend keeps manual UPI or moves to Razorpay as in the original plan.
5. Which hosted database to use, how long to keep screenshots, and self-service password reset.
6. Aswathy's Supabase tables use Supabase logins. This backend keeps its own accounts in a separate schema, so the two
   need to be joined or one of them chosen.

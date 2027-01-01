# Page map

| Page | Route | Who |
|---|---|---|
| Home, directory, profile | `/`, `/psychologists`, `/psychologists/[slug]` | Anyone |
| About, Services, Contact | `/about`, `/services`, `/contact` | Anyone |
| Log in, create account | `/login`, `/signup` (`?next=` returns to a page on this site) | Anyone |
| Book | `/book/[slug]?at=<UTC time>` | Client |
| Payment, status, receipt, Meet link | `/booking/[id]` | Its client |
| My sessions | `/dashboard` | Client |
| Psychologist's day and calendar | `/portal` | Psychologist |
| Payments desk and WhatsApp messages | `/team` | Kappiness team |

Not built: cancelling and rescheduling, password reset, editing a psychologist's profile and hours, session notes.

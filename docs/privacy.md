# Privacy (LGPD)

The register of what the sites do with personal data, the routines that keep it true, and what to do in an incident.
The visitors' version is the privacy page (`content/pages/privacy/`): change both together. This is not legal advice;
the legal bases and the transfer abroad are worth one review by a lawyer.

The controller is Fabio Souza, a natural person: under ANPD Resolution 2/2022 (small processing agents) no data
protection officer is required, only a channel, which is contact@fabiohcsouza.dev. No sensitive data, nothing aimed at
minors, no automated decisions.

## Register

Updated on 2026-12-21.

| Activity | Data | Legal basis | Where | Kept |
| --- | --- | --- | --- | --- |
| Contact | subject, name, e-mail, phone (optional), message, language | legitimate interest in answering; or steps before a contract the person asked about | SQLite (portfolio) and the owner's mailbox, on the Contabo VPS (Germany) | 2 years |
| Newsletter | e-mail, language, subscribed and confirmed dates, posts sent | consent (double opt-in; `confirmed_at` is the record) | SQLite (blog), Contabo VPS | until unsubscribed; 7 days if never confirmed |
| Abuse protection | IP | legitimate interest (keeping the site up) | SQLite counters and process memory; Cloudflare | about a day in SQLite; two minutes in memory |
| Bot check (Turnstile) | IP, browser signals | legitimate interest | Cloudflare (United States) | Cloudflare's policy |
| Visit counts (Web Analytics) | page views, no cookie, no identifier | legitimate interest | Cloudflare (United States) | Cloudflare's policy |
| Browser tools (blog posts) | what is typed or pasted into a tool | none: processed in the browser, never sent | the visitor's browser only | the visit |
| Preferences | `theme` cookie; liked posts (localStorage); logo typed (sessionStorage) | needed for what the visitor chose | the visitor's browser only | 1 year / until cleared / the visit |

Processors: Contabo (hosting) and Cloudflare (delivery, Turnstile, analytics). Both are outside Brazil, so this is an
international transfer (LGPD art. 33); check that each one's data processing terms cover it.

## Routines

| When | What |
| --- | --- |
| daily, automatic | `purge`: contact messages after 2 years, unconfirmed addresses after 7 days, expired rate-limit counters |
| monthly, by hand | delete the contact e-mails older than 2 years from the mailbox the messages go to (`OWNER_EMAIL`) |
| backups | keep the database copies for 30 days at most, so a deleted person doesn't live on in an old copy |
| a person asks for their data | `portfolio export <email>` and `blog export <email>` ([deploy](deploy.md#daily-use)), and search the mailbox; answer within 15 days |
| a person asks to be deleted | `portfolio forget <email>`, `blog forget <email>`, and delete their e-mails from the mailbox; answer within 15 days |

## Incident

An incident is anyone else reading or changing the data: the server, the databases, a backup, the mailbox, or a leaked
`SECRET_KEY` or SMTP password.

1. Stop it: take the sites down (`MAINTENANCE=true`, or `docker compose stop`), change the passwords involved, and
   rotate `SECRET_KEY` (the links in e-mails already sent stop working; subscribers stay).
2. Write down what happened, when it was noticed, which data and how many people. Keep this record for 5 years, even
   when nothing is reported.
3. If it can cause relevant risk or harm to people, tell the ANPD (through its website) and the people affected
   (by e-mail) within 3 working days of knowing it (Resolution 15/2024; small agents get double the time). Say what
   happened, which data, what was done and how to reach me.
4. Fix the cause before bringing the sites back.

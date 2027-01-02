# WinterCare Relay
*Care without surveillance. Support before it becomes urgent.*

## Problem and solution
Families want to know an elderly parent is okay without tracking them. WinterCare Relay uses simple, consent-based check-ins and a staged follow-up when one is missed.

## Features and roles
- **Parent:** I’m okay, I need help, one 15-minute postponement per cycle, check-in times, winter reminders, sharing consent, mood, larger text, read aloud (browser speech).
- **Family:** status, alerts (acknowledge, contacted, resolve), history, timeline, settings, contacts, reset, mood and 7-day check-in summary (starts with fictional demo history).

Also: family notes to the parent, a daily routine checklist and a CSV activity report.

Also: planned calls and visits, high-contrast mode and browser reminder pop-ups (only while the app is open).

Also: the parent can follow a help request’s status and cancel it.

## Care Relay workflow
Due → overdue → follow-up reminder (after one grace period) → family alert (after a second). A parent check-in closes missed alerts; help alerts stay until the family resolves them. With sharing off, no missed alert is created and family check-in details are hidden.

## Run it (Windows, Node.js 20+)
    npm install
    npm run dev
Open the address printed in the terminal. `npm test` checks the relay rules; `npm run build` makes a production build.

## Demo
1. In Family, press **Advance stage** three times.
2. Acknowledge, record contact, then resolve.
3. In Parent, press **I need help** and see the alert in Family.

## Stack and architecture
React, Vite, JavaScript, CSS, Lucide. `src/relay.js` holds pure workflow rules; `App.jsx` holds state and persistence; `Parent.jsx`, `Family.jsx`, `ui.jsx` render it.

## Implemented and simulated
- **Implemented:** workflow rules, timer-based stages while the app is open (catches up on reopening), localStorage persistence.
- **Simulated:** Advance stage, family alerts and reminders (on screen only).
- **Not present:** SMS, email, background push, backend, accounts.

## Limitations
One parent, one browser. Parent and Family are a view switch, not secured logins, so consent is a demonstration and not access control. The name Meera and all contacts are fictional.

## Future improvements
Authentication, a shared backend, real scheduled notifications, multiple languages.

## Deploy
Import the repository at vercel.com or netlify.com with the Vite preset (build `npm run build`, output `dist`). Each visitor gets separate demo data.

See [DEMO.md](DEMO.md) for the presentation script.

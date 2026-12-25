# FHQ Demo — Floor Headquarters

A shared-floor community app: tasks, group chat, posts and an admin
dashboard, seeded with invented roommates so anyone can run it safely.

![CI](https://github.com/WissemJRIDI/fhq-demo/actions/workflows/ci.yml/badge.svg)
![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)
![Next.js](https://img.shields.io/badge/Next.js-14-black.svg)

[Quick start](#quick-start) · [How it works](#how-it-works) · [Limitations](#limitations)

![Real capture: login, posts board, tasks, admin create-task and floor chat](docs/assets/demo.gif)
*Real screen capture of the running demo (headless Chromium, seeded Roommate 1–4 dummy data @example.com) — login, create post, tasks, admin create-task, group chat. [MP4 version](docs/assets/demo.mp4).*

## Highlights

- Task board with assignment, priority, due dates and completion logs
- Group chat with read tracking and typing indicators (Socket.io)
- Posts with reactions, admin dashboard for users and tasks
- Push-notification plumbing (Web Push / VAPID) and a weather widget
- SQLite via Prisma — zero external services needed for the demo

## Quick start

```sh
npm install
cp .env.example .env   # set JWT_SECRET to any long random string
npx prisma db push
npx prisma db seed     # Roommate 1-4 @example.com / demo-password
npm run dev            # http://localhost:3000
```

Demo login: `roommate1@example.com` / `demo-password` (seeded, disposable).

## How it works

```mermaid
flowchart LR
  Browser --> Next[Next.js app]
  Next --> API[API routes]
  API --> Prisma --> SQLite[(SQLite)]
  Browser <--> Socket[Socket.io]
  API -. optional .-> Push[Web Push]
  API -. optional .-> Weather[OpenWeather]
```

Auth is JWT (bcrypt password hashes); chat messages support client-side
encryption helpers in `lib/encryption.ts`. See
[docs/architecture.md](docs/architecture.md).

## Limitations

- Demo seed only: invented Roommate 1–4 data; no real residents, ever.
- SQLite file database — fine for a floor, not for multi-instance hosting.
- Push and weather need your own VAPID / OpenWeather keys (see `.env.example`).
- Message encryption is application-level and unaudited; do not rely on it
  for sensitive communication.

## Status

| Area | State |
|---|---|
| Tasks / chat / posts / admin | Working in seeded demo |
| Push notifications | Needs own VAPID keys |
| Weather widget | Needs own API key |

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Never commit real user data,
databases or `.env` files.

## License

MIT — see [LICENSE](LICENSE).

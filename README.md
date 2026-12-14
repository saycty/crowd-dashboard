# Crowd Management Dashboard

Single-page dashboard for the Kloudspot crowd management assessment: login, live overview (occupancy, footfall, dwell, demographics, live alerts) and a paginated entries table.

React + TypeScript + Vite, Recharts for charts, Socket.IO for live updates.

## Run

```
npm install
npm run dev
```

The API base URL defaults to the staging host. Override it with `VITE_API_URL` (see `.env.example`).

## Notes

- Auth token is kept in `localStorage`; a 401 from any call logs the user out.
- Analytics use today (local midnight until now) and compare against the same window yesterday.
- Entries cover the last 7 days, 20 per page.
- Socket events listened to: `live_occupancy` and `alert`.
- Uses hash routing (`#/entries`), so it works on any static host without rewrite rules.

## Deploy

Pushing to `main` runs `.github/workflows/ci.yml`: it builds the app and publishes it to GitHub Pages. In the repo settings, set Pages > Source to "GitHub Actions" once.

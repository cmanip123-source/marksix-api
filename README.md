# marksix-api

Hong Kong Mark Six (六合彩) API — scrapes HKJC via Puppeteer, caches in memory, serves `GET /api/marksix`.

## Setup

```bash
npm install
npm start
```

## Endpoints

- `GET /api/marksix` — latest draw + next draw + `lastUpdated`

## Cron

Hourly scrape by default. Every 5 minutes:

```bash
SCRAPE_CRON="*/5 * * * *" npm start
```

const express = require('express');
const cron = require('node-cron');
const scraper = require('./scraper');

let cachedData = {
  latestResult: null,
  nextDraw: null,
  lastUpdated: null,
};

async function updateData() {
  try {
    const data = await scraper.scrapeMarkSixData();
    cachedData = { ...data, lastUpdated: new Date().toISOString() };
    console.log('Data updated');
  } catch (err) {
    console.error('Scrape error:', err);
  }
}

// 每小時更新一次（可用 SCRAPE_CRON 覆寫，例如 */5 * * * *）
const CRON_SCHEDULE = process.env.SCRAPE_CRON || '0 * * * *';
cron.schedule(CRON_SCHEDULE, updateData);

const app = express();

app.get('/api/marksix', (_req, res) => {
  res.json(cachedData);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, async () => {
  console.log(`Server running on port ${PORT}`);
  await updateData();
});

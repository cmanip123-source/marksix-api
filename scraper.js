const puppeteer = require('puppeteer');

const HKJC_MARKSIX_URL = 'https://bet.hkjc.com/marksix/?lang=ch';
const USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

async function scrapeMarkSixData() {
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  try {
    const page = await browser.newPage();
    await page.setUserAgent(USER_AGENT);
    await page.goto(HKJC_MARKSIX_URL, {
      waitUntil: 'networkidle2',
      timeout: 45000,
    });

    await page.waitForFunction(
      () => document.querySelectorAll('.next-draw-table-result-balls img.ballsize-m').length >= 7,
      { timeout: 20000 },
    );

    const latestResult = await page.evaluate(() => {
      const containers = [...document.querySelectorAll('.next-draw-table-container')];
      const lastDraw = containers.find((el) => el.innerText.includes('上期攪珠')) ?? containers.at(-1);

      const readPair = (label) => {
        const items = [...lastDraw.querySelectorAll('.next-draw-table-item')];
        const item = items.find((el) => el.innerText.includes(label));
        if (!item) return '';
        const parts = item.innerText.split('\n').map((s) => s.trim()).filter(Boolean);
        return parts.at(-1) ?? '';
      };

      const ballImgs = [...lastDraw.querySelectorAll('.next-draw-table-result-balls img.ballsize-m')];
      const ballNums = ballImgs.map((img) => Number(img.getAttribute('alt'))).filter(Number.isFinite);

      const numbers = ballNums.slice(0, 6).sort((a, b) => a - b);
      const special = ballNums[6] ?? ballNums.at(-1);

      const firstPrizeText = lastDraw.innerText.match(/頭\s*獎[\s\S]*?\$([\d,]+)/)?.[1] ?? '0';

      return {
        drawNo: readPair('攪珠期數'),
        date: readPair('攪珠日期'),
        numbers,
        special,
        firstPrize: Number(firstPrizeText.replace(/,/g, '')) || 0,
      };
    });

    const nextDraw = await page.evaluate(() => {
      const header = document.querySelector('.next-draw-table-header');
      if (!header) {
        return { drawNo: '', drawDate: '', jackpot: '未公佈', hasGoldBonus: false };
      }

      const readPair = (label) => {
        const items = [...header.querySelectorAll('.next-draw-table-item')];
        const item = items.find((el) => el.innerText.includes(label));
        if (!item) return '';
        const parts = item.innerText.split('\n').map((s) => s.trim()).filter(Boolean);
        return parts.at(-1) ?? '';
      };

      const goldBonusRaw = header.querySelector('.jackpot-row .next-draw-table-item-red-type')?.innerText?.trim();
      const jackpotRaw =
        header.querySelector('.estFontSize')?.innerText?.trim() ||
        header.querySelector('.next-draw-table-item-red-type.estFontSize')?.innerText?.trim() ||
        '未公佈';

      const hasGoldBonus = Boolean(goldBonusRaw && goldBonusRaw !== '-');

      return {
        drawNo: readPair('下期攪珠期數'),
        drawDate: readPair('攪珠日期'),
        drawTime: '21:30',
        jackpot: jackpotRaw,
        hasGoldBonus,
        goldBonusAmount: goldBonusRaw && goldBonusRaw !== '-' ? goldBonusRaw : null,
      };
    });

    return { latestResult, nextDraw };
  } finally {
    await browser.close();
  }
}

module.exports = { scrapeMarkSixData };

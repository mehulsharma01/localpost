const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const dir = process.argv[2], scale = +(process.argv[3] || 1);
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.html')).sort();
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: scale });
  for (const f of files) {
    await pg.goto('file://' + path.join(dir, f), { waitUntil: 'networkidle' });
    await pg.evaluate(() => document.fonts.ready);
    await pg.waitForTimeout(300);
    await pg.screenshot({ path: path.join(dir, f.replace('.html', '.png')) });
  }
  await b.close();
  console.log(files.length, 'rendered');
})();

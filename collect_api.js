const { chromium } = require('playwright');
const fs = require('fs');

async function run() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
  });
  const page = await context.newPage();

  const apis = [];

  page.on('request', request => {
    const url = request.url();
    if (url.includes('wefeed-h5api-bff')) {
      apis.push({
        url,
        method: request.method(),
        headers: request.headers(),
        postData: request.postData()
      });
    }
  });

  console.log('--- Step 1: Visiting Home ---');
  await page.goto('https://movies.123movies.hk/', { waitUntil: 'domcontentloaded', timeout: 15000 }).catch(()=>console.log('timeout on home'));
  await page.waitForTimeout(3000);

  console.log('--- Step 2: Visiting Catalog & Kenya Filter ---');
  await page.goto('https://movies.123movies.hk/catalog/all?channelId=1', { waitUntil: 'domcontentloaded', timeout: 15000 }).catch(()=>console.log('timeout on catalog'));
  await page.waitForTimeout(1000);
  
  // Try to click filter if possible or just wait. 
  // Often the page makes the 'filter' call on load for 'all'.
  
  fs.writeFileSync('api_dump.json', JSON.stringify(apis, null, 2));
  console.log(`Captured ${apis.length} API calls.`);
  
  await browser.close();
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});

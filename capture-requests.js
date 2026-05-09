const { chromium } = require('playwright');
const fs = require('fs');

async function capture() {
  const browser = await chromium.launch();
  const context = await browser.newContext();
  const page = await context.newPage();

  const requests = [];

  page.on('request', request => {
    const url = request.url();
    if (url.includes('wefeed-h5api-bff')) {
      requests.push({
        url,
        method: request.method(),
        headers: request.headers(),
        postData: request.postData()
      });
    }
  });

  console.log('Visiting Home...');
  await page.goto('https://movies.123movies.hk/');
  await page.waitForTimeout(3000);

  console.log('Visiting Detail...');
  await page.goto('https://movies.123movies.hk/detail/shuga-G10vOcT2tk4?id=3634281236442562512');
  await page.waitForTimeout(3000);

  console.log('Visiting Actor...');
  await page.goto('https://movies.123movies.hk/actor/mohau-cele-EOzjz1QhEM7?id=6533672142020954312');
  await page.waitForTimeout(3000);

  console.log('Visiting Catalog/Filter...');
  await page.goto('https://movies.123movies.hk/catalog/all?channelId=1');
  await page.waitForTimeout(2000);
  // Try to trigger the filter if possible, but just visiting might show the default filter call
  
  fs.writeFileSync('network-dump.json', JSON.stringify(requests, null, 2));
  console.log(`Captured ${requests.length} requests.`);

  await browser.close();
}

capture().catch(err => {
  console.error(err);
  process.exit(1);
});

const { chromium } = require('playwright');

async function test() {
  const browser = await chromium.launch({ headless: false, slowMo: 100 });
  const page = await browser.newPage();
  
  page.on('console', msg => console.log('[BROWSER]', msg.text()));
  page.on('pageerror', err => console.log('[ERROR]', err.message));
  
  console.log('Loading watch page...');
  
  await page.goto('http://localhost:3000/watch/movie/385687', { 
    waitUntil: 'networkidle',
    timeout: 30000 
  });
  
  console.log('Page loaded');
  await page.waitForTimeout(5000);
  
  const video = await page.$('video');
  if (video) {
    const src = await video.getAttribute('src');
    console.log('Video src:', src?.substring(0, 100));
  }
  
  await browser.close();
}

test().catch(console.error);
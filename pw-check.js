const { chromium } = require('playwright');

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

async function extractM3U8() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ userAgent: UA });
  const page = await context.newPage();
  
  const embedUrl = 'https://vidsrc.me/embed/movie/tt41559856';
  console.log('Loading:', embedUrl);
  
  await page.goto(embedUrl, { waitUntil: 'domcontentloaded', timeout: 15000 });
  
  // Wait for page to load
  await page.waitForTimeout(5000);
  
  // Check page content
  const html = await page.content();
  
  // Find all iframes
  const iframes = await page.evaluate(() => {
    const iframes = document.querySelectorAll('iframe');
    return Array.from(iframes).map(i => ({ src: i.src, id: i.id }));
  });
  
  console.log('\nIframes found:', iframes.length);
  iframes.forEach((i, idx) => console.log(`  ${idx}:`, i.src?.substring(0, 80)));
  
  // Get embed page HTML
  console.log('\nHTML length:', html.length);
  const iframeMatch = html.match(/<iframe[^>]+src=["']([^"']+)["']/);
  if (iframeMatch) {
    console.log('iframe src:', iframeMatch[1].substring(0, 100));
  }
  
  await browser.close();
}

extractM3U8().catch(e => console.error(e));
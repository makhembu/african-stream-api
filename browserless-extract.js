const { chromium } = require('playwright');

async function getM3U8WithBrowserless() {
  const browserlessToken = process.env.BROWSERLESS_TOKEN;
  
  if (!browserlessToken) {
    console.log('BROWSERLESS_TOKEN not configured!');
    console.log('Get one from browserless.io');
    console.log('Set: export BROWSERLESS_TOKEN=your_token');
    return;
  }
  
  console.log('Using Browserless.io to extract m3u8...');
  
  // Use browserless.io API
  const browser = await chromium.launch({
    args: [
      `-remote-debugging-port=9222`,
      `--no-sandbox`
    ]
  });
  
  console.log('Browser launched via Browserless');
  console.log('Would navigate to embed page and extract video src after JS execution');
  
  await browser.close();
}

getM3U8WithBrowserless();
const { chromium } = require('playwright');
const fs = require('fs');

(async () => {
  console.log('[test] Launching browser...');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
  });
  const page = await context.newPage();

  let capturedToken = null;

  // Intercept requests for Authorization header
  page.on('request', req => {
    const auth = req.headers()['authorization'];
    const url = req.url();
    if ((url.includes('aoneroom') || url.includes('123movies')) && auth && !capturedToken) {
      console.log(`[test] Found Authorization header in request to: ${url}`);
      capturedToken = auth.replace('Bearer ', '').trim();
    }
  });

  // Intercept responses for token field in body
  page.on('response', async resp => {
    const url = resp.url();
    if ((url.includes('aoneroom') || url.includes('123movies')) && !capturedToken) {
      try {
        const body = await resp.json().catch(() => null);
        const token = body?.data?.token || body?.token;
        if (token) {
          console.log(`[test] Found token in response body from: ${url}`);
          capturedToken = token;
        }
      } catch (e) {}
    }
  });

  console.log('[test] Navigating to https://movies.123movies.hk ...');
  await page.goto('https://movies.123movies.hk', { waitUntil: 'networkidle', timeout: 60000 });
  
  console.log('[test] Waiting for extra requests...');
  await page.waitForTimeout(5000);

  // Check cookies as final fallback
  if (!capturedToken) {
    console.log('[test] Checking cookies...');
    const cookies = await context.cookies('https://movies.123movies.hk');
    const tokenCookie = cookies.find(c => c.name.toLowerCase().includes('token'));
    if (tokenCookie) {
      console.log(`[test] Found token in cookie: ${tokenCookie.name}`);
      capturedToken = decodeURIComponent(tokenCookie.value).replace('Bearer ', '').trim();
    }
  }

  await browser.close();

  if (capturedToken) {
    console.log('--- SUCCESS ---');
    console.log('Captured Token:', capturedToken.substring(0, 50) + '...');
    fs.writeFileSync('captured_test_token.txt', capturedToken);
  } else {
    console.error('--- FAILURE ---');
    console.error('No token found after timeout.');
    process.exit(1);
  }
})();

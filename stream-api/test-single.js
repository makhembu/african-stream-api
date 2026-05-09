const { chromium } = require('playwright');

async function test() {
  const browser = await chromium.launch({ headless: false, slowMo: 100 });
  const page = await browser.newPage();
  
  console.log('Testing watch page for Fast X...');
  
  await page.goto('http://localhost:3000/watch/movie/385687', { 
    waitUntil: 'networkidle',
    timeout: 30000 
  });
  
  console.log('Page loaded, checking for video...');
  
  await page.waitForTimeout(3000);
  
  const video = await page.$('video');
  if (video) {
    const src = await video.getAttribute('src');
    console.log('Video src:', src?.substring(0, 80) || 'empty');
    
    const playing = await page.evaluate(() => {
      const v = document.querySelector('video');
      return v && !v.paused && v.readyState > 2;
    });
    console.log('Playing:', playing);
  } else {
    console.log('No video element found');
    
    const html = await page.content();
    console.log('Page has video:', html.includes('<video'));
    console.log('Page has frostcomet:', html.includes('frostcomet'));
  }
  
  await page.waitForTimeout(5000);
  await browser.close();
}

test().catch(console.error);
const { chromium } = require('playwright');

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

async function extractM3U8() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ userAgent: UA });
  const page = await context.newPage();
  
  // Get embed page
  const embedUrl = 'https://vidsrc.me/embed/movie/tt41559856';
  console.log('Loading:', embedUrl);
  
  await page.goto(embedUrl, { waitUntil: 'networkidle', timeout: 20000 });
  
  // Wait for iframe to load
  await page.waitForSelector('iframe', { timeout: 10000 });
  
  // Get the cloudnestra iframe src
  const iframeSrc = await page.evaluate(() => {
    const iframe = document.querySelector('iframe');
    return iframe?.src;
  });
  
  console.log('Iframe:', iframeSrc?.substring(0, 80) + '...');
  
  if (iframeSrc) {
    // Navigate to the iframe and wait for video to load
    await page.goto(iframeSrc, { waitUntil: 'networkidle', timeout: 20000 });
    
    // Wait a bit more for player to initialize
    await page.waitForTimeout(3000);
    
    // Try to find video element
    const videoSrc = await page.evaluate(() => {
      const video = document.querySelector('video');
      return video?.src;
    });
    
    console.log('Video src:', videoSrc?.substring(0, 100));
    
    if (videoSrc?.includes('.m3u8')) {
      console.log('\n=== SUCCESS! FOUND M3U8 ===');
      console.log(videoSrc);
    } else {
      // Try to find any m3u8 URL in page
      const html = await page.content();
      const m3u8Match = html.match(/(https?:\/\/[^\s"'<>\)]+\.m3u8[^\s"'<>\)]*)/);
      if (m3u8Match) {
        console.log('\n=== M3U8 in page ===');
        console.log(m3u8Match[1]);
      } else {
        console.log('No m3u8 found, checking for other sources...');
        
        // Check for any media sources
        const sources = await page.evaluate(() => {
          const videos = document.querySelectorAll('video');
          const iframes = document.querySelectorAll('iframe');
          return { videos: videos.length, iframes: iframes.length };
        });
        console.log('Videos:', sources.videos, 'Iframes:', sources.iframes);
      }
    }
  }
  
  await browser.close();
}

extractM3U8().catch(e => console.error(e));
const axios = require('axios');

const MODERN_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

async function getPlayerHTML() {
  const embedUrl = 'https://vidsrc.me/embed/movie/tt41559856';
  const resp = await axios.get(embedUrl, {
    headers: { 'User-Agent': MODERN_UA, 'Referer': 'https://vidsrc.me/', 'Accept': 'text/html' },
    timeout: 10000
  });
  
  const match = resp.data.match(/<iframe[^>]+src=["']([^"']*cloudnestra\.com[^"']*)["']/);
  if (!match) return;
  
  let iframeSrc = match[1].startsWith('//') ? 'https:' + match[1] : match[1];
  console.log('Iframe:', iframeSrc);
  
  // Get player page
  const playerResp = await axios.get(iframeSrc, {
    headers: { 'User-Agent': MODERN_UA, 'Referer': embedUrl, 'Accept': 'text/html' },
    timeout: 10000
  });
  
  const html = playerResp.data;
  
  // Look for all potential URLs
  console.log('\n=== Looking for m3u8 URLs ===');
  const m3u8s = html.match(/https?:\/\/[^\s"'<>\)]+\.m3u8[^\s"'<>\)]*/g);
  if (m3u8s) m3u8s.forEach(m => console.log('m3u8:', m.substring(0, 80)));
  
  console.log('\n=== Looking for video/player URLs ===');
  const playerUrls = html.match(/https?:\/\/[^\s"']*(?:player|video|stream|media|embed)[^\s"']*/gi);
  if (playerUrls) playerUrls.forEach(p => console.log(p.substring(0, 80)));
  
  console.log('\n=== Looking for eval/function calls ===');
  const evals = html.match(/eval\([^)]+\)/g);
  if (evals) {
    evals.forEach(e => {
      if (e.length < 500) console.log(e.substring(0, 200));
    });
  }
  
  console.log('\n=== Looking for script sources ===');
  const scripts = html.match(/<script[^>]+src=["']([^"']+)["']/g);
  if (scripts) scripts.forEach(s => console.log(s));
  
  // Save full HTML
  console.log('\n=== Full HTML length:', html.length, '===');
  console.log(html.substring(0, 3000));
}

getPlayerHTML().catch(console.error);
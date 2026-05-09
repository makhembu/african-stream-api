const axios = require('axios');

const MODERN_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
const DEFAULT_DOMAIN = 'vidsrc.me';

async function test() {
  const movieId = 'tt41559856';
  const embedUrl = `https://${DEFAULT_DOMAIN}/embed/movie/${movieId}`;
  console.log('Fetching:', embedUrl);
  
  const headers = {
    'User-Agent': MODERN_UA,
    'Referer': 'https://vidsrc.me/',
    'Accept': 'text/html,*/*',
  };
  
  const resp = await axios.get(embedUrl, { headers, timeout: 15000 });
  
  // Find cloudnestra iframe
  const match = resp.data.match(/<iframe[^>]+src=["']([^"']*cloudnestra\.com[^"']*)["']/);
  if (!match) {
    console.log('No iframe found');
    return;
  }
  
  let iframeSrc = match[1];
  if (iframeSrc.startsWith('//')) iframeSrc = 'https:' + iframeSrc;
  console.log('Iframe:', iframeSrc.substring(0, 80) + '...');
  
  // Fetch player page
  const playerResp = await axios.get(iframeSrc, { 
    headers: { ...headers, Referer: embedUrl },
    timeout: 15000 
  });
  
  const html = playerResp.data;
  
  // Look for m3u8
  const m3u8Match = html.match(/(https:\/\/[^\s"'<>\)]+\.m3u8[^\s"'<>\)]*)/);
  if (m3u8Match) {
    console.log('\n=== FOUND HLS! ===');
    console.log(m3u8Match[1]);
    return;
  }
  
  console.log('\nNo m3u8 in player. HTML preview:');
  console.log(html.substring(0, 1000));
}

test().catch(console.error);
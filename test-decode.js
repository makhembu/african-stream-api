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
  
  const match = resp.data.match(/<iframe[^>]+src=["']([^"']*cloudnestra\.com[^"']*)["']/);
  if (!match) {
    console.log('No iframe');
    return;
  }
  
  let iframeSrc = match[1];
  if (iframeSrc.startsWith('//')) iframeSrc = 'https:' + iframeSrc;
  
  // Decode the base64 path
  const rcpmatch = iframeSrc.match(/\/rcp\/([a-zA-Z0-9+/=]+)/);
  if (rcpmatch) {
    const decoded = Buffer.from(rcpmatch[1], 'base64').toString('utf8');
    console.log('Decoded:', decoded.substring(0, 200) + '...');
    
    // Split by :
    const parts = decoded.split(':');
    console.log('Parts:', parts.length);
    if (parts.length >= 2) {
      const inner = Buffer.from(parts[1], 'base64').toString('utf8');
      console.log('Inner:', inner.substring(0, 200) + '...');
    }
  }
}

test().catch(console.error);
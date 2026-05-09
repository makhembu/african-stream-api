const axios = require('axios');

const MODERN_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

async function test() {
  const embedUrl = 'https://vidsrc.me/embed/movie/tt41559856';
  const resp = await axios.get(embedUrl, {
    headers: { 'User-Agent': MODERN_UA, 'Referer': 'https://vidsrc.me/', 'Accept': 'text/html' },
    timeout: 10000
  });
  
  const match = resp.data.match(/<iframe[^>]+src=["']([^"']*cloudnestra\.com[^"']*)["']/);
  if (!match) return;
  
  let iframeSrc = match[1].startsWith('//') ? 'https:' + match[1] : match[1];
  const baseUrl = 'https://cloudnestra.com';
  
  // Get sources.js
  const sourcesUrl = `${baseUrl}/sources.js?t=${Date.now()}`;
  console.log('Fetching:', sourcesUrl);
  
  const sourcesResp = await axios.get(sourcesUrl, {
    headers: { 'User-Agent': MODERN_UA, 'Referer': iframeSrc, 'Accept': '*/*' },
    timeout: 10000
  });
  
  console.log('\n=== Sources.js content ===');
  console.log(sourcesResp.data);
}

test().catch(console.error);
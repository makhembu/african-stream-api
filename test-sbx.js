const axios = require('axios');

const MODERN_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

async function getPlayerScript() {
  // Get embed page first
  const embedUrl = 'https://vidsrc.me/embed/movie/tt41559856';
  const resp = await axios.get(embedUrl, {
    headers: { 'User-Agent': MODERN_UA, 'Referer': 'https://vidsrc.me/', 'Accept': 'text/html' },
    timeout: 10000
  });
  
  const match = resp.data.match(/<iframe[^>]+src=["']([^"']*cloudnestra\.com[^"']*)["']/);
  if (!match) return;
  
  let iframeSrc = match[1].startsWith('//') ? 'https:' + match[1] : match[1];
  const baseUrl = iframeSrc.match(/(https:\/\/cloudnestra\.com)/)[1];
  
  console.log('Base URL:', baseUrl);
  
  // Fetch the sbx.js script
  const scriptUrl = `${baseUrl}/sbx.js?t=${Date.now()}`;
  console.log('Fetching:', scriptUrl);
  
  const scriptResp = await axios.get(scriptUrl, {
    headers: { 'User-Agent': MODERN_UA, 'Referer': iframeSrc, 'Accept': '*/*' },
    timeout: 10000
  });
  
  console.log('\n=== Script length:', scriptResp.data.length, '===');
  
  // Look for URLs in script
  const urls = scriptResp.data.match(/https?:\/\/[^\s"']+/g);
  if (urls) {
    console.log('\n=== URLs in script ===');
    urls.forEach(u => console.log(u.substring(0, 100)));
  }
  
  // Look for API calls
  console.log('\n=== Script content (first 3000 chars) ===');
  console.log(scriptResp.data.substring(0, 3000));
}

getPlayerScript().catch(console.error);
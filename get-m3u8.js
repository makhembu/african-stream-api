const axios = require('axios');

const MODERN_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

async function extractM3U8() {
  const embedUrl = 'https://vidsrc.me/embed/movie/tt41559856';
  
  const resp = await axios.get(embedUrl, {
    headers: { 'User-Agent': MODERN_UA, 'Referer': 'https://vidsrc.me/', 'Accept': 'text/html' },
    timeout: 10000
  });
  
  // Get cloudnestra iframe
  const match = resp.data.match(/<iframe[^>]+src=["']([^"']*cloudnestra\.com[^"']*)["']/);
  if (!match) { console.log('No iframe'); return; }
  
  let iframeSrc = match[1].startsWith('//') ? 'https:' + match[1] : match[1];
  console.log('Iframe:', iframeSrc.substring(0, 80) + '...');
  
  // Extract and decode the rcp path
  const rcpMatch = iframeSrc.match(/\/rcp\/([a-zA-Z0-9+/=]+)/);
  if (!rcpMatch) { console.log('No rcp match'); return; }
  
  // First decode - gives "uuid:base64_url"
  const decoded1 = Buffer.from(rcpMatch[1], 'base64').toString('utf8');
  console.log('\nDecoded 1:', decoded1.substring(0, 100) + '...');
  
  const [uuid, b64Url] = decoded1.split(':');
  console.log('UUID:', uuid);
  
  // Second decode - the actual stream URL
  const streamUrl = Buffer.from(b64Url, 'base64').toString('utf8');
  console.log('\nStream URL:', streamUrl);
  
  // Try to fetch this to get the final m3u8
  console.log('\nFetching stream URL...');
  try {
    const streamResp = await axios.get(streamUrl, {
      headers: { 
        'User-Agent': MODERN_UA, 
        'Referer': iframeSrc,
        'Accept': '*/*'
      },
      timeout: 15000,
      maxRedirects: 5,
      validateStatus: () => true
    });
    
    console.log('Status:', streamResp.status);
    console.log('Final URL:', streamResp.request.res.responseUrl);
    
    if (streamResp.request.res.responseUrl?.includes('.m3u8')) {
      console.log('\n=== SUCCESS! M3U8 FOUND ===');
      console.log(streamResp.request.res.responseUrl);
    } else {
      console.log('\nResponse:');
      console.log(streamResp.data.substring(0, 500));
    }
  } catch (e) {
    console.log('Error:', e.message);
  }
}

extractM3U8();
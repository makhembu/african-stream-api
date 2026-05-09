const axios = require('axios');

async function test() {
  console.log('Getting stream from StreamProvider...');
  const r = await axios.get('https://streamprovider.byteful.me/?tmdbId=385687', { timeout: 15000 });
  
  const streamUrl = r.data.url;
  console.log('Stream URL:', streamUrl);
  console.log('');
  
  // Try fetching the stream
  console.log('Fetching stream...');
  const resp = await axios.get(streamUrl, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Referer': r.data.referer || 'https://videostr.net/',
      'Origin': 'https://videostr.net',
      'Accept': '*/*',
    },
    timeout: 15000,
    validateStatus: () => true,
  });
  
  console.log('Status:', resp.status);
  console.log('Content-Type:', resp.headers['content-type']);
  if (resp.data && typeof resp.data === 'string') {
    console.log('First 500 chars:');
    console.log(resp.data.substring(0, 500));
  }
}

test().catch(console.error);
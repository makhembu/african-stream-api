const axios = require('axios');

const MODERN_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

async function testDirect() {
  const r = await axios.get('http://localhost:3000/vidlink/movie?tmdb=385687');
  const streamUrl = r.data.streamUrl;
  
  const url = new URL(streamUrl);
  const headersParam = url.searchParams.get('headers');
  const host = url.searchParams.get('host');
  url.searchParams.delete('headers');
  url.searchParams.delete('host');
  const baseUrl = url.toString();
  
  console.log('URL:', baseUrl.substring(0, 60));
  console.log('Host:', host);
  console.log('');
  
  // More complete headers
  const result = await axios.get(baseUrl, {
    headers: {
      'User-Agent': MODERN_UA,
      'Referer': 'https://videostr.net/',
      'Origin': 'https://videostr.net',
      'Host': host.replace(/^https?:\/\//, ''),
      'Accept': '*/*',
      'Accept-Encoding': 'identity',
      'Connection': 'keep-alive',
    },
    validateStatus: () => true,
    timeout: 15000,
  });
  
  console.log('Status:', result.status);
  console.log('Headers:', Object.keys(result.headers));
  if (result.status !== 200) {
    console.log('Body:', result.data);
  }
}

testDirect().catch(console.error);
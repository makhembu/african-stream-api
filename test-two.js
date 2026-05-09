const axios = require('axios');

async function test() {
  // Get stream URLs
  const r1 = await axios.get('http://localhost:3000/vidlink/movie?tmdb=1317288', { timeout: 30000 });
  const url1 = r1.data.streamUrl;
  
  const r2 = await axios.get('http://localhost:3000/vidlink/movie?tmdb=385687', { timeout: 30000 });
  const url2 = r2.data.streamUrl;
  
  console.log('URL 1:', url1);
  console.log('URL 2:', url2);
  console.log('');
  
  // Test URL 1
  console.log('Testing URL 1...');
  let url = new URL(url1);
  const host1 = url.searchParams.get('host');
  url.searchParams.delete('headers');
  url.searchParams.delete('host');
  
  try {
    const resp1 = await axios.get(url.toString(), {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Referer': 'https://videostr.net/',
        'Origin': 'https://videostr.net',
        'Host': host1.replace(/^https?:\/\//, ''),
        'Accept': '*/*',
        'Accept-Encoding': 'identity',
      },
      validateStatus: () => true,
      timeout: 15000,
    });
    console.log('Status:', resp1.status);
    console.log('');
  } catch (e) {
    console.log('Error:', e.message);
    console.log('');
  }
  
  // Test URL 2
  console.log('Testing URL 2...');
  url = new URL(url2);
  const host2 = url.searchParams.get('host');
  url.searchParams.delete('headers');
  url.searchParams.delete('host');
  
  try {
    const resp2 = await axios.get(url.toString(), {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Referer': 'https://videostr.net/',
        'Origin': 'https://videostr.net',
        'Host': host2.replace(/^https?:\/\//, ''),
        'Accept': '*/*',
        'Accept-Encoding': 'identity',
      },
      validateStatus: () => true,
      timeout: 15000,
    });
    console.log('Status:', resp2.status);
  } catch (e) {
    console.log('Error:', e.message);
  }
}

test().catch(console.error);
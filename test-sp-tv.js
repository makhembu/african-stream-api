const axios = require('axios');

async function test() {
  const providers = [
    { name: 'StreamProvider Movie', url: 'https://streamprovider.byteful.me/?tmdbId=385687' },
    { name: 'StreamProvider TV', url: 'https://streamprovider.byteful.me/?tmdbId=1399&season=1&episode=1' },
  ];
  
  for (const p of providers) {
    console.log(`\n=== ${p.name} ===`);
    try {
      const r = await axios.get(p.url, { timeout: 15000 });
      console.log(JSON.stringify(r.data, null, 2));
      
      if (r.data.url) {
        console.log('\nFetching stream...');
        const resp = await axios.get(r.data.url, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Referer': r.data.referer || 'https://videostr.net/',
            'Accept': '*/*',
          },
          timeout: 15000,
          validateStatus: () => true,
        });
        console.log('Stream Status:', resp.status);
        console.log('Content-Type:', resp.headers['content-type']);
      }
    } catch (e) {
      console.log('Error:', e.message);
    }
  }
}

test();
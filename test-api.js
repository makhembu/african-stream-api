const axios = require('axios');

const MODERN_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

async function testApi() {
  console.log('Testing direct vidlink.pro API...');
  
  // Call the extraction directly
  const result = await axios.get('https://vidlink.pro/api/movie/1317288', {
    headers: {
      'User-Agent': MODERN_UA,
      'Accept': 'application/json',
    },
    timeout: 30000,
  });
  
  console.log('Response:', JSON.stringify(result.data, null, 2));
}

testApi().catch(console.error);
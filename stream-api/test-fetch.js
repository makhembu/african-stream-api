const axios = require('axios');

async function test() {
  const streamUrl = 'https://frostcomet5.pro/file2/CCiSNVMpnuEI0SGtpidiv0rWdJAcriGQpPqq4eifiYbifrx6p5wXU1zT2J0ZLWqZbDeCjC3t74+MCoPNoaMveOH78lRAfnhqgaBvFISIkkzNqv8UFIOQ78H7EuyQcCiiXMvjGOlaWOBXOKb27bUBoVIsPrD5ioHZBmg1Wp4ten0=/cGxheWxpc3QubTN1OA==.m3u8';
  
  console.log('Testing direct stream fetch...');
  
  try {
    const r1 = await axios.get(streamUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Referer': 'https://videostr.net/',
        'Origin': 'https://videostr.net',
      },
      validateStatus: () => true,
      timeout: 10000,
    });
    console.log('Direct status:', r1.status);
  } catch (e) {
    console.log('Direct error:', e.message);
  }
  
  console.log('\nTesting via proxy...');
  const proxyUrl = `https://stream-api.shelflix.workers.dev/stream?url=${encodeURIComponent(streamUrl)}&referer=${encodeURIComponent('https://videostr.net/')}`;
  try {
    const r2 = await axios.get(proxyUrl, { validateStatus: () => true, timeout: 10000 });
    console.log('Proxy status:', r2.status);
    if (r2.status === 200) {
      console.log('Content-Type:', r2.headers['content-type']);
    }
  } catch (e) {
    console.log('Proxy error:', e.message);
  }
}

test();
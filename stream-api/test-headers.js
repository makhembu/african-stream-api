const axios = require('axios');

async function test() {
  const streamUrl = 'https://frostcomet5.pro/file2/CCiSNVMpnuEI0SGtpidiv0rWdJAcriGQpPqq4eifiYbifrx6p5wXU1zT2J0ZLWqZbDeCjC3t74+MCoPNoaMveOH78lRAfnhqgaBvFISIkkzNqv8UFIOQ78H7EuyQcCiiXMvjGOlaWOBXOKb27bUBoVIsPrD5ioHZBmg1Wp4ten0=/cGxheWxpc3QubTN1OA==.m3u8';
  
  // Simulate what worker sends
  console.log('Testing with worker-like headers...');
  const r1 = await axios.get(streamUrl, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
      'Referer': 'https://videostr.net/',
      'Origin': 'https://videostr.net',
      'Accept': '*/*',
      'Accept-Encoding': 'gzip, deflate, br',
    },
    validateStatus: () => true,
  });
  console.log('Worker headers status:', r1.status);
  
  // What browser sends
  console.log('\nTesting with browser headers...');
  const r2 = await axios.get(streamUrl, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
      'Referer': 'https://videostr.net/',
      'Origin': 'https://videostr.net',
      'sec-ch-ua': '"Not_A Brand";v="8", "Chromium";v="125", "Google Chrome";v="125"',
      'sec-ch-ua-mobile': '?0',
      'sec-ch-ua-platform': '"Windows"',
      'Sec-Fetch-Dest': 'empty',
      'Sec-Fetch-Mode': 'cors',
      'Sec-Fetch-Site': 'same-site',
    },
    validateStatus: () => true,
  });
  console.log('Browser headers status:', r2.status);
}

test();
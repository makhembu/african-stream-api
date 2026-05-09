const axios = require('axios');

async function test() {
  const url = 'https://stream-api.shelflix.workers.dev/stream?url=https%3A%2F%2Ffrostcomet5.pro%2Ffile2%2FCCiSNVMpnuEI0SGtpidiv0rWdJAcriGQpPqq4eifiYbifrx6p5wXU1zT2J0ZLWqZbDeCjC3t74%2BMCoPNoaMveOH78lRAfnhqgaBvFISIkkzNqv8UFIOQ78H7EuyQcCiiXMvjGOlaWOBXOKb27bUBoVIsPrD5ioHZBmg1Wp4ten0%3D%2FcGxheWxpc3QubTN1OA%3D%3D.m3u8&referer=https%3A%2F%2Fvideostr.net%2F';
  
  const r = await axios.get(url, { validateStatus: () => true, timeout: 15000 });
  console.log('Status:', r.status);
  console.log('Headers:', JSON.stringify(r.headers, null, 2).substring(0, 500));
  if (r.status !== 200) {
    console.log('Body:', r.data);
  }
}

test();
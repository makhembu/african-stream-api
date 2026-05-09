const axios = require('axios');
const fs = require('fs');

async function testFreshGuest() {
  const id = '3022750965918225440';
  const path = 'in-from-the-cold-UG70gRleiB3';
  const se = '1';
  const ep = '1';

  // We want to force the API to get a fresh guest token.
  // The local server is running on 3005. 
  // I'll try to use the /api/token endpoint to check current source.
  
  try {
    console.log('Current token status:');
    const status = await axios.get('http://localhost:3005/api/token');
    console.log(JSON.stringify(status.data, null, 2));

    console.log('\nTesting stream with current token...');
    const url = `http://localhost:3005/api/stream?id=${id}&path=${path}&se=${se}&ep=${ep}`;
    const resp = await axios.get(url);
    console.log('Stream result with current token:', resp.data.data?.limited ? 'LIMITED' : 'OK');
    if (resp.data.data?.streams) console.log('Streams found:', resp.data.data.streams.length);

    // Now try to set a token to null or something to force refresh? 
    // Actually, I can just call the guest provider directly in this script.
    
    console.log('\nFetching a FRESH guest token directly...');
    const guestUrl = 'https://movies.123movies.hk/wefeed-h5api-bff/user/guest';
    const guestResp = await axios.post(guestUrl, {}, {
        headers: {
            'Referer': 'https://movies.123movies.hk/',
            'Origin': 'https://movies.123movies.hk',
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36'
        }
    });
    const freshToken = guestResp.data?.data?.token || guestResp.data?.token;
    console.log('Fresh guest token acquired:', freshToken.substring(0, 20) + '...');

    console.log('\nTesting stream with FRESH guest token...');
    const playbackUrl = `https://movies.123movies.hk/wefeed-h5api-bff/subject/play?subjectId=${id}&se=${se}&ep=${ep}&detailPath=${path}&lang=en`;
    const playbackReferer = `https://movies.123movies.hk/movies/${path}?id=${id}&type=/movie/detail&detailSe=&detailEp=&lang=en`;
    
    const h = {
        'Referer': playbackReferer,
        'Origin': 'https://movies.123movies.hk',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36',
        'Authorization': `Bearer ${freshToken}`,
        'Cookie': `123Movies_token="${freshToken}"; 123Movies_i18n_lang=en`,
        'x-client-info': JSON.stringify({ timezone: 'Africa/Nairobi' }),
        'x-request-lang': 'en'
    };
    
    const playResp = await axios.get(playbackUrl, { headers: h });
    fs.writeFileSync('fresh-guest-test.json', JSON.stringify(playResp.data, null, 2));
    console.log('Fresh guest results written to fresh-guest-test.json');
    console.log('Result:', playResp.data.data?.limited ? 'LIMITED' : 'OK');
    if (playResp.data.data?.streams) console.log('Streams found:', playResp.data.data.streams.length);

  } catch (err) {
    console.error('Test failed:', err.message);
    if (err.response) console.log(JSON.stringify(err.response.data, null, 2));
  }
}

testFreshGuest();

const axios = require('axios');

const API_KEY = '2UCAYBourkRbxwe75813a5bf4ecf10261ed18a9513a75c61e';

async function testAPIKey() {
  console.log('Testing API key...\n');

  // Test 1: Direct token endpoint
  try {
    console.log('[Test 1] Trying direct token fetch...');
    const resp = await axios.get('https://movies.123movies.hk/api/token', {
      headers: { 'Authorization': `Bearer ${API_KEY}` },
      timeout: 5000
    });
    console.log('✅ Success:', resp.data);
    return;
  } catch (err) {
    console.log('❌ Failed:', err.response?.status || err.message);
  }

  // Test 2: Via auth endpoint
  try {
    console.log('\n[Test 2] Trying auth endpoint...');
    const resp = await axios.post('https://movies.123movies.hk/api/auth', {
      token: API_KEY
    }, { timeout: 5000 });
    console.log('✅ Success:', resp.data);
    return;
  } catch (err) {
    console.log('❌ Failed:', err.response?.status || err.message);
  }

  // Test 3: Use as direct bearer token in API call
  try {
    console.log('\n[Test 3] Using as bearer token for stream request...');
    const resp = await axios.get(
      'https://movies.123movies.hk/wefeed-h5api-bff/subject/play?subjectId=5539220821668940352&se=1&ep=1&detailPath=youngins-qPxHkRMGbB6&lang=en',
      {
        headers: {
          'Authorization': `Bearer ${API_KEY}`,
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        },
        timeout: 5000
      }
    );
    if (resp.data?.data?.streams?.length > 0) {
      console.log('✅ Success! Got streams:', resp.data.data.streams.length);
    } else {
      console.log('⚠️ No streams:', resp.data);
    }
    return;
  } catch (err) {
    console.log('❌ Failed:', err.response?.status, err.message);
  }

  // Test 4: Check if it's a Browserless key
  try {
    console.log('\n[Test 4] Testing as Browserless API key...');
    const resp = await axios.get(
      `https://chrome.browserless.io/screenshot?token=${API_KEY}`,
      { timeout: 5000 }
    );
    console.log('✅ Browserless key works!');
    return;
  } catch (err) {
    console.log('❌ Not Browserless:', err.response?.status || err.message);
  }

  console.log('\n[Summary] Could not determine key type. Need more context.');
}

testAPIKey();

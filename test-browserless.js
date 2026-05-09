const axios = require('axios');

async function testBrowserlessToken() {
  try {
    console.log('Testing Browserless /function endpoint for token capture...\n');

    const code = `
async () => {
  let token = null;

  page.on('response', async (response) => {
    if (response.url().includes('aoneroom') || response.url().includes('123movies')) {
      try {
        const data = await response.json();
        if (data?.data?.token) token = data.data.token;
        if (data?.token) token = data.token;
      } catch (e) {}
    }
  });

  await page.goto('https://movies.123movies.hk', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(5000);

  return token;
}
    `;

    const resp = await axios.post(
      'https://production-sfo.browserless.io/function?token=2UCAYBourkRbxwe75813a5bf4ecf10261ed18a9513a75c61e',
      { code },
      {
        headers: { 'Content-Type': 'application/json' },
        timeout: 90000
      }
    );

    console.log('✅ Success!\n');
    console.log('Response:', JSON.stringify(resp.data, null, 2));

    if (resp.data?.token) {
      console.log('\n✓ Token captured:', resp.data.token.substring(0, 20) + '...');
    } else {
      console.log('\n⚠️ No token in response');
    }

  } catch (err) {
    console.error('❌ Error:', err.message);
    if (err.response) {
      console.error('Status:', err.response.status);
      console.error('Body:', JSON.stringify(err.response.data, null, 2));
    }
  }
}

testBrowserlessToken();

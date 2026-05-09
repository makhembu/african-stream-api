const axios = require('axios');

async function testTokenRefresh() {
  console.log('Testing Token Generation Auto-Refresh...');
  try {
    const res = await axios.get('http://localhost:3005/api/token');
    console.log('Token API Response:', JSON.stringify(res.data, null, 2));
    
    // Test to see if it fetched it automatically if cache was clear.
    if (res.data.tokenPreview) {
      console.log('✅ Token successfully generated and ready.');
    } else {
      console.log('❌ Token not available. Auto-refresh may not have triggered or failed.');
    }
  } catch (err) {
    console.error('Error fetching token status:', err.message);
  }
}

testTokenRefresh();

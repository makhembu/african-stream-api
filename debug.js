const axios = require('axios');

async function test() {
  const r = await axios.get('http://localhost:3000/vidlink/movie?tmdb=385687');
  const streamUrl = r.data.streamUrl;
  
  console.log('Stream URL received');
  console.log('');
  
  // Test direct fetch to storm.vodvidl.site
  const url = new URL(streamUrl);
  const headersParam = url.searchParams.get('headers');
  const host = url.searchParams.get('host');
  const customHeaders = headersParam ? JSON.parse(headersParam) : {};
  
  url.searchParams.delete('headers');
  url.searchParams.delete('host');
  const baseUrl = url.toString();
  
  console.log('Base URL:', baseUrl.substring(0, 80) + '...');
  console.log('Host param:', host);
  console.log('Custom headers:', customHeaders);
  console.log('');
  
  // Test our proxy
  const proxyUrl = 'http://localhost:3000/stream?url=' + encodeURIComponent(streamUrl);
  console.log('Testing proxy...');
  
  try {
    const resp = await axios.head(proxyUrl, { timeout: 10000, validateStatus: () => true });
    console.log('Status:', resp.status);
    console.log('Headers:', resp.headers);
  } catch (e) {
    console.log('Error:', e.message);
    if (e.response) {
      console.log('Status:', e.response.status);
      console.log('Response:', e.response.data);
    }
  }
}

test();
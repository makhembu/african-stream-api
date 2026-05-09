const axios = require('axios');

const streamUrl = 'https://cloudnestra.com/rcp/ZDhhYTFhZGRkM2ZlOWRjMjc5OTBhZjM5OTNmZGYyMmI6Y21aaldsaGpWVTU2WlhoUFdXZG9UbG8yVEcxbk16TlZkMGw2WkdaUk5YaEVOMlV2YkZaeE5qazJTVXBXTlRZMkwxRnJiRE5uYWxoamNsbDZXV2xuYm0xdmNHMDVjMWxtT0ZsTlpuY3JSa1ZEV1d0ME1uTklOek5OWW1sWlpIVnZPREpNWm5sYWIxVkRlRmx4VkU5V1owWlBNMG96VFRSSWRtcFlSWEZ3UkVzeFJFaEJURGd2WlZKblYyeGlTelV6TDI1T01pOHphbGhVZFhReVkxTkJabTF5V1RSeU1qTjNNMWxJUkZjeFQyTmpZMnAyT1RWQ1YzWkZUSFZzZDFneWIxVklkazV5Y3pJeVIyWkVRVzlVZFRWSVlXWkdhRVJpYzJaTFRuY3dRVXRCVWpObVJtdG1hMjVDYUdwc1UzazBNVWN3Ymk5VGRVVmpZMjlPZEVaRVJXaDZUWFpwYm5kTk5HVjNjVU5WVW01dk9YbFhVMWxCYjFsRFRGSm9jRXRRTUVzeWQybERjbll3TUM4M1IwMXRTVVo1Y0RoeGN6QmlaVTEwTkVKVmRUUTJlRGhvZVhJclFtbzVjRlY2Y0V0NlJtUjBXbFkwZW14RVVuZDRNa3A2VTJWYVpXdHRWWFU1TVZwTVMxQktkVVJFTVZsRVNXMWFjMUZ4ZURsSGFFUnpjREozU2s5dlpqaFBZamRuVUVzMFdUUlJZMnB1ZWs1NVduWjNZak4xTkZGME9UTk9OWFY1TVRGMVlVTktOMnBoVldoT1VGTlVjMEkxTjNwdVJYWTVOMFZIYkRGcFFWWTJORFpzY1haMWVIWTBlVnB0ZG05RE1HMXZVblJDZGxrNGNGSnRUbXBXTVd0NmRIaGtOWFJDU0VoTGNXc3JNRFpPV1V4VFltcGxUa0UzV1ZCVU4xWk1ZVVZSWlRrMFJWZHVabE5RVjFaR1RUbEJiMnRUWTBoUmIxWlZNU3N3UTBWV2VrdzBNbXhZUXpFNFRXSkhlalYzU25CNE5XcGlOVXBHZG1adWJYUnpiazFhUkZoUFYxSm1TMjlzY3pSQmExVmhWMHhDUm1KVFRURkpSSGx3V1RaMU0ybFhhakJETVhOalVrOUlZeXNyVTJoSVpUQXdhV3B1TjJGcVdEbHdOSFZ1TlhWSmRGSTBNQzkzTVRNMldXTTNlRWs0TTBKbVlteFVMMHAxWVdJME5rMXpTaTlGY1djNGRYbHZVVmt4YW04d1ZtWTRjMmhMTlhaeFlXbHJkVVp3T1V4R09YVXhNSFZEZUhCUFpFZHJWV3BOV0VaQmVVaHFObGRUWlhwSllsbHJOWEl3Y25kV1EwSjBkemwwYkdGNlUyaGtSRXhETXpKdE0ySnhOeXQ2ZDNkME0wb3pjMk5OWjJOUGFWZHhZalZIVUZaNlZrVTJXRTFUWkhNMlVXaFBaRE5OY0hkWE9FOVlXa2Q1VWpaQ1NXUjNZM3BJWnpseWJGcFNjWEZHZFRoek4zWmFRbkpvUzBGUmFrTk9kMnB5ZVd3NUt6QndOMlJGVFZGallVZHNhR05HTkZKVE16Y3hTbTF4WjNGRWNsTXJUbWRuUVVWRmQxcHFLelIzWkZaWlprUk9aSEJCZGk5TFRrdEhWbU50Tm05dk5YbGFSVEZaTjI5T2RUbFdNRVUzYW1sNlVtTndhbWQxVEVobGRHbDVXVEI1ZEVsbFp5OXdjRzQ1YW5wdlNtWkdlVFpLYmpBcll6aENTUzgwTTNSWFVVdHdNRk5GUTBSaU5teERlVEZxZDNwUVJEZFFaemR0U1Vac1dHWmFlVzlYUTJkV2RVc3hZWEp5V25GV1RuSklaV1JoVTJKTE1sTkxSakJXVDBzdlVTOXNNbGczWVRaV2RsQXhUV05wWm5sUldYWmhVRE5FTWxKUlkyNXNVM1pDYVVkVldXWjNUVGx6Tms5d1ZqbDFSaXREU0d0WVdERnBiSFJZZFhsck1FcFRkVFUwZEd0VVMxaHVZWFpaY0V0TVkxb3hTamhUVURkMVpUSm5Welo0U0cwMFEzUjFhRmxJTmtGdlYxWXpRM1F2WlZsVE5EVXplbkpGVFcwMVNXaHdSMVJ0Wkc4ck5XeDJWa014T1hwaGJHMUViSGRyVldGWVV6VlFabTlhU2xWTldYcHdjRkJTWmc9PQ--';

const proxyUrl = 'http://localhost:3000/stream?url=' + encodeURIComponent(streamUrl);

console.log('=== Testing Stream Proxy ===');
console.log('Proxy URL:', proxyUrl.substring(0, 100) + '...\n');

axios.get(proxyUrl, { responseType: 'stream', timeout: 30000, validateStatus: () => true })
  .then(response => {
    console.log('Status:', response.status);
    console.log('Content-Type:', response.headers['content-type']);
    console.log('Content-Length:', response.headers['content-length']);
    console.log('Accept-Ranges:', response.headers['accept-ranges']);
    
    let received = 0;
    response.data.on('data', (chunk) => {
      received += chunk.length;
      // Get first chunk and check what we got
      if (received <= chunk.length) {
        const text = chunk.toString('utf8');
        console.log('\n=== First chunk (', chunk.length, 'bytes) ===');
        console.log(text.substring(0, 500));
      }
      response.data.destroy();
    });
    
    response.data.on('end', () => {
      console.log('\n=== Total received:', received, 'bytes ===');
    });
    
    response.data.on('error', err => {
      console.error('Stream error:', err.message);
    });
  })
  .catch(err => {
    console.error('Request error:', err.message);
  });
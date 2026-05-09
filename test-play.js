const axios = require('axios');

const MODERN_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

async function extractFromPlayer(streamUrl) {
  console.log('Fetching player:', streamUrl.substring(0, 100) + '...');
  
  const headers = {
    'User-Agent': MODERN_UA,
    'Referer': 'https://vidsrc-embed.ru/',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  };

  try {
    const resp = await axios.get(streamUrl, { headers, timeout: 15000 });
    const html = resp.data;
    
    // Find m3u8 URLs
    const matches = html.match(/(https:\/\/[^\s"'<>]+\.m3u8[^\s"'<>]*)/g);
    if (matches) {
      console.log('\n=== HLS Found ===');
      matches.forEach(m => console.log(m.substring(0, 150)));
      return matches;
    }
    
    // Look for video.src
    const videoSrc = html.match(/video\.src\s*=\s*["']([^"']+)["']/);
    if (videoSrc) {
      console.log('\n=== video.src ===');
      console.log(videoSrc[1]);
      return [videoSrc[1]];
    }
    
    // Look for source()
    const sourceFn = html.match(/source\(["']([^"']+)["']/);
    if (sourceFn) {
      console.log('\n=== source() ===');
      console.log(sourceFn[1]);
      return [sourceFn[1]];
    }
    
    console.log('No m3u8 found in HTML');
    // Save HTML for debugging
    console.log('\n=== HTML snippet ===');
    console.log(html.substring(0, 2000));
    return [];
  } catch (err) {
    console.error('Error:', err.message);
    return [];
  }
}

// Test
(async () => {
  const streamUrl = 'https://cloudnestra.com/rcp/ZDhhYTFhZGRkM2ZlOWRjMjc5OTBhZjM5OTNmZGYyMmI6Y21aaldsaGpWVTU2WlhoUFdXZG9UbG8yVEcxbk16TlZkMGw2WkdaUk5YaEVOMlV2YkZaeE5qazJTVXBXTlRZMkwxRnJiRE5uYWxoamNsbDZXV2xuYm0xdmNHMDVjMWxtT0ZsTlpuY3JSa1ZEV1d0ME1uTklOek5OWW1sWlpIVnZPREpNWm5sYWIxVkRlRmx4VkU5V1owWlBNMG96VFRSSWRtcFlSWEZ3UkVzeFJFaEJURGd2WlZKblYyeGlTelV6TDI1T01pOHphbGhVZFhReVkxTkJabTF5V1RSeU1qTjNNMWxJUkZjeFQyTmpZMnAyT1RWQ1YzWkZUSFZzZDFneWIxVklkazV5Y3pJeVIyWkVRVzlVZFRWSVlXWkdhRVJpYzJaTFRuY3dRVXRCVWpObVJtdG1hMjVDYUdwc1UzazBNVWN3Ymk5VGRVVmpZMjlPZEVaRVJXaDZUWFpwYm5kTk5HVjNjVU5WVW01dk9YbFhVMWxCYjFsRFRGSm9jRXRRTUVzeWQybERjbll3TUM4M1IwMXRTVVo1Y0RoeGN6QmlaVTEwTkVKVmRUUTJlRGhvZVhJclFtbzVjRlY2Y0V0NlJtUjBXbFkwZW14RVVuZDRNa3A2VTJWYVpXdHRWWFU1TVZwTVMxQktkVVJFTVZsRVNXMWFjMUZ4ZURsSGFFUnpjREozU2s5dlpqaFBZamRuVUVzMFdUUlJZMnB1ZWs1NVduWjNZak4xTkZGME9UTk9OWFY1TVRGMVlVTktOMnBoVldoT1VGTlVjMEkxTjNwdVJYWTVOMFZIYkRGcFFWWTJORFpzY1haMWVIWTBlVnB0ZG05RE1HMXZVblJDZGxrNGNGSnRUbXBXTVd0NmRIaGtOWFJDU0VoTGNXc3JNRFpPV1V4VFltcGxUa0UzV1ZCVU4xWk1ZVVZSWlRrMFJWZHVabE5RVjFaR1RUbEJiMnRUWTBoUmIxWlZNU3N3UTBWV2VrdzBNbXhZUXpFNFRXSkhlalYzU25CNE5XcGlOVXBHZG1adWJYUnpiazFhUkZoUFYxSm1TMjlzY3pSQmExVmhWMHhDUm1KVFRURkpSSGx3V1RaMU0ybFhhakJETVhOalVrOUlZeXNyVTJoSVpUQXdhV3B1TjJGcVdEbHdOSFZ1TlhWSmRGSTBNQzkzTVRNMldXTTNlRWs0TTBKbVlteFVMMHAxWVdJME5rMXpTaTlGY1djNGRYbHZVVmt4YW04d1ZtWTRjMmhMTlhaeFlXbHJkVVp3T1V4R09YVXhNSFZEZUhCUFpFZHJWV3BOV0VaQmVVaHFObGRUWlhwSllsbHJOWEl3Y25kV1EwSjBkemwwYkdGNlUyaGtSRXhETXpKdE0ySnhOeXQ2ZDNkME0wb3pjMk5OWjJOUGFWZHhZalZIVUZaNlZrVTJXRTFUWkhNMlVXaFBaRE5OY0hkWE9FOVlXa2Q1VWpaQ1NXUjNZM3BJWnpseWJGcFNjWEZHZFRoek4zWmFRbkpvUzBGUmFrTk9kMnB5ZVd3NUt6QndOMlJGVFZGallVZHNhR05HTkZKVE16Y3hTbTF4WjNGRWNsTXJUbWRuUVVWRmQxcHFLelIzWkZaWlprUk9aSEJCZGk5TFRrdEhWbU50Tm05dk5YbGFSVEZaTjI5T2RUbFdNRVUzYW1sNlVtTndhbWQxVEVobGRHbDVXVEI1ZEVsbFp5OXdjRzQ1YW5wdlNtWkdlVFpLYmpBcll6aENTUzgwTTNSWFVVdHdNRk5GUTBSaU5teERlVEZxZDNwUVJEZFFaemR0U1Vac1dHWmFlVzlYUTJkV2RVc3hZWEp5V25GV1RuSklaV1JoVTJKTE1sTkxSakJXVDBzdlVTOXNNbGczWVRaV2RsQXhUV05wWm5sUldYWmhVRE5FTWxKUlkyNXNVM1pDYVVkVldXWjNUVGx6Tms5d1ZqbDFSaXREU0d0WVdERnBiSFJZZFhsck1FcFRkVFUwZEd0VVMxaHVZWFpaY0V0TVkxb3hTamhUVURkMVpUSm5Welo0U0cwMFEzUjFhRmxJTmtGdlYxWXpRM1F2WlZsVE5EVXplbkpGVFcwMVNXaHdSMVJ0Wkc4ck5XeDJWa014T1hwaGJHMUViSGRyVldGWVV6VlFabTlhU2xWTldYcHdjRkJTWmc9PQ--';
  
  const results = await extractFromPlayer(streamUrl);
})();
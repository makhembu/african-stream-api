const axios = require('axios');

const MODERN_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

// After getting the cloudnestra URL, extract the stream from it
async function extractFromPlayer(iframeSrc) {
  // Convert relative URL to full URL
  let playerUrl = iframeSrc;
  if (!playerUrl.startsWith('http')) {
    playerUrl = 'https:' + playerUrl;
  }
  
  console.log('Fetching player URL:', playerUrl.substring(0, 150) + '...');
  
  const headers = {
    'User-Agent': MODERN_UA,
    'Referer': 'https://vidsrc-embed.ru/',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
  };

  try {
    const resp = await axios.get(playerUrl, { headers, timeout: 15000 });
    const html = resp.data;
    
    // Look for m3u8 URLs in the player page
    const m3u8Matches = html.match(/(https?:\/\/[^\s"'\)]+\.m3u8[^<"'\)]*)/g);
    console.log('\nFound m3u8 URLs:', m3u8Matches);
    
    // Also look for video.src
    const videoSrcMatch = html.match(/video\.src\s*=\s*["']([^"']+)["']/);
    if (videoSrcMatch) console.log('video.src:', videoSrcMatch[1]);
    
    const sourceMatch = html.match(/source\(["']([^"']+)["']/);
    if (sourceMatch) console.log('source():', sourceMatch[1]);
    
    return m3u8Matches || [];
  } catch (err) {
    console.error('Error:', err.message);
    return [];
  }
}

// Test with the extracted URL
(async () => {
  const iframeSrc = '//cloudnestra.com/rcp/ODk4OWM3YjhjNjMyNDQ1ZjFkMGIyYzE5MzA1M2Q0Njc6WTNjM2JWcDBXR2h0Y1dwd2VsUXljVGxGYWxRek0wRnVaMWh1TW1oVlNubzBiR3N3YkVWU09GbHJTRUZNYkdGaWEwTTBUVlZUYURkRlJUQk1WR3BqWmt0dFRrRlVVMkZ0TkZGVG...';
  
  const results = await extractFromPlayer(iframeSrc);
  console.log('\n=== Final Results ===');
  console.log(results);
})();
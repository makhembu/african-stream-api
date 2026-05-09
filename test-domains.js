const axios = require('axios');

const MODERN_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

async function test() {
  // Try different vidsrc domains to find one that works
  const domains = ['vidsrc.me', 'vidsrc-embed.ru', 'vidsrc-embed.su', 'vidsrc.stream', 'vidsrc.to'];
  const movieId = 'tt41559856';
  
  for (const domain of domains) {
    const url = `https://${domain}/embed/movie/${movieId}`;
    console.log(`\n=== Trying ${domain} ===`);
    
    try {
      const resp = await axios.get(url, {
        headers: {
          'User-Agent': MODERN_UA,
          'Referer': `https://${domain}/`,
          'Accept': 'text/html,*/*'
        },
        timeout: 10000,
        validateStatus: () => true
      });
      
      // Look for any iframes or video sources
      const iframes = resp.data.match(/<iframe[^>]+src=["']([^"']+)["']/gi);
      console.log('Iframes found:', iframes?.length || 0);
      
      // Look for direct video sources
      const videos = resp.data.match(/<video[^>]+src=["']([^"']+)["']/gi);
      console.log('Videos found:', videos?.length || 0);
      
      const sources = resp.data.match(/<source[^>]+src=["']([^"']+\.(m3u8|mp4)[^"']*)["']/gi);
      console.log('Sources found:', sources?.length || 0);
      
      if (sources?.length) {
        console.log('SUCCESS!');
        console.log(sources[0]);
        break;
      }
    } catch (e) {
      console.log('Error:', e.message);
    }
  }
}

test().catch(console.error);
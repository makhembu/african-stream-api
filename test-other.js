const axios = require('axios');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

const domains = ['vidsrc-embed.ru', 'vidsrc-embed.su', 'vidsrc.stream', 'vidsrc.to'];

async function test() {
  const movie = 'tt41559856';
  
  for (const d of domains) {
    console.log('\n=== Testing', d, '===');
    try {
      const url = 'https://' + d + '/embed/movie/' + movie;
      const r = await axios.get(url, { 
        headers: { 'User-Agent': UA, 'Referer': 'https://' + d + '/', 'Accept': 'text/html' },
        timeout: 8000 
      });
      
      // Look for all iframes and sources
      const iframes = r.data.match(/<iframe[^>]+src=["']([^"']+)["']/gi);
      const sources = r.data.match(/<source[^>]+src=["']([^"']+\.(m3u8|mp4)[^"']*)["']/gi);
      
      console.log('Iframes:', iframes?.length || 0);
      console.log('Sources (m3u8/mp4):', sources?.length || 0);
      
      if (sources?.length) {
        console.log('FOUND:', sources[0]);
        break;
      }
    } catch (e) {
      console.log('Error:', e.message);
    }
  }
}

test();
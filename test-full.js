const axios = require('axios');

const MODERN_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

async function test() {
  const embedUrl = 'https://vidsrc.me/embed/movie/tt41559856';
  const resp = await axios.get(embedUrl, {
    headers: { 'User-Agent': MODERN_UA, 'Referer': 'https://vidsrc.me/', 'Accept': 'text/html' },
    timeout: 10000
  });
  
  // Look for any JS or data endpoints in the HTML
  console.log('=== All script/iframe/embed tags ===');
  const scripts = resp.data.match(/<(script|iframe|embed|video|source)[^>]*>/gi);
  if (scripts) scripts.forEach(s => console.log(s));
  
  // Look for any URLs
  console.log('\n=== All URLs ===');
  const urls = resp.data.match(/https?:\/\/[^\s"'<>\)]+/g);
  if (urls) urls.forEach(u => console.log(u.substring(0, 80)));
  
  // Get the embedded script content
  console.log('\n=== Inline scripts ===');
  const inline = resp.data.match(/<script[^>]*>([\s\S]*?)<\/script>/gi);
  if (inline) inline.forEach((s, i) => {
    if (s.length > 200 && s.includes('function')) {
      console.log(`Script ${i}:`, s.substring(0, 300));
    }
  });
}

test().catch(console.error);
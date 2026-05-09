const axios = require('axios');
const MODERN_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

const movieId = 'tt41559856';

async function getEmbed() {
  const domains = ['vidsrc.me', 'vidsrc-embed.ru', 'vidsrc-embed.su'];
  
  for (const domain of domains) {
    console.log('\nTrying:', domain);
    const url = `https://${domain}/embed/movie/${movieId}`;
    
    try {
      const resp = await axios.get(url, { 
        headers: { 
          'User-Agent': MODERN_UA, 
          'Referer': `https://${domain}/`,
          'Accept': 'text/html,*/*'
        },
        timeout: 15000 
      });
      
      const match = resp.data.match(/<iframe[^>]+src=["']([^"']*cloudnestra[^"']*)["']/);
      if (match) {
        console.log('SUCCESS! Stream:', match[1].substring(0, 80) + '...');
        return match[1];
      }
    } catch (e) {
      console.log('Error:', e.message);
    }
  }
  console.log('No domain worked');
}

getEmbed().then(url => {
  if (url) {
    console.log('\n=== Final Stream URL ===');
    console.log(url);
  }
});
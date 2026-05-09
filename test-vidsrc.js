const axios = require('axios');

const VIDSRC_DOMAINS = ['vidsrc-embed.ru', 'vidsrc-embed.su', 'vidsrcme.su', 'vsrc.su'];
const DEFAULT_DOMAIN = 'vidsrc-embed.ru';
const MODERN_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

async function extractStreamUrl(embedUrl) {
  const headers = {
    'User-Agent': MODERN_UA,
    'Referer': 'https://vidsrc-embed.ru/',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
    'Accept-Language': 'en-US,en;q=0.9',
  };

  const resp = await axios.get(embedUrl, { headers, timeout: 15000 });
  const html = resp.data;

  let streamUrl = null;
  let sources = [];
  let iframeSrc = null;

  // Extract iframe src with cloudnestra.com
  const iframeMatch = html.match(/<iframe[^>]+src=["']([^"']*cloudnestra\.com[^"']*)["']/i);
  if (iframeMatch) {
    iframeSrc = iframeMatch[1];
    streamUrl = iframeSrc;
  } else {
    // Fallback to video/source patterns
    const videoSrcMatch = html.match(/<video[^>]+src=["']([^"']+)["']/i);
    if (videoSrcMatch) streamUrl = videoSrcMatch[1];
    
    if (!streamUrl) {
      const sourceMatch = html.match(/<source[^>]+src=["']([^"']+\.(m3u8|mp4))["']/i);
      if (sourceMatch) streamUrl = sourceMatch[1];
    }
  }

  // Quality options
  const qualityMatches = html.matchAll(/<source[^>]+src=["']([^"']+)["'][^>]+label=["']([^"']+)["']/gi);
  for (const match of qualityMatches) {
    sources.push({ url: match[1], label: match[2] });
  }

  return { streamUrl, sources, iframeSrc };
}

// Test with a movie
(async () => {
  const testId = 'tt5433140'; // Fast X
  const embedUrl = `https://${DEFAULT_DOMAIN}/embed/movie/${testId}`;
  
  console.log('Testing embed URL:', embedUrl);
  
  try {
    const result = await extractStreamUrl(embedUrl);
    console.log('\n=== RESULT ===');
    console.log('streamUrl:', result.streamUrl ? result.streamUrl.substring(0, 200) + '...' : null);
    console.log('iframeSrc:', result.iframeSrc ? result.iframeSrc.substring(0, 100) + '...' : null);
    console.log('sources count:', result.sources.length);
    
    if (result.iframeSrc) {
      // Try to decode the base64 in the iframe src
      const rcpmatch = result.iframeSrc.match(/\/rcp\/([a-zA-Z0-9+/=]+)/);
      if (rcpmatch) {
        try {
          const decoded = Buffer.from(rcpmatch[1], 'base64').toString('utf8');
          console.log('\nDecoded player URL:', decoded);
        } catch (e) {
          console.log('Could not decode:', e.message);
        }
      }
    }
  } catch (err) {
    console.error('Error:', err.message);
  }
})();
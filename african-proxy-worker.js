/**
 * African Stream Proxy Worker (Cloudflare)
 * This worker adds the 'Referer: https://movies.123movies.hk/' header to requests.
 */

export default {
  async fetch(request, env, ctx) {
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
      'Access-Control-Allow-Headers': '*',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    const urlObj = new URL(request.url);
    const targetUrl = urlObj.searchParams.get('url');

    if (!targetUrl) {
      return new Response('Missing URL parameter', { status: 400, headers: corsHeaders });
    }

    const decodedUrl = decodeURIComponent(targetUrl);

    try {
      const headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Referer': 'https://movies.123movies.hk/',
        'Origin': 'https://movies.123movies.hk',
        'Accept': '*/*',
        'Accept-Language': 'en-US,en;q=0.9',
      };

      // Pass the Range header if requested by the browser
      const range = request.headers.get('range');
      if (range) {
        headers['Range'] = range;
      }

      const response = await fetch(decodedUrl, {
        method: 'GET',
        headers: headers,
        redirect: 'follow',
      });

      // Forward headers but replace CORS
      const responseHeaders = new Headers(response.headers);
      Object.entries(corsHeaders).forEach(([k, v]) => responseHeaders.set(k, v));
      
      // Ensure Cache control for better sequential playback
      responseHeaders.set('Cache-Control', 'public, max-age=3600');

      return new Response(response.body, {
        status: response.status,
        headers: responseHeaders,
      });

    } catch (error) {
      return new Response('Proxy Error: ' + error.message, { status: 502, headers: corsHeaders });
    }
  },
};

/**
 * StreamProvider API - Cloudflare Worker
 * Uses streamprovider.byteful.me for extraction + streaming proxy
 */

const STREAM_PROVIDER_URL = 'https://streamprovider.byteful.me';
const MODERN_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  'Access-Control-Allow-Headers': '*',
};

async function handleMovie(tmdb) {
  if (!tmdb) {
    return Response.json({ error: 'tmdb required' }, { status: 400, headers: corsHeaders });
  }

  try {
    const url = `${STREAM_PROVIDER_URL}/?tmdbId=${tmdb}`;
    const resp = await fetch(url, {
      headers: { 'User-Agent': MODERN_UA, 'Accept': 'application/json' },
    });

    const data = await resp.json();

    if (!data.url) {
      return Response.json({ success: false, error: 'No stream found' }, { status: 502, headers: corsHeaders });
    }

    return Response.json({
      success: true,
      type: 'movie',
      tmdb,
      streamUrl: data.url,
      referer: data.referer,
      source: 'streamprovider',
    }, { headers: corsHeaders });
  } catch (err) {
    return Response.json({ success: false, error: err.message }, { status: 500, headers: corsHeaders });
  }
}

async function handleTv(tmdb, season, episode) {
  if (!tmdb || !season || !episode) {
    return Response.json({ error: 'tmdb, season, and episode required' }, { status: 400, headers: corsHeaders });
  }

  try {
    const url = `${STREAM_PROVIDER_URL}/?tmdbId=${tmdb}&season=${season}&episode=${episode}`;
    const resp = await fetch(url, {
      headers: { 'User-Agent': MODERN_UA, 'Accept': 'application/json' },
    });

    const data = await resp.json();

    if (!data.url) {
      return Response.json({ success: false, error: 'No stream found' }, { status: 502, headers: corsHeaders });
    }

    return Response.json({
      success: true,
      type: 'tv',
      tmdb,
      season,
      episode,
      streamUrl: data.url,
      referer: data.referer,
      source: 'streamprovider',
    }, { headers: corsHeaders });
  } catch (err) {
    return Response.json({ success: false, error: err.message }, { status: 500, headers: corsHeaders });
  }
}

async function handlePlayer(tmdb, season, episode) {
  if (!tmdb) {
    return Response.json({ error: 'tmdb required' }, { status: 400, headers: corsHeaders });
  }

  try {
    let url = `${STREAM_PROVIDER_URL}/?tmdbId=${tmdb}`;
    if (season && episode) {
      url += `&season=${season}&episode=${episode}`;
    }

    const resp = await fetch(url, {
      headers: { 'User-Agent': MODERN_UA, 'Accept': 'application/json' },
    });

    const data = await resp.json();
    const streamUrl = data.url;

    if (!streamUrl) {
      return Response.json({ error: 'No stream found' }, { status: 502, headers: corsHeaders });
    }

    const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Stream Player</title>
  <link href="https://vjs.zencdn.net/8.0.4/video-js.css" rel="stylesheet">
  <script src="https://vjs.zencdn.net/8.0.4/video.min.js"></script>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { width: 100%; height: 100%; background: #000; }
    .video-container { width: 100%; height: 100%; }
    video { width: 100%; height: 100%; }
  </style>
</head>
<body>
  <div class="video-container">
    <video id="player" class="video-js vjs-big-play-centered" controls preload="auto" width="100%" height="100%">
      <source src="${streamUrl}" type="application/x-mpegURL">
    </video>
  </div>
  <script>
    var player = videojs('player');
  </script>
</body>
</html>`;

    return new Response(html, {
      headers: { ...corsHeaders, 'Content-Type': 'text/html' }
    });
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500, headers: corsHeaders });
  }
}

async function handleStreamProxy(request, targetUrl, referer = 'https://videostr.net/') {
  if (!targetUrl) {
    return Response.json({ error: 'url parameter required' }, { status: 400, headers: corsHeaders });
  }

  targetUrl = decodeURIComponent(targetUrl);

  const origin = referer?.replace(/\/$/, '') || 'https://videostr.net';
  
  const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
    'Referer': referer || 'https://videostr.net/',
    'Origin': origin,
    'Accept': '*/*',
    'Accept-Encoding': 'gzip, deflate, br',
  };

  const range = request.headers.get('range');
  if (range) {
    headers['Range'] = range;
  }

  try {
    const response = await fetch(targetUrl, {
      method: request.method,
      headers,
      redirect: 'follow',
    });

    const responseHeaders = new Headers(response.headers);
    Object.entries(corsHeaders).forEach(([k, v]) => responseHeaders.set(k, v));
    responseHeaders.set('Cache-Control', 'public, max-age=3600');
    responseHeaders.delete('content-encoding');

    return new Response(response.body, {
      status: response.status,
      headers: responseHeaders,
    });
  } catch (err) {
    return Response.json({ error: 'Proxy error: ' + err.message }, { status: 502, headers: corsHeaders });
  }
}

export default {
  async fetch(request, env, ctx) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    const urlObj = new URL(request.url);
    const path = urlObj.pathname;
    const params = urlObj.searchParams;

    if (path === '/movie') {
      return handleMovie(params.get('tmdb'));
    }

    if (path === '/tv') {
      return handleTv(params.get('tmdb'), params.get('season'), params.get('episode'));
    }

    if (path === '/player') {
      return handlePlayer(params.get('tmdb'), params.get('season'), params.get('episode'));
    }

    if (path === '/stream') {
      const url = params.get('url');
      const referer = params.get('referer') || 'https://videostr.net/';
      return handleStreamProxy(request, url, referer);
    }

    if (path === '/health' || path === '/') {
      return Response.json({
        status: 'ok',
        worker: 'stream-api',
        source: 'streamprovider.byteful.me',
        routes: ['/movie', '/tv', '/stream', '/player']
      }, { headers: corsHeaders });
    }

    return Response.json({
      error: 'Not found',
      routes: ['/movie', '/tv', '/stream', '/player']
    }, { status: 404, headers: corsHeaders });
  }
};
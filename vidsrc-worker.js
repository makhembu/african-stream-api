/**
 * vidsrc API Worker (Cloudflare)
 * Handles both embed URL extraction AND video streaming proxy
 * Everything in one worker - no separate API needed
 */

const VIDSRC_DOMAINS = ['vidsrc.me', 'vidsrc-embed.ru', 'vidsrc-embed.su', 'vidsrcme.su', 'vsrc.su'];
const DEFAULT_DOMAIN = 'vidsrc.me';
const MODERN_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

export default {
  async fetch(request, env, ctx) {
    const urlObj = new URL(request.url);
    const path = urlObj.pathname;
    const params = urlObj.searchParams;

    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, HEAD, POST, OPTIONS',
      'Access-Control-Allow-Headers': '*',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    // Route: /embed/movie?imdb=ID or tmdb=ID
    if (path.startsWith('/embed/movie')) {
      return this.handleMovieEmbed(params, corsHeaders);
    }

    // Route: /embed/tv?imdb=ID or tmdb=ID&season=N&episode=M
    if (path.startsWith('/embed/tv')) {
      return this.handleTvEmbed(params, corsHeaders);
    }

    // Route: /stream?url=... - proxy the video stream (for direct m3u8 URLs)
    if (path.startsWith('/stream')) {
      return this.handleStreamProxy(request, params, corsHeaders);
    }

    // Route: /player?src=... - return HTML page with embedded player
    if (path.startsWith('/player')) {
      return this.handlePlayer(params, corsHeaders);
    }

    // Route: /latest/movies?page=1
    if (path.startsWith('/latest/movies')) {
      return this.handleLatestMovies(params, corsHeaders);
    }

    // Route: /latest/tvshows?page=1
    if (path.startsWith('/latest/tvshows')) {
      return this.handleLatestTvShows(params, corsHeaders);
    }

    // Route: /latest/episodes?page=1
    if (path.startsWith('/latest/episodes')) {
      return this.handleLatestEpisodes(params, corsHeaders);
    }

    // Health check
    if (path === '/health' || path === '/') {
      return Response.json({ 
        status: 'ok', 
        worker: 'vidsrc-api',
        routes: [
          'GET /embed/movie?imdb=ID',
          'GET /embed/tv?imdb=ID&season=N&episode=M',
          'GET /stream?url=URL',
          'GET /player?src=EMBED_URL',
          'GET /latest/movies?page=N',
          'GET /latest/tvshows?page=N',
          'GET /latest/episodes?page=N'
        ]
      }, { headers: corsHeaders });
    }

    // Unknown route
    return Response.json({ 
      error: 'Not found',
      availableRoutes: [
        'GET /embed/movie?imdb=ID',
        'GET /embed/tv?imdb=ID&season=N&episode=M',
        'GET /stream?url=URL',
        'GET /player?src=EMBED_URL',
        'GET /latest/movies?page=N'
      ]
    }, { status: 404, headers: corsHeaders });
  }

  async handleMovieEmbed(params, corsHeaders) {
    const imdb = params.get('imdb');
    const tmdb = params.get('tmdb');
    const id = imdb || tmdb;

    if (!id) {
      return Response.json({ error: 'imdb or tmdb required' }, { status: 400, headers: corsHeaders });
    }

    const embedUrl = `https://${DEFAULT_DOMAIN}/embed/movie/${id.replace(/^\/+/, '')}`;

    try {
      const result = await this.extractStreamUrl(embedUrl);

      if (!result.streamUrl) {
        return Response.json({
          success: false,
          error: 'Could not extract stream URL',
          embedUrl
        }, { status: 502, headers: corsHeaders });
      }

      return Response.json({
        success: true,
        embedUrl,
        streamUrl: result.streamUrl,
        playerType: result.playerType,
        type: 'movie',
        id,
        playerUrl: `${new URL(request.url).origin}/player?src=${encodeURIComponent(result.streamUrl)}`
      }, { headers: corsHeaders });
    } catch (err) {
      return Response.json({ success: false, error: err.message }, { status: 500, headers: corsHeaders });
    }
  }

  async handleTvEmbed(params, corsHeaders) {
    const imdb = params.get('imdb');
    const tmdb = params.get('tmdb');
    const season = params.get('season');
    const episode = params.get('episode');
    const id = imdb || tmdb;

    if (!id) {
      return Response.json({ error: 'imdb or tmdb required' }, { status: 400, headers: corsHeaders });
    }

    let embedUrl;
    if (season && episode) {
      embedUrl = `https://${DEFAULT_DOMAIN}/embed/tv/${id.replace(/^\/+/, '')}/${season}-${episode}`;
    } else {
      embedUrl = `https://${DEFAULT_DOMAIN}/embed/tv/${id.replace(/^\/+/, '')}`;
    }

    try {
      const result = await this.extractStreamUrl(embedUrl);

      if (!result.streamUrl) {
        return Response.json({
          success: false,
          error: 'Could not extract stream URL',
          embedUrl
        }, { status: 502, headers: corsHeaders });
      }

      return Response.json({
        success: true,
        embedUrl,
        streamUrl: result.streamUrl,
        playerType: result.playerType,
        type: 'tv',
        id,
        season: season || null,
        episode: episode || null,
        playerUrl: `${new URL(request.url).origin}/player?src=${encodeURIComponent(result.streamUrl)}`
      }, { headers: corsHeaders });
    } catch (err) {
      return Response.json({ success: false, error: err.message }, { status: 500, headers: corsHeaders });
    }
  }

  async extractStreamUrl(embedUrl) {
    const headers = {
      'User-Agent': MODERN_UA,
      'Referer': 'https://vidsrc.me/',
      'Accept': 'text/html,application/xhtml+xml,*/*',
    };

    const resp = await fetch(embedUrl, { headers, redirect: 'follow' });
    const html = await resp.text();

    let iframeSrc = null;
    const iframeMatch = html.match(/<iframe[^>]+src=["']([^"']*cloudnestra\.com[^"']*)["']/i);
    if (iframeMatch) {
      iframeSrc = iframeMatch[1];
    }

    if (!iframeSrc) {
      return { streamUrl: null, playerType: null };
    }

    let fullIframeSrc = iframeSrc.startsWith('//') ? 'https:' + iframeSrc : iframeSrc;
    return { streamUrl: fullIframeSrc, playerType: 'cloudnestra' };
  }

  async handlePlayer(params, corsHeaders) {
    const src = params.get('src');
    if (!src) {
      return Response.json({ error: 'src parameter required' }, { status: 400, headers: corsHeaders });
    }

    const decodedSrc = decodeURIComponent(src);
    const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Video Player</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { width: 100%; height: 100%; overflow: hidden; background: #000; }
    iframe { width: 100%; height: 100%; border: none; }
  </style>
</head>
<body>
  <iframe id="player" src="${decodedSrc}" allowfullscreen allow="autoplay; fullscreen"></iframe>
</body>
</html>`;

    return new Response(html, {
      headers: { ...corsHeaders, 'Content-Type': 'text/html' }
    });
  }

  async handleStreamProxy(request, params, corsHeaders) {
    let targetUrl = params.get('url');
    if (!targetUrl) {
      return Response.json({ error: 'url parameter required' }, { status: 400, headers: corsHeaders });
    }

    targetUrl = decodeURIComponent(targetUrl);
    if (targetUrl.startsWith('//')) {
      targetUrl = 'https:' + targetUrl;
    }

    try {
      new URL(targetUrl);
    } catch {
      return Response.json({ error: 'Invalid URL' }, { status: 400, headers: corsHeaders });
    }

    const headers = {
      'User-Agent': MODERN_UA,
      'Referer': 'https://vidsrc.me/',
      'Accept': '*/*',
    };

    const range = request.headers.get('range');
    if (range) {
      headers['Range'] = range;
    }

    try {
      const response = await fetch(targetUrl, {
        method: request.method,
        headers,
        body: request.body,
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

  async handleLatestMovies(params, corsHeaders) {
    const page = parseInt(params.get('page') || '1');
    const url = `https://${DEFAULT_DOMAIN}/movies/latest/page-${page}.json`;

    try {
      const resp = await fetch(url, {
        headers: { 'User-Agent': MODERN_UA, 'Accept': 'application/json' }
      });
      const data = await resp.json();
      return Response.json(data, { headers: corsHeaders });
    } catch (err) {
      return Response.json({ error: err.message }, { status: 500, headers: corsHeaders });
    }
  }

  async handleLatestTvShows(params, corsHeaders) {
    const page = parseInt(params.get('page') || '1');
    const url = `https://${DEFAULT_DOMAIN}/tvshows/latest/page-${page}.json`;

    try {
      const resp = await fetch(url, {
        headers: { 'User-Agent': MODERN_UA, 'Accept': 'application/json' }
      });
      const data = await resp.json();
      return Response.json(data, { headers: corsHeaders });
    } catch (err) {
      return Response.json({ error: err.message }, { status: 500, headers: corsHeaders });
    }
  }

  async handleLatestEpisodes(params, corsHeaders) {
    const page = parseInt(params.get('page') || '1');
    const url = `https://${DEFAULT_DOMAIN}/episodes/latest/page-${page}.json`;

    try {
      const resp = await fetch(url, {
        headers: { 'User-Agent': MODERN_UA, 'Accept': 'application/json' }
      });
      const data = await resp.json();
      return Response.json(data, { headers: corsHeaders });
    } catch (err) {
      return Response.json({ error: err.message }, { status: 500, headers: corsHeaders });
    }
  }
};

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    // Route: /embed/movie?imdb=tt1234567 or /embed/movie/tt1234567
    if (path.startsWith('/embed/movie')) {
      return this.handleMovieEmbed(request, params, corsHeaders);
    }

    // Route: /embed/tv?imdb=tt1234567 or /embed/tv/tt1234567 or /embed/tv/tt1234567/1-1
    if (path.startsWith('/embed/tv')) {
      return this.handleTvEmbed(request, params, corsHeaders);
    }

    // Route: /stream?url=... - proxy the actual video stream
    if (path.startsWith('/stream')) {
      return this.handleStreamProxy(request, params, corsHeaders);
    }

    // Route: /latest/movies?page=1
    if (path.startsWith('/latest/movies')) {
      return this.handleLatestMovies(params, corsHeaders);
    }

    // Route: /latest/tvshows?page=1
    if (path.startsWith('/latest/tvshows')) {
      return this.handleLatestTvShows(params, corsHeaders);
    }

    // Route: /latest/episodes?page=1
    if (path.startsWith('/latest/episodes')) {
      return this.handleLatestEpisodes(params, corsHeaders);
    }

    // Health check
    if (path === '/health') {
      return Response.json({ status: 'ok', routes: ['/embed/movie', '/embed/tv', '/stream', '/latest/*'] }, { headers: corsHeaders });
    }

    // Unknown route
    return Response.json({ error: 'Not found', availableRoutes: [
      'GET /embed/movie?imdb=ID or tmdb=ID',
      'GET /embed/tv?imdb=ID or tmdb=ID&season=N&episode=M',
      'GET /stream?url=ENCODED_URL',
      'GET /latest/movies?page=N',
      'GET /latest/tvshows?page=N',
      'GET /latest/episodes?page=N'
    ]}, { status: 404, headers: corsHeaders });
  }

  async handleMovieEmbed(request, params, corsHeaders) {
    const imdb = params.get('imdb');
    const tmdb = params.get('tmdb');
    const subUrl = params.get('sub_url');
    const dsLang = params.get('ds_lang') || 'en';
    const autoplay = params.get('autoplay') || '1';

    const id = imdb || tmdb;
    if (!id) {
      return Response.json({ error: 'imdb or tmdb required' }, { status: 400, headers: corsHeaders });
    }

    // Build embed URL
    const domain = DEFAULT_DOMAIN;
    const embedUrl = `https://${domain}/embed/movie/${id.replace(/^\/+/, '')}`;

    try {
      // Fetch the embed page and extract video URL
      const result = await this.extractStreamUrl(embedUrl);

      if (!result.streamUrl) {
        return Response.json({ 
          success: false, 
          error: 'Could not extract stream URL',
          embedUrl: embedUrl,
          tried: VIDSRC_DOMAINS
        }, { status: 502, headers: corsHeaders });
      }

      // Build response with optional params
      const response = {
        success: true,
        embedUrl: embedUrl,
        streamUrl: result.streamUrl?.startsWith('//') ? 'https:' + result.streamUrl : result.streamUrl,
        playerType: result.playerType,
        sources: result.sources || [],
        type: 'movie',
        id: id,
        params: {
          sub_url: subUrl,
          ds_lang: dsLang,
          autoplay: autoplay
        }
      };

      return Response.json(response, { headers: corsHeaders });
    } catch (err) {
      return Response.json({ success: false, error: err.message }, { status: 500, headers: corsHeaders });
    }
  }

  async handleTvEmbed(request, params, corsHeaders) {
    const imdb = params.get('imdb');
    const tmdb = params.get('tmdb');
    const season = params.get('season');
    const episode = params.get('episode');
    const subUrl = params.get('sub_url');
    const dsLang = params.get('ds_lang') || 'en';
    const autoplay = params.get('autoplay') || '1';
    const autonext = params.get('autonext') || '0';

    const id = imdb || tmdb;
    if (!id) {
      return Response.json({ error: 'imdb or tmdb required' }, { status: 400, headers: corsHeaders });
    }

    const domain = DEFAULT_DOMAIN;
    let embedUrl;

    // If season and episode provided in format season-episode (e.g., 1-1)
    if (season && episode) {
      embedUrl = `https://${domain}/embed/tv/${id.replace(/^\/+/, '')}/${season}-${episode}`;
    } else {
      embedUrl = `https://${domain}/embed/tv/${id.replace(/^\/+/, '')}`;
    }

    try {
      const result = await this.extractStreamUrl(embedUrl);

      if (!result.streamUrl) {
        return Response.json({ 
          success: false, 
          error: 'Could not extract stream URL',
          embedUrl: embedUrl
        }, { status: 502, headers: corsHeaders });
      }

      const response = {
        success: true,
        embedUrl: embedUrl,
        streamUrl: result.streamUrl?.startsWith('//') ? 'https:' + result.streamUrl : result.streamUrl,
        playerType: result.playerType,
        sources: result.sources || [],
        type: 'tv',
        id: id,
        season: season || null,
        episode: episode || null,
        params: {
          sub_url: subUrl,
          ds_lang: dsLang,
          autoplay: autoplay,
          autonext: autonext
        }
      };

      return Response.json(response, { headers: corsHeaders });
    } catch (err) {
      return Response.json({ success: false, error: err.message }, { status: 500, headers: corsHeaders });
    }
  }

async extractStreamUrl(embedUrl) {
    const headers = {
      'User-Agent': MODERN_UA,
      'Referer': 'https://vidsrc.me/',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.9',
    };

    const resp = await fetch(embedUrl, { headers, redirect: 'follow' });
    const html = await resp.text();

    let iframeSrc = null;

    const iframeMatch = html.match(/<iframe[^>]+src=["']([^"']*cloudnestra\.com[^"']*)["']/i);
    if (iframeMatch) {
      iframeSrc = iframeMatch[1];
    }

    if (!iframeSrc) {
      return { streamUrl: null, sources: [], playerType: null };
    }

    let fullIframeSrc = iframeSrc.startsWith('//') ? 'https:' + iframeSrc : iframeSrc;

    // Fetch player page to get HLS stream
    const playerHeaders = {
      'User-Agent': MODERN_UA,
      'Referer': embedUrl,
      'Accept': 'text/html,application/xhtml+xml,*/*',
    };

    try {
      const playerResp = await fetch(fullIframeSrc, { headers: playerHeaders, redirect: 'follow' });
      const playerHtml = await playerResp.text();

      let streamUrl = null;
      const m3u8Match = playerHtml.match(/(https:\/\/[^\s"'<>\)]+\.m3u8[^\s"'<>\)]*)/);
      if (m3u8Match) {
        streamUrl = m3u8Match[1];
      }

      if (!streamUrl) {
        const videoSrc = playerHtml.match(/video\.src\s*=\s*["']([^"']+)["']/);
        if (videoSrc) streamUrl = videoSrc[1];
      }

      if (!streamUrl) {
        const sourceFn = playerHtml.match(/source\(["']([^"']+\.m3u8[^"']*)["']/);
        if (sourceFn) streamUrl = sourceFn[1];
      }

      return { streamUrl, sources: [], playerType: 'cloudnestra', iframeSrc: fullIframeSrc };
    } catch (e) {
      return { streamUrl: fullIframeSrc, sources: [], playerType: 'cloudnestra', iframeSrc: fullIframeSrc };
    }
  }
      } else {
        streamUrl = iframeSrc;
      }
    }

    // Pattern 2: Direct video/source tags
    if (!streamUrl) {
      const videoSrcMatch = html.match(/<video[^>]+src=["']([^"']+)["']/i);
      if (videoSrcMatch) {
        streamUrl = videoSrcMatch[1];
      }
    }

    if (!streamUrl) {
      const sourceMatch = html.match(/<source[^>]+src=["']([^"']+\.(m3u8|mp4))["']/i);
      if (sourceMatch) {
        streamUrl = sourceMatch[1];
      }
    }

    // Extract quality options if present
    if (!sources.length) {
      const qualityMatches = html.matchAll(/<source[^>]+src=["']([^"']+)["'][^>]+label=["']([^"']+)["']/gi);
      for (const match of qualityMatches) {
        sources.push({ url: match[1], label: match[2] });
      }
    }

    // Return the iframe URL - the player will handle the actual stream playback
    return { streamUrl: streamUrl || iframeSrc, sources, iframeSrc, playerUrl };
  }

async handleStreamProxy(request, params, corsHeaders) {
    let targetUrl = params.get('url');
    
    if (!targetUrl) {
      return Response.json({ error: 'url parameter required' }, { status: 400, headers: corsHeaders });
    }

    targetUrl = decodeURIComponent(targetUrl);

    // Handle relative URLs
    if (targetUrl.startsWith('//')) {
      targetUrl = 'https:' + targetUrl;
    }

    // Validate URL
    try {
      new URL(targetUrl);
    } catch {
      return Response.json({ error: 'Invalid URL' }, { status: 400, headers: corsHeaders });
    }

    const headers = {
      'User-Agent': MODERN_UA,
      'Referer': 'https://vidsrc-embed.ru/',
      'Origin': 'https://vidsrc-embed.ru',
      'Accept': '*/*',
      'Accept-Language': 'en-US,en;q=0.9',
    };

    // Pass through Range header for seeking
    const range = request.headers.get('range');
    if (range) {
      headers['Range'] = range;
    }

    try {
      const response = await fetch(targetUrl, {
        method: request.method,
        headers,
        body: request.body,
        redirect: 'follow',
      });

      const responseHeaders = new Headers(response.headers);
      
      // Add CORS headers
      Object.entries(corsHeaders).forEach(([k, v]) => responseHeaders.set(k, v));
      
      // Set cache policy
      responseHeaders.set('Cache-Control', 'public, max-age=3600');
      
      // Remove encoding to avoid compression issues
      responseHeaders.delete('content-encoding');

      return new Response(response.body, {
        status: response.status,
        headers: responseHeaders,
      });
    } catch (err) {
      return Response.json({ error: 'Proxy error: ' + err.message }, { status: 502, headers: corsHeaders });
    }
  }

    targetUrl = decodeURIComponent(targetUrl);

    // Validate URL
    try {
      new URL(targetUrl);
    } catch {
      return Response.json({ error: 'Invalid URL' }, { status: 400, headers: corsHeaders });
    }

    const headers = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Referer': 'https://vidsrc-embed.ru/',
      'Origin': 'https://vidsrc-embed.ru',
      'Accept': '*/*',
      'Accept-Language': 'en-US,en;q=0.9',
    };

    // Pass through Range header for seeking
    const range = request.headers.get('range');
    if (range) {
      headers['Range'] = range;
    }

    try {
      const response = await fetch(targetUrl, {
        method: request.method,
        headers,
        body: request.body,
        redirect: 'follow',
      });

      const responseHeaders = new Headers(response.headers);
      
      // Add CORS headers
      Object.entries(corsHeaders).forEach(([k, v]) => responseHeaders.set(k, v));
      
      // Set cache policy
      responseHeaders.set('Cache-Control', 'public, max-age=3600');
      
      // Remove encoding to avoid compression issues
      responseHeaders.delete('content-encoding');

      return new Response(response.body, {
        status: response.status,
        headers: responseHeaders,
      });
    } catch (err) {
      return Response.json({ error: 'Proxy error: ' + err.message }, { status: 502, headers: corsHeaders });
    }
  }

  async handleLatestMovies(params, corsHeaders) {
    const page = parseInt(params.get('page') || '1');
    const domain = DEFAULT_DOMAIN;
    const url = `https://${domain}/movies/latest/page-${page}.json`;

    try {
      const resp = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'application/json',
        }
      });
      
      const data = await resp.json();
      return Response.json(data, { headers: corsHeaders });
    } catch (err) {
      return Response.json({ error: err.message }, { status: 500, headers: corsHeaders });
    }
  }

  async handleLatestTvShows(params, corsHeaders) {
    const page = parseInt(params.get('page') || '1');
    const domain = DEFAULT_DOMAIN;
    const url = `https://${domain}/tvshows/latest/page-${page}.json`;

    try {
      const resp = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'application/json',
        }
      });
      
      const data = await resp.json();
      return Response.json(data, { headers: corsHeaders });
    } catch (err) {
      return Response.json({ error: err.message }, { status: 500, headers: corsHeaders });
    }
  }

  async handleLatestEpisodes(params, corsHeaders) {
    const page = parseInt(params.get('page') || '1');
    const domain = DEFAULT_DOMAIN;
    const url = `https://${domain}/episodes/latest/page-${page}.json`;

    try {
      const resp = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0;Win64;x64)AppleWebKit/537.36(KHTML,likeGecko)Chrome/120.0.0.0Safari/537.36',
          'Accept': 'application/json',
        }
      });
      
      const data = await resp.json();
      return Response.json(data, { headers: corsHeaders });
    } catch (err) {
      return Response.json({ error: err.message }, { status: 500, headers: corsHeaders });
    }
  }
};
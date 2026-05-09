const express = require('express');
const axios = require('axios');
const cors = require('cors');
const fs = require('fs');
const pathModule = require('path');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const API_BASE = 'https://h5-api.aoneroom.com/wefeed-h5api-bff';
const PLAY_API_BASE = 'https://movies.123movies.hk/wefeed-h5api-bff';

const MODERN_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36';

const AFRICAN_CATEGORIES = [
  { id: '4307848214843217008', label: 'SA Drama' },
  { id: '8216283712045280', label: 'Nollywood (Nigeria)' },
  { id: '2076266324048625696', label: 'Showmax Original' }
];

// ─── Token Management (Vercel/Netlify compatible) ────────────────────────────
const TOKEN_CACHE_FILE = pathModule.join(__dirname, '..', '.token-cache');

let _cachedTokens = [];
let _refreshInFlight = null;
const EXPIRY_BUFFER_SECS = 300;

/** Load token from cache file (JSON format) */
function loadTokensFromCache() {
  try {
    if (fs.existsSync(TOKEN_CACHE_FILE)) {
      const data = JSON.parse(fs.readFileSync(TOKEN_CACHE_FILE, 'utf8'));
      if (Array.isArray(data)) return data;
    }
  } catch (err) {
    // Silent fail
  }
  return [];
}

/** Save token to cache file (JSON format) */
function saveTokensToCache(tokens) {
  try {
    fs.writeFileSync(TOKEN_CACHE_FILE, JSON.stringify(tokens));
  } catch (err) {
    // Silent fail on read-only environments
  }
}

/** Decode the `exp` claim from a JWT without any external library */
function jwtExpiry(token) {
  try {
    const payload = token.split('.')[1];
    const decoded = JSON.parse(Buffer.from(payload, 'base64').toString('utf8'));
    return decoded.exp || 0;
  } catch {
    return 0;
  }
}

/** True when the token has expired (or is about to) */
function isExpired(exp) {
  return !exp || Math.floor(Date.now() / 1000) >= exp - EXPIRY_BUFFER_SECS;
}

/**
 * Self-healing token acquisition via Browserless.io.
 * Captures tokens by scraping the website and extracting from responses.
 * Auto-updates .token-cache without requiring env changes.
 */
async function captureTokenViaBrowserless() {
  try {
    const browserlessToken = process.env.BROWSERLESS_TOKEN;
    if (!browserlessToken) {
      console.warn('[token] BROWSERLESS_TOKEN not set - cannot auto-refresh');
      return null;
    }

    console.log('[token] Auto-refreshing token via Browserless.io...');
    
    // Use /content endpoint which is more reliable than /function
    const resp = await axios.post(
      `https://production-sfo.browserless.io/content?token=${browserlessToken}`,
      {
        url: 'https://movies.123movies.hk'
      },
      {
        headers: { 'Content-Type': 'application/json' },
        timeout: 70000
      }
    );

    const html = resp.data;
    if (!html) {
      console.warn('[token] No content returned from Browserless');
      return null;
    }

    // Extract token from HTML - look for JWT patterns or auth tokens
    let token = null;

    // Pattern 1: Authorization header in script tags or data attributes
    const authMatch = html.match(/authorization['":\s]+(['"`])([a-zA-Z0-9\-_.]+)\1/i);
    if (authMatch) {
      token = authMatch[2];
    }

    // Pattern 2: JWT token pattern (eyJ...)
    if (!token) {
      const jwtMatch = html.match(/["']?(eyJ[a-zA-Z0-9\-_\.]+)["']?/);
      if (jwtMatch) {
        token = jwtMatch[1];
      }
    }

    // Pattern 3: Look in window object or localStorage data
    if (!token) {
      const windowMatch = html.match(/window\.token\s*=\s*["']([^"']+)["']/i);
      if (windowMatch) {
        token = windowMatch[1];
      }
    }

    if (token && token.length > 20 && !token.includes('<')) {
      console.log(`[token] ✓ Auto-captured via Browserless: ${token.substring(0, 20)}...`);
      return token;
    } else {
      console.warn('[token] Could not extract valid token from page content');
      return null;
    }
  } catch (e) {
    console.error('[token] Browserless auto-refresh error:', e.message);
    return null;
  }
}

/**
 * Manual token refresh via Browserless smart-scrape.
 * Call this endpoint when token expires:
 *   GET /api/refresh-token-manual
 * 
 * Or use curl directly:
 * curl -X POST -H 'Content-Type: application/json' -d '{"url": "https://movies.123movies.hk", "formats": ["html"]}' \
 *   'https://production-sfo.browserless.io/smart-scrape?timeout=60000&token=YOUR_BROWSERLESS_TOKEN'
 */
app.get('/api/refresh-token-manual', async (req, res) => {
  const browserlessToken = process.env.BROWSERLESS_TOKEN;
  if (!browserlessToken) {
    return res.status(400).json({ 
      error: 'BROWSERLESS_TOKEN not configured',
      instruction: 'Set BROWSERLESS_TOKEN in .env'
    });
  }

  try {
    console.log('[manual-refresh] Calling Browserless smart-scrape...');
    const resp = await axios.post(
      `https://production-sfo.browserless.io/smart-scrape?timeout=60000&token=${browserlessToken}`,
      {
        url: 'https://movies.123movies.hk',
        formats: ['html']
      },
      { headers: { 'Content-Type': 'application/json' }, timeout: 70000 }
    );

    const html = resp.data?.data?.html;
    if (!html) {
      return res.status(500).json({ error: 'No HTML returned from Browserless' });
    }

    // Try to extract token from HTML
    let token = null;
    
    // Look for token in localStorage calls, cookies, or API responses embedded in HTML
    const tokenMatch = html.match(/["']?token["']?\s*[:=]\s*["']([a-zA-Z0-9\-_.]+)["']/i);
    if (tokenMatch) {
      token = tokenMatch[1];
    }

    if (token && token.length > 20) {
      _cachedToken = token;
      _cachedTokenExp = jwtExpiry(token);
      saveTokenToCache(token, _cachedTokenExp);
      
      return res.json({
        success: true,
        message: 'Token refreshed successfully',
        token: token.substring(0, 40) + '...',
        expiresAt: new Date(_cachedTokenExp * 1000).toISOString()
      });
    } else {
      return res.status(500).json({
        error: 'Could not extract token from HTML',
        message: 'The website may have changed its token storage method',
        rawHtmlLength: html.length
      });
    }
  } catch (err) {
    console.error('[manual-refresh] Error:', err.message);
    return res.status(500).json({ error: err.message });
  }
});


/**
 * Returns the best available token, auto-refreshing if needed.
 * Returns { token, source, allTokens } where allTokens is the pool
 */
async function getToken() {
  const now = Math.floor(Date.now() / 1000);

  // 1. Sync from file if memory is empty
  if (_cachedTokens.length === 0) {
    _cachedTokens = loadTokensFromCache();
  }

  // Filter out truly expired tokens
  _cachedTokens = _cachedTokens.filter(t => t.exp > now + EXPIRY_BUFFER_SECS);

  // If we have at least one valid token, return 
  if (_cachedTokens.length > 0) {
    return { token: _cachedTokens[0].token, source: 'cache', allTokens: _cachedTokens.map(t => t.token) };
  }

  // 3. Auto-refresh via Browserless (updates cache automatically)
  if (!_refreshInFlight) {
    _refreshInFlight = captureTokenViaBrowserless()
      .then(newToken => {
        if (newToken) {
          const exp = jwtExpiry(newToken);
          _cachedTokens.push({ token: newToken, exp });
          // Update cache file (no env changes needed)
          saveTokensToCache(_cachedTokens);
          console.log('[token] Cache updated with fresh token');
        }
        return newToken;
      })
      .catch(err => {
        console.error('[token] Auto-refresh failed:', err.message);
        return null;
      })
      .finally(() => { _refreshInFlight = null; });
  }

  const tokenStr = await _refreshInFlight;
  if (tokenStr) {
    return { token: tokenStr, source: 'browserless-auto', allTokens: _cachedTokens.map(t => t.token) };
  }

  return { token: null, source: 'none', allTokens: [] };
}

function makeHeaders(token, referer = 'https://movies.123movies.hk/') {
  const cleanToken = (token || '').replace(/^"|"$/g, '');
  const headers = {
    'Accept': 'application/json, text/plain, */*',
    'Accept-Language': 'en-US,en;q=0.9',
    'Origin': 'https://movies.123movies.hk',
    'Referer': referer,
    'User-Agent': MODERN_UA,
    'x-client-info': JSON.stringify({ timezone: 'Africa/Nairobi' }),
    'x-request-lang': 'en',
    'sec-ch-ua': '"Not(A:Brand";v="99", "Google Chrome";v="146", "Chromium";v="146"',
    'sec-ch-ua-mobile': '?0',
    'sec-ch-ua-platform': '"Windows"',
    'sec-fetch-dest': 'empty',
    'sec-fetch-mode': 'cors',
    'sec-fetch-site': 'same-origin',
  };

  if (cleanToken) {
    headers['Authorization'] = `Bearer ${cleanToken}`;
    headers['Cookie'] = `123Movies_token="${cleanToken}"; 123Movies_i18n_lang=en`;
  }

  return headers;
}

// ─── Routes ───────────────────────────────────────────────────────────────────

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', environment: process.env.NODE_ENV || 'development' });
});

// Token pool status — handy for debugging
app.get('/api/token', async (req, res) => {
  const { allTokens, source } = await getToken();
  
  res.json({
    source,
    poolSize: allTokens.length,
    pool: allTokens.map(t => ({
      tokenPreview: `${t.substring(0, 40)}...`,
      expiresAt: new Date(jwtExpiry(t) * 1000).toISOString(),
      ttlHours: Math.round((jwtExpiry(t) - Math.floor(Date.now() / 1000)) / 3600),
      expired: isExpired(jwtExpiry(t))
    })),
    cacheStatus: {
      memoryTokens: _cachedTokens.length,
      fileCacheExists: fs.existsSync(TOKEN_CACHE_FILE)
    }
  });
});

// Update token dynamically without restart
app.get('/api/set-token', (req, res) => {
  const { token } = req.query;
  if (!token) return res.status(400).send('Token query param required');
  
  const exp = jwtExpiry(token);
  if (isExpired(exp)) return res.status(400).send('Token is already expired or invalid');

  // Push to pool, filter out duplicates
  if (!_cachedTokens.find(t => t.token === token)) {
    _cachedTokens.push({ token, exp });
    saveTokensToCache(_cachedTokens);
  }

  res.json({
    success: true,
    message: 'Token added to rotation pool and persisted',
    expiresAt: new Date(exp * 1000).toISOString()
  });
});

// Generic Filter (supports country, channelId, etc.)
app.get('/api/filter', async (req, res) => {
  const { country, channelId = 1, page = 1, perPage = 20, sort = 'ForYou' } = req.query;
  const { token } = await getToken();
  
  try {
    const url = `${API_BASE}/subject/filter`;
    const body = {
      page: parseInt(page),
      perPage: parseInt(perPage),
      channelId: parseInt(channelId),
      country: country || "",
      sort: sort
    };
    const resp = await axios.post(url, body, { headers: makeHeaders(token) });
    res.json(resp.data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Staff Detail (Biography, Image)
app.get('/api/staff-detail', async (req, res) => {
  const { path } = req.query;
  if (!path) return res.status(400).json({ error: 'path (detailPath) is required' });
  const { token } = await getToken();
  
  try {
    const resp = await axios.get(`${API_BASE}/staff-detail?detailPath=${path}`, {
      headers: makeHeaders(token),
      timeout: 10000
    });
    res.json(resp.data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Staff Subjects (Filmography)
app.get('/api/staff-subjects', async (req, res) => {
  const { id, page = '1', perPage = '24' } = req.query;
  if (!id) return res.status(400).json({ error: 'id (staffId) is required' });
  const { token } = await getToken();
  
  try {
    const resp = await axios.get(`${API_BASE}/staff/subject-list?staffId=${id}&page=${page}&perPage=${perPage}`, {
      headers: makeHeaders(token),
      timeout: 10000
    });
    res.json(resp.data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Detail Recommendations (Related Content)
app.get('/api/detail-rec', async (req, res) => {
  const { id, page = '1', perPage = '12' } = req.query;
  if (!id) return res.status(400).json({ error: 'id (subjectId) is required' });
  const { token } = await getToken();
  
  try {
    const resp = await axios.get(`${API_BASE}/subject/detail-rec?subjectId=${id}&page=${page}&perPage=${perPage}`, {
      headers: makeHeaders(token),
      timeout: 10000
    });
    res.json(resp.data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// African movies aggregator
app.get('/api/african-movies', async (req, res) => {
  const page = req.query.page || '1';
  let allMovies = [];

  const { token } = await getToken();

  try {
    const movieMap = new Map();

    for (const cat of AFRICAN_CATEGORIES) {
      // Fetch 2 pages for each category to get more content
      for (const p of [1, 2]) {
        try {
          const resp = await axios.get(
            `${API_BASE}/ranking-list/content?id=${cat.id}&page=${p}&perPage=20`,
            { headers: makeHeaders(token) }
          );
          const list = resp.data?.data?.subjectList || resp.data?.data?.list || [];
          list.forEach(item => { 
            const id = item.subjectId || item.detailPath;
            if (id && !movieMap.has(id)) {
              item.originCategory = cat.label;
              movieMap.set(id, item);
            }
          });
        } catch (catErr) {
          console.warn(`[aggregator] Failed for ${cat.label} page ${p}:`, catErr.message);
        }
      }
    }
    const deduplicated = Array.from(movieMap.values());
    res.json({ success: true, count: deduplicated.length, data: deduplicated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Search endpoint — uses POST /subject/search (unrestricted, no country filter)
app.get('/api/search', async (req, res) => {
  const { q, page = '1', perPage = '30' } = req.query;
  if (!q) return res.status(400).json({ success: false, error: 'Search query (q) is required' });

  const { token } = await getToken();

  try {
    const resp = await axios.post(
      `${API_BASE}/subject/search`,
      { keyword: q.trim(), page: parseInt(page), perPage: parseInt(perPage) },
      { headers: makeHeaders(token), timeout: 10000 }
    );

    const pager = resp.data?.data?.pager || {};
    const results = resp.data?.data?.items || resp.data?.data?.subjectList || resp.data?.data?.list || [];

    // Deduplicate by subjectId
    const distinct = Array.from(
      new Map(results.map(item => [item.subjectId || item.detailPath, item])).values()
    );

    res.json({ success: true, count: distinct.length, hasMore: pager.hasMore || false, data: distinct });
  } catch (err) {
    console.error('[search] Error:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});


// Stream endpoint with Token Rotation
app.get('/api/stream', async (req, res) => {
  const { id, path, se = '', ep = '' } = req.query;

  try {
    let { allTokens, source } = await getToken();
    console.log(`[stream] Started with ${allTokens.length} tokens. id=${id} se=${se} ep=${ep}`);

    let validResp = null;
    let bestHeaders = null;

    // Helper functions
    const hasValidStreams = (data) => (data?.data?.streams?.length > 0 || data?.data?.hls?.length > 0);
    const isRestricted = (data) => (data?.data?.limited === true || data?.code === 1001);

    const primaryUrl = `${PLAY_API_BASE}/subject/play?subjectId=${id}&se=${se}&ep=${ep}&detailPath=${path}&lang=en`;
    const fallbackUrl = `${API_BASE}/subject/play?subjectId=${id}&se=${se}&ep=${ep}&detailPath=${path}&lang=en`;
    const playbackReferer = `https://movies.123movies.hk/movies/${path}?id=${id}&type=/movie/detail&detailSe=&detailEp=&lang=en`;

    // 1. Iterate through token pool
    for (const [index, tokenStr] of allTokens.entries()) {
      console.log(`[stream] Trying token ${index + 1}/${allTokens.length}...`);
      const headers = makeHeaders(tokenStr, playbackReferer);
      bestHeaders = headers;

      const resp = await axios.get(primaryUrl, { headers, timeout: 10000 }).catch(err => {
        console.warn(`[stream] Token ${index + 1} request failed: ${err.message}`);
        return null;
      });

      if (resp?.data && !isRestricted(resp.data) && hasValidStreams(resp.data)) {
        console.log(`[stream] ✓ Token ${index + 1} SUCCESS (${resp.data.data.streams?.length || 0} streams)`);
        validResp = resp;
        break;
      } else {
        const restricted = resp?.data?.limited || resp?.data?.code === 1001;
        const empty = resp && !hasValidStreams(resp.data);
        console.log(`[stream] Token ${index + 1} failed (limited=${restricted}, empty=${empty})`);
      }
    }

    // 2. If ALL known tokens failed, fetch a NEW one and try
    if (!validResp) {
      console.log(`[stream] ⚠ All ${allTokens.length} known tokens failed. Forcing a fresh token fetch...`);
      const freshToken = await captureTokenViaBrowserless();
      
      if (freshToken) {
        const exp = jwtExpiry(freshToken);
        if (!_cachedTokens.find(t => t.token === freshToken)) {
          _cachedTokens.push({ token: freshToken, exp });
          saveTokensToCache(_cachedTokens);
        }

        const headers = makeHeaders(freshToken, playbackReferer);
        bestHeaders = headers;
        
        console.log(`[stream] Trying brand new freshly scraped token...`);
        validResp = await axios.get(primaryUrl, { headers, timeout: 10000 }).catch(() => null);
      }
    }

    // 3. If STILL no valid streams, try the fallback url with the best headers
    if (!validResp || isRestricted(validResp.data) || !hasValidStreams(validResp.data)) {
      if (bestHeaders) {
        console.log(`[stream] Strategy 3: Trying fallback API endpoint...`);
        const fbResp = await axios.get(fallbackUrl, {
          headers: { ...bestHeaders, 'Referer': 'https://h5-api.aoneroom.com/' },
          timeout: 10000
        }).catch(err => {
          console.warn(`[stream] Fallback API failed: ${err.message}`);
          return null;
        });

        if (fbResp?.data && hasValidStreams(fbResp.data)) {
          console.log(`[stream] ✓ SUCCESS with fallback API endpoint`);
          validResp = fbResp;
        } else {
           // We'll just return validResp if it exists, otherwise fbResp
           if (!validResp && fbResp) validResp = fbResp;
        }
      }
    }

    let resp = validResp;

    // Rewrite stream URLs to use our proxy (Cloudflare Worker or local)
    if (resp?.data?.data?.streams && resp.data.data.streams.length > 0) {
      const host = req.get('host');
      const protocol = req.protocol === 'https' || req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http';
      
      // Use PROXY_BASE_URL from env if set, otherwise default to our new Cloudflare Worker
      const defaultProxy = 'https://african-proxy.shelflix.workers.dev';
      const proxyBase = (process.env.PROXY_BASE_URL || defaultProxy).replace(/\/$/, '');

      resp.data.data.streams = resp.data.data.streams.map(s => {
        if (s.url) {
          s.originalUrl = s.url;
          // Cloudflare worker expects endpoint/?url=...
          // Our local proxy expects endpoint?url=...
          const connector = proxyBase.includes('workers.dev') ? '/?url=' : '?url=';
          s.url = `${proxyBase}${connector}${encodeURIComponent(s.url)}`;
        }
        return s;
      });
    }

    // --- SUBTITLE EXTRACTION ---
    // Try to fetch captions if we have a stream ID
    const firstStream = resp?.data?.data?.streams?.[0];
    const streamId = firstStream?.id;

    if (streamId) {
      try {
        const captionUrl = `${API_BASE}/subject/caption?format=MP4&id=${streamId}&subjectId=${id}&detailPath=${path}`;
        const capResp = await axios.get(captionUrl, { headers: makeHeaders(token), timeout: 5000 });
        if (capResp.data?.success || capResp.data?.code === 0) {
          resp.data.data.subtitles = capResp.data.data?.captions || [];
        }
      } catch (capErr) {
        console.warn(`[stream] Caption fetch failed: ${capErr.message}`);
      }
    }

    res.json(resp?.data || { error: 'No streams available', statusCode: 'UNAVAILABLE' });
  } catch (err) {
    console.error('[stream] Error:', err.message);
    if (err.response) {
      console.error('[stream] Upstream status:', err.response.status);
      console.error('[stream] Upstream body:', JSON.stringify(err.response.data));
    }
    res.status(500).json({ error: err.message });
  }
});

// Comments endpoint
app.get('/api/comments', async (req, res) => {
  const { id, page = '', perPage = '12' } = req.query;
  const { token } = await getToken();
  const url = `https://h5-api.aoneroom.com/wefeed-h5-bff/post/list/subject?id=${id}&page=${page}&perPage=${perPage}`;

  try {
    const resp = await axios.get(url, {
      headers: makeHeaders(token),
      timeout: 10000
    });
    res.json(resp.data);
  } catch (err) {
    console.error('[comments] Error:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Video Proxy - Pipe stream with required headers
app.get('/api/proxy-video', async (req, res) => {
  const { url: targetUrl } = req.query;
  if (!targetUrl) return res.status(400).send('URL required');

  const headers = {
    'Referer': 'https://movies.123movies.hk/',
    'Origin': 'https://movies.123movies.hk',
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  };

  if (req.headers.range) {
    headers['Range'] = req.headers.range;
  }

  try {
    const https = require('https');
    const { URL } = require('url');
    const parsedUrl = new URL(targetUrl);

    const options = {
      method: 'GET',
      hostname: parsedUrl.hostname,
      path: parsedUrl.pathname + parsedUrl.search,
      headers: { ...headers }
    };

    const proxyReq = https.request(options, (proxyRes) => {
      console.log(`[proxy-video] Upstream Response: ${proxyRes.statusCode}`);
      
      // Copy essential headers
      res.status(proxyRes.statusCode);
      const h = proxyRes.headers;
      if (h['content-type']) res.set('Content-Type', h['content-type']);
      if (h['content-length']) res.set('Content-Length', h['content-length']);
      if (h['accept-ranges']) res.set('Accept-Ranges', h['accept-ranges']);
      if (h['content-range']) res.set('Content-Range', h['content-range']);
      
      // Add CORS
      res.set('Access-Control-Allow-Origin', '*');

      proxyRes.pipe(res);
    });

    proxyReq.on('error', (err) => {
      console.error('[proxy-video] Request Error:', err.message);
      if (!res.headersSent) res.status(500).send(`Proxy Error: ${err.message}`);
    });

    proxyReq.setTimeout(30000, () => {
      console.error('[proxy-video] Request Timeout');
      proxyReq.destroy();
      if (!res.headersSent) res.status(504).send('Proxy Timeout');
    });

    proxyReq.end();

  } catch (err) {
    console.error('[proxy-video] Fatal Error:', err.message);
    res.status(500).send(`Fatal Proxy Error: ${err.message}`);
  }
});

// Detail endpoint
app.get('/api/detail', async (req, res) => {
  const { path } = req.query;
  const { token } = await getToken();
  try {
    const resp = await axios.get(`${API_BASE}/detail?detailPath=${path}`, {
      headers: makeHeaders(token),
      timeout: 10000
    });
    res.json(resp.data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Caption endpoint
app.get('/api/caption', async (req, res) => {
  const { id, subjectId, path } = req.query; // id here is streamId
  const { token } = await getToken();
  try {
    const url = `${API_BASE}/subject/caption?format=MP4&id=${id}&subjectId=${subjectId}&detailPath=${path}`;
    const resp = await axios.get(url, {
      headers: makeHeaders(token),
      timeout: 10000
    });
    res.json(resp.data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Subtitle Proxy & SRT to VTT Converter
app.get('/api/proxy-subtitle', async (req, res) => {
  const { url: targetUrl } = req.query;
  if (!targetUrl) return res.status(400).send('URL required');

  try {
    const headers = {
      'Referer': 'https://movies.123movies.hk/',
      'Origin': 'https://movies.123movies.hk',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    };

    const resp = await axios.get(targetUrl, { headers, responseType: 'text', timeout: 10000 });
    let content = resp.data;

    if (targetUrl.toLowerCase().includes('.srt') || !content.trim().startsWith('WEBVTT')) {
      // Very basic SRT to VTT conversion
      content = 'WEBVTT\n\n' + content
        .replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2'); // Change SRT comma to VTT dot
    }

    res.set('Content-Type', 'text/vtt');
    res.set('Access-Control-Allow-Origin', '*');
    res.send(content);
  } catch (err) {
    console.error('[proxy-subtitle] Error:', err.message);
    res.status(500).send(`Subtitle Proxy Error: ${err.message}`);
  }
});

// Video Proxy removed - CDNs are blocking server-side proxies.
// Extraction remains successful. Use these URLs in a player with Referer: https://movies.123movies.hk/

// Export for Vercel (serverless)
module.exports = app;

// Local dev server
if (require.main === module) {
  const PORT = process.env.PORT || 3005;
  app.listen(PORT, () => console.log(`African API Proxy running on http://localhost:${PORT}`));
}

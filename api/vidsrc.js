const express = require('express');
const axios = require('axios');
const cors = require('cors');
const { spawn } = require('child_process');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

const MODERN_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

const STREAM_PROVIDER_URL = 'https://streamprovider.byteful.me';

async function extractStreamProvider(tmdbId, season = null, episode = null) {
  let url = `${STREAM_PROVIDER_URL}/?tmdbId=${tmdbId}`;
  if (season) url += `&season=${season}&episode=${episode}`;
  
  const resp = await axios.get(url, { timeout: 20000 });
  
  if (resp.data && resp.data.url) {
    return {
      success: true,
      stream: {
        playlist: resp.data.url,
      },
      referer: resp.data.referer || 'https://videostr.net/',
      source: 'streamprovider',
    };
  }
  
  throw new Error('No stream found');
}
  return new Promise((resolve, reject) => {
    const baseDir = path.join(__dirname, '..');
    const args = [path.join(baseDir, 'vidlink_extractor.js'), tmdbId];
    if (season) args.push(season, episode);
    
    const proc = spawn('node', args, { cwd: baseDir });
    
    let output = '';
    let error = '';
    
    proc.stdout.on('data', (data) => { output += data; });
    proc.stderr.on('data', (data) => { error += data; });
    
    proc.on('close', (code) => {
      if (code !== 0) {
        reject(new Error(error || 'Process exited with code ' + code));
        return;
      }
      
      // Parse the output for stream URL
      const streamMatch = output.match(/Stream URL: (https?:\/\/[^\n]+)/);
      if (streamMatch) {
        resolve({ streamUrl: streamMatch[1], raw: output });
      } else {
        resolve({ raw: output });
      }
    });
    
    proc.on('error', reject);
  });
}

// ─── Routes ───────────────────────────────────────────────────────────────────

app.get('/health', (req, res) => {
  res.json({ status: 'ok', routes: ['/vidlink/movie', '/vidlink/tv', '/stream'] });
});

// GET /vidlink/movie?tmdb=123456
app.get('/vidlink/movie', async (req, res) => {
  const { tmdb } = req.query;
  
  if (!tmdb) {
    return res.status(400).json({ error: 'tmdb required' });
  }
  
  try {
    const result = await extractStreamProvider(tmdb);
    
    return res.json({
      success: true,
      type: 'movie',
      tmdb,
      streamUrl: result.stream.playlist,
      source: result.source,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /vidlink/tv?tmdb=123456&season=1&episode=1
app.get('/vidlink/tv', async (req, res) => {
  const { tmdb, season, episode } = req.query;
  
  if (!tmdb || !season || !episode) {
    return res.status(400).json({ error: 'tmdb, season, and episode required' });
  }
  
  try {
    const result = await extractStreamProvider(tmdb, season, episode);
    
    return res.json({
      success: true,
      type: 'tv',
      tmdb,
      season,
      episode,
      streamUrl: result.stream.playlist,
      source: result.source,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});
    
    if (result.streamUrl) {
      return res.json({
        success: true,
        type: 'tv',
        tmdb,
        season,
        episode,
        streamUrl: result.streamUrl
      });
    } else {
      return res.status(502).json({ success: false, error: 'No stream found', output: result.raw });
    }
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /player?tmdb=123456 or /player?tmdb=123456&season=1&episode=1
app.get('/player', async (req, res) => {
  const { tmdb, season, episode } = req.query;
  
  if (!tmdb) {
    return res.status(400).send('tmdb required');
  }
  
  try {
    const data = await extractVidlink(tmdb, season, episode);
    
    if (!data.stream?.playlist) {
      return res.status(502).send('No stream found');
    }
    
    const streamUrl = data.stream.playlist;
    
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
    
    res.set('Content-Type', 'text/html');
    res.send(html);
  } catch (err) {
    res.status(500).send('Error: ' + err.message);
  }
});
app.get('/stream', async (req, res) => {
  let targetUrl = req.query.url;
  
  if (!targetUrl) {
    return res.status(400).json({ error: 'url parameter required' });
  }

  targetUrl = decodeURIComponent(targetUrl);
  
  // Extract custom headers from URL query params
  let customHeaders = {};
  let host = '';
  
  try {
    const urlObj = new URL(targetUrl);
    const headersParam = urlObj.searchParams.get('headers');
    host = urlObj.searchParams.get('host') || '';
    
    if (headersParam) {
      customHeaders = JSON.parse(headersParam);
      // Remove params from URL
      urlObj.searchParams.delete('headers');
      urlObj.searchParams.delete('host');
      targetUrl = urlObj.toString();
    }
  } catch (e) {
    // Ignore parse errors
  }

  const headers = {
    'User-Agent': MODERN_UA,
    'Referer': customHeaders.referer || 'https://videostr.net/',
    'Origin': customHeaders.origin || 'https://videostr.net',
    'Accept': '*/*',
  };
  
  if (host) {
    const hostHeader = host.replace(/^https?:\/\//, '');
    headers['Host'] = hostHeader;
  }

  if (req.headers.range) {
    headers['Range'] = req.headers.range;
  }

  try {
    const response = await axios.get(targetUrl, {
      headers,
      responseType: 'stream',
      timeout: 30000,
      validateStatus: () => true,
    });

    res.status(response.status);
    if (response.headers['content-type']) res.set('Content-Type', response.headers['content-type']);
    if (response.headers['content-length']) res.set('Content-Length', response.headers['content-length']);
    if (response.headers['accept-ranges']) res.set('Accept-Ranges', response.headers['accept-ranges']);
    if (response.headers['content-range']) res.set('Content-Range', response.headers['content-range']);
    res.set('Access-Control-Allow-Origin', '*');
    res.set('Access-Control-Expose-Headers', 'Content-Length, Content-Range, Accept-Ranges');

    response.data.pipe(res);
  } catch (err) {
    res.status(502).json({ error: 'Proxy error: ' + err.message });
  }
});

    res.status(response.status);
    if (response.headers['content-type']) res.set('Content-Type', response.headers['content-type']);
    if (response.headers['content-length']) res.set('Content-Length', response.headers['content-length']);
    if (response.headers['accept-ranges']) res.set('Accept-Ranges', response.headers['accept-ranges']);
    if (response.headers['content-range']) res.set('Content-Range', response.headers['content-range']);
    res.set('Access-Control-Allow-Origin', '*');
    response.data.pipe(res);
  } catch (err) {
    res.status(502).json({ error: 'Proxy error: ' + err.message });
  }
});

module.exports = app;

if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log(`Vidlink API running on http://localhost:${PORT}`));
}
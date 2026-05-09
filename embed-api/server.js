const express = require('express');
const axios = require('axios');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const EMBED_SOURCES = [
  { id: 'vidpop', name: 'VidPop', base: 'https://www.vidpop.xyz/embed/' },
  { id: '2embed', name: '2Embed', base: 'https://www.2embed.online/embed/' },
  { id: 'vidsrc', name: 'VidSrc', base: 'https://vidsrc.me/embed/' },
  { id: 'cinemaos', name: 'Cinemaos', base: 'https://cinemaos.tech/player/' },
  { id: 'autoembed', name: 'AutoEmbed', base: 'https://player.autoembed.cc/embed/' },
];

function buildEmbedUrl(tmdbId, type = 'movie', season = null, episode = null) {
  for (const source of EMBED_SOURCES) {
    try {
      if (type === 'tv' && season && episode) {
        return `${source.base}tv/${tmdbId}/${season}/${episode}`;
      }
      return `${source.base}movie/${tmdbId}`;
    } catch {
      continue;
    }
  }
  return EMBED_SOURCES[0].base + (type === 'tv' ? `tv/${tmdbId}/${season}/${episode}` : `movie/${tmdbId}`);
}

app.get('/health', (req, res) => {
  res.json({ status: 'ok', sources: EMBED_SOURCES.length });
});

app.get('/movie', (req, res) => {
  const { tmdb } = req.query;
  if (!tmdb) return res.status(400).json({ error: 'tmdb required' });
  
  const embedUrl = buildEmbedUrl(tmdb, 'movie');
  res.json({
    success: true,
    type: 'movie',
    tmdb,
    embedUrl,
    sources: EMBED_SOURCES,
  });
});

app.get('/tv', (req, res) => {
  const { tmdb, season, episode } = req.query;
  if (!tmdb || !season || !episode) {
    return res.status(400).json({ error: 'tmdb, season, episode required' });
  }
  
  const embedUrl = buildEmbedUrl(tmdb, 'tv', season, episode);
  res.json({
    success: true,
    type: 'tv',
    tmdb,
    season,
    episode,
    embedUrl,
    sources: EMBED_SOURCES,
  });
});

app.get('/player', (req, res) => {
  const { tmdb, season, episode } = req.query;
  if (!tmdb) return res.status(400).json({ error: 'tmdb required' });
  
  const embedUrl = buildEmbedUrl(tmdb, season ? 'tv' : 'movie', season, episode);
  const tmdbId = parseInt(tmdb, 10);
  
  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Stream Player</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { width: 100%; height: 100%; background: #000; overflow: hidden; }
    iframe { width: 100%; height: 100%; border: none; }
  </style>
</head>
<body>
  <iframe src="${embedUrl}" allowfullscreen allow="autoplay; fullscreen; picture-in-picture"></iframe>
</body>
</html>`;
  
  res.set('Content-Type', 'text/html');
  res.send(html);
});

app.get('/sources', (req, res) => {
  res.json(EMBED_SOURCES);
});

module.exports = app;

if (require.main === module) {
  const PORT = process.env.PORT || 3002;
  app.listen(PORT, () => console.log(`Embed API on http://localhost:${PORT}`));
}
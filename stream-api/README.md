# Stream API

Free movie & TV streaming API using StreamProvider.

## Endpoints

### GET /movie
Get movie stream URL by TMDB ID.

```
GET /movie?tmdb=385687
```

**Response:**
```json
{
  "success": true,
  "type": "movie",
  "tmdb": "385687",
  "streamUrl": "https://frostcomet5.pro/file2/...",
  "source": "streamprovider"
}
```

### GET /tv
Get TV show stream URL by TMDB ID, season, and episode.

```
GET /tv?tmdb=1399&season=1&episode=1
```

**Response:**
```json
{
  "success": true,
  "type": "tv",
  "tmdb": "1399",
  "season": "1",
  "episode": "1",
  "streamUrl": "https://nightbreeze17.site/...",
  "source": "streamprovider"
}
```

### GET /stream
Proxy video stream (for playing m3u8 URLs).

```
GET /stream?url=ENCODED_M3U8_URL
```

### GET /player
Return HTML5 video player page.

```
GET /player?tmdb=385687
```

Or for TV:
```
GET /player?tmdb=1399&season=1&episode=1
```

## Usage

### Local (Node.js)
```bash
cd stream-api
npm install
npm start
```

### Cloudflare Worker
```bash
wrangler deploy worker.js
```

## Demo
- Local: `http://localhost:3001/movie?tmdb=385687`
- Cloudflare: `https://your-worker-subdomain.workers.dev/movie?tmdb=385687`
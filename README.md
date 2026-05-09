# African Stream API — Express API for African Streaming Content

A comprehensive Express API server wrapping the WeFeed/123Movies API for African content. Supports search, filtering, streaming with token rotation, staff/filmography data, captions, comments, and subtitle proxying (SRT-to-VTT). Includes a vidsrc sub-application for extracting streams from Vidlink.pro and StreamProvider via Go WASM-based token generation.

## Quick Start

```bash
git clone https://github.com/makhembu/african-stream-api
cd african-api
cp .env.example .env
npm install
npm start
# Server running at http://localhost:3005
```

Requires `AUTH_TOKEN` and optionally `BROWSERLESS_TOKEN` in `.env`.

## API

### Main API (`/api`)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/health` | System status and environment |
| GET | `/api/search?q=query&page=&perPage=` | Search movies and shows by keyword |
| GET | `/api/filter?country=&channelId=&page=&perPage=&sort=` | Filter by country, channel, sort |
| GET | `/api/detail?path=` | Content metadata by detail path |
| GET | `/api/stream?id=&path=&se=&ep=` | Streaming URL with token rotation and fallback |
| GET | `/api/african-movies?page=` | Aggregated SA + Nollywood + Showmax content |
| GET | `/api/staff-detail?path=` | Staff biography |
| GET | `/api/staff-subjects?id=&page=&perPage=` | Staff filmography |
| GET | `/api/detail-rec?id=&page=&perPage=` | Related recommendations |
| GET | `/api/comments?id=&page=&perPage=` | User comments |
| GET | `/api/caption?id=&subjectId=&path=` | Stream subtitles |
| GET | `/api/proxy-video?url=` | Direct video proxy |
| GET | `/api/proxy-subtitle?url=` | Subtitle proxy with SRT-to-VTT conversion |
| GET | `/api/refresh-token-manual` | Manual token refresh via Browserless.io |

### Vidsrc API (`/vidlink`)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/vidlink/movie?tmdb=ID` | Stream from StreamProvider |
| GET | `/vidlink/tv?tmdb=ID&season=N&episode=M` | TV episode stream |
| GET | `/player?tmdb=ID&season=&episode=` | HTML video.js player page |
| GET | `/stream?url=URL` | Generic video proxy |

## Architecture

```
Client -> Express API -> WeFeed/123Movies API
                   -> Token rotation pool
                   -> Browserless.io auto-refresh
                   -> Go WASM Vidlink extraction
```

## Features

- **Token rotation** — maintains a pool of JWT tokens, tries each until valid response
- **Auto-token-refresh** — automatically scrapes fresh tokens via Browserless.io when all expire
- **Token persistence** — cached to `.token-cache` for restart survival
- **Dual fallback strategy** — primary API -> secondary -> fresh token -> fallback URL
- **Subtitle proxying** — fetches captions, SRT-to-VTT conversion
- **Go WASM extraction** — compiled Go + libsodium for Vidlink.pro token generation
- **Deduplication** — all list endpoints deduplicate by `subjectId`
- **Multi-platform** — deployable on Vercel, Netlify, Cloudflare Workers, or local

## Deployment

```bash
vercel deploy           # Vercel
netlify deploy          # Netlify
npx wrangler deploy     # Cloudflare Worker (stream-worker.js)
npm start               # Local on port 3005
```

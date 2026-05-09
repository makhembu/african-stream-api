const axios = require('axios');

const API_BASE = 'https://h5-api.aoneroom.com/wefeed-h5api-bff';

async function fetchGuestToken() {
  const resp = await axios.post(
    `${API_BASE}/user/guest`,
    {},
    {
      headers: {
        'Referer': 'https://movies.123movies.hk/',
        'Origin': 'https://movies.123movies.hk',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'application/json, text/plain, */*',
        'Content-Type': 'application/json',
      }
    }
  );
  return resp.data?.data?.token || resp.data?.token;
}

async function tryUrl(token, path) {
    console.log(`Trying: ${path}`);
    try {
        const url = `${API_BASE}${path}`;
        const resp = await axios.get(url, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Referer': 'https://movies.123movies.hk/',
                'Origin': 'https://movies.123movies.hk',
                'User-Agent': 'Mozilla/5.0'
            }
        });
        console.log('SUCCESS:', path, 'Status:', resp.status, 'Items:', resp.data?.data?.items?.length);
        return true;
    } catch (err) {
        console.log('FAILED:', path, 'Status:', err.response?.status);
        return false;
    }
}

async function run() {
    const token = await fetchGuestToken();
    if (!token) return console.log('No token');

    const paths = [
        '/subject/filter?channelId=1&country=Kenya&page=1&perPage=20&sort=ForYou',
        '/subject/filter-list?channelId=1&country=Kenya',
        '/subject/list?channelId=1&country=Kenya',
        '/subject/subject-filter?channelId=1&country=Kenya',
        '/ranking-list/content?rankingId=Kenya', // Just guessing
    ];

    for (const p of paths) {
        if (await tryUrl(token, p)) break;
    }
}

run();

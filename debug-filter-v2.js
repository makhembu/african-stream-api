const axios = require('axios');

const BASE_H5 = 'https://h5-api.aoneroom.com/wefeed-h5api-bff';
const BASE_MOVIES = 'https://movies.123movies.hk/wefeed-h5api-bff';

async function fetchToken(base) {
    console.log(`\nFetching token from: ${base}`);
    try {
        const resp = await axios.post(`${base}/user/guest`, {}, {
            headers: {
                'Referer': 'https://movies.123movies.hk/',
                'Origin': 'https://movies.123movies.hk',
                'User-Agent': 'Mozilla/5.0',
                'Content-Type': 'application/json'
            }
        });
        const token = resp.data?.data?.token || resp.data?.token;
        console.log(`SUCCESS: Token found via ${base}`);
        return token;
    } catch (err) {
        console.log(`FAILED: Token via ${base} - Status: ${err.response?.status}`);
        return null;
    }
}

async function testFilter(token, base, method = 'GET') {
    const path = '/subject/filter';
    const params = { page: 1, perPage: 20, channelId: 1, country: "Kenya", sort: "ForYou" };
    console.log(`\nTesting Filter: ${base}${path} [${method}]`);
    try {
        let resp;
        const config = {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Referer': 'https://movies.123movies.hk/',
                'Origin': 'https://movies.123movies.hk',
                'User-Agent': 'Mozilla/5.0'
            }
        };
        if (method === 'GET') {
            resp = await axios.get(`${base}${path}`, { ...config, params });
        } else {
            resp = await axios.post(`${base}${path}`, params, config);
        }
        console.log(`SUCCESS: ${method} works. Items:`, resp.data?.data?.items?.length);
        return true;
    } catch (err) {
        console.log(`FAILED: ${method} - Status: ${err.response?.status}`);
        return false;
    }
}

async function run() {
    let token = await fetchToken(BASE_MOVIES);
    let currentBase = BASE_MOVIES;
    
    if (!token) {
        token = await fetchToken(BASE_H5);
        currentBase = BASE_H5;
    }
    
    if (!token) return console.log('Could not get token from either base.');

    // Try GET and POST on the successful base
    await testFilter(token, currentBase, 'GET');
    await testFilter(token, currentBase, 'POST');
    
    // Try other base just in case
    const otherBase = currentBase === BASE_H5 ? BASE_MOVIES : BASE_H5;
    await testFilter(token, otherBase, 'GET');
    await testFilter(token, otherBase, 'POST');
}

run();

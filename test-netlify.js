const axios = require('axios');

const NETLIFY_BASE = 'https://grand-palmier-4066eb.netlify.app/api';

async function test(endpoint, params = {}) {
    console.log(`\nTesting: ${endpoint}`);
    try {
        const resp = await axios.get(`${NETLIFY_BASE}${endpoint}`, { params });
        console.log('Status:', resp.status);
        if (endpoint.includes('filter')) {
            console.log('Items found:', resp.data?.data?.items?.length || 0);
            if (resp.data?.data?.items?.[0]) {
                console.log('Sample Item:', resp.data.data.items[0].title);
            }
        } else if (endpoint.includes('staff-detail')) {
            console.log('Staff Name:', resp.data?.data?.staff?.name);
            console.log('Bio length:', resp.data?.data?.staff?.description?.length || 0);
        } else {
            console.log('Response Keys:', Object.keys(resp.data?.data || resp.data || {}));
        }
    } catch (err) {
        console.error('Error:', err.response?.status || err.message, err.response?.data || '');
    }
}

async function run() {
    console.log('--- Testing Netlify African API ---');
    
    // 1. Filter Kenya
    await test('/filter', { country: 'Kenya', page: '1', perPage: '5' });

    // 2. Staff Detail (Sarah Shahi)
    await test('/staff-detail', { path: 'sarah-shahi-OzRcbx6IzY6' });

    // 3. Detail Rec (Recommendations for a subject)
    await test('/detail-rec', { id: '2414795938377225280' });

    // 4. Search
    await test('/search', { q: 'shuga' });
}

run();

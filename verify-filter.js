const axios = require('axios');

const API_BASE = 'https://h5-api.aoneroom.com/wefeed-h5api-bff';
const TOKEN = 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1aWQiOjYzNzQ2MTYyMjAzMjc4OTIyMTYsImF0cCI6MywiZXh0IjoiMTc3NDAwMTAyMSIsImV4cCI6MTc4MTc3NzAyMSwiaWF0IjoxNzc0MDAwNzIxfQ.ii-o9rPlsSnv79zcVzD0uIx79kdhGqN13q5YVMHySa0';

async function testFilter() {
    console.log('Testing Filter POST...');
    try {
        const url = `${API_BASE}/subject/filter`;
        const body = {
            page: 1,
            perPage: 20,
            channelId: 1,
            country: "Kenya",
            sort: "ForYou"
        };
        const resp = await axios.post(url, body, {
            headers: {
                'Authorization': TOKEN,
                'Referer': 'https://movies.123movies.hk/',
                'Origin': 'https://movies.123movies.hk',
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                'x-client-info': JSON.stringify({ timezone: 'Africa/Nairobi' }),
                'x-request-lang': 'en',
                'Content-Type': 'application/json'
            }
        });
        console.log('SUCCESS! Filter POST works.');
        console.log('Items found:', resp.data?.data?.items?.length);
        if (resp.data?.data?.items?.[0]) {
            console.log('First Item:', resp.data.data.items[0].title);
        }
    } catch (err) {
        console.error('FAILED! Filter POST error:', err.response?.status, err.response?.data || err.message);
    }
}

async function testStaffDetail() {
    console.log('\nTesting Staff Detail...');
    try {
        const url = `${API_BASE}/staff-detail?detailPath=mohau-cele-EOzjz1QhEM7`;
        const resp = await axios.get(url, {
            headers: {
                'Authorization': TOKEN,
                'Referer': 'https://movies.123movies.hk/',
                'x-request-lang': 'en'
            }
        });
        console.log('SUCCESS! Staff Detail works.');
        console.log('Name:', resp.data?.data?.staff?.name);
    } catch (err) {
        console.error('FAILED! Staff Detail error:', err.response?.status);
    }
}

async function run() {
    await testFilter();
    await testStaffDetail();
}

run();

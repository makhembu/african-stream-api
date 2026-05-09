const axios = require('axios');

const API_BASE = 'https://h5-api.aoneroom.com/wefeed-h5api-bff';
const TOKEN = 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1aWQiOjYzNzQ2MTYyMjAzMjc4OTIyMTYsImF0cCI6MywiZXh0IjoiMTc3NDAwMTAyMSIsImV4cCI6MTc4MTc3NzAyMSwiaWF0IjoxNzc0MDAwNzIxfQ.ii-o9rPlsSnv79zcVzD0uIx79kdhGqN13q5YVMHySa0';

async function testFilterAll() {
    console.log('Testing Filter with country="" (All)...');
    try {
        const url = `${API_BASE}/subject/filter`;
        const body = {
            page: 1,
            perPage: 50,
            channelId: 1,
            country: "",
            sort: "ForYou"
        };
        const resp = await axios.post(url, body, {
            headers: {
                'Authorization': TOKEN,
                'Referer': 'https://movies.123movies.hk/',
                'Origin': 'https://movies.123movies.hk',
                'User-Agent': 'Mozilla/5.0',
                'x-request-lang': 'en',
                'Content-Type': 'application/json'
            }
        });
        console.log('SUCCESS! Items found:', resp.data?.data?.items?.length);
        if (resp.data?.data?.items?.[0]) {
            console.log('First Item:', resp.data.data.items[0].title);
        }
    } catch (err) {
        console.error('FAILED! Error:', err.response?.status, err.response?.data || err.message);
    }
}

testFilterAll();

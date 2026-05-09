const axios = require('axios');
const fs = require('fs');

async function testFallback() {
  const token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1aWQiOjUyNTcwOTEwMTg2NzUwODI2MTYsImF0cCI6MywiZXh0IjoiMTc3NDAwOTYyNCIsImV4cCI6MTc4MTc4NTYyNCwiaWF0IjoxNzc0MDA5MzI0fQ.4OFJn9Kzm6bJpoKq5LK-3RBN7aFHh7yv27PxRUcHGRc"; // from .env
  
  const id = '3022750965918225440';
  const path = 'in-from-the-cold-UG70gRleiB3';
  const se = '1';
  const ep = '1';

  const fallbackUrl = `https://h5-api.aoneroom.com/wefeed-h5api-bff/subject/play?subjectId=${id}&se=${se}&ep=${ep}&detailPath=${path}&lang=en`;
  
  const headers = {
    'Referer': 'https://h5-api.aoneroom.com/',
    'Origin': 'https://movies.123movies.hk',
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Authorization': `Bearer ${token}`
  };

  try {
    console.log(`Testing fallback URL: ${fallbackUrl}`);
    const resp = await axios.get(fallbackUrl, { headers });
    fs.writeFileSync('fallback-results.json', JSON.stringify(resp.data, null, 2));
    console.log('Results written to fallback-results.json');
  } catch (err) {
    console.error('Fallback failed:', err.message);
    if (err.response) fs.writeFileSync('fallback-error.json', JSON.stringify(err.response.data, null, 2));
  }
}

testFallback();

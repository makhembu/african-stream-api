const axios = require('axios');

async function search() {
  try {
    const q = 'In From The Cold';
    const resp = await axios.get(`http://localhost:3005/api/search?q=${encodeURIComponent(q)}`);
    console.log(JSON.stringify(resp.data, null, 2));
  } catch (err) {
    console.error('Search failed:', err.message);
  }
}

search();

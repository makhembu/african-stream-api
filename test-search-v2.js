const axios = require('axios');

async function test() {
  const queries = ['In From The Cold', 'Youngins'];
  for (const q of queries) {
    try {
      console.log(`--- Searching for: ${q} ---`);
      const resp = await axios.get(`http://localhost:3005/api/search?q=${encodeURIComponent(q)}`);
      if (resp.data.success && resp.data.data.length > 0) {
        resp.data.data.forEach(item => {
          console.log(`Title: ${item.title}, ID: ${item.subjectId}, Path: ${item.detailPath}`);
        });
      } else {
        console.log(`No results for ${q}`);
      }
    } catch (err) {
      console.error(`Search failed for ${q}:`, err.message);
    }
  }
}

test();

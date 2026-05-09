const axios = require('axios');
const fs = require('fs');

async function test() {
  const queries = ['In From The Cold', 'Youngins'];
  let results = [];
  for (const q of queries) {
    try {
      console.log(`Searching for: ${q}`);
      const resp = await axios.get(`http://localhost:3005/api/search?q=${encodeURIComponent(q)}`);
      results.push({ query: q, data: resp.data });
    } catch (err) {
      results.push({ query: q, error: err.message });
    }
  }
  fs.writeFileSync('search-results.json', JSON.stringify(results, null, 2));
  console.log('Results written to search-results.json');
}

test();

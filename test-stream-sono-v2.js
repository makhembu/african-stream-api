const axios = require('axios');
const fs = require('fs');

async function testStream() {
  const tests = [
    { name: 'Queen Sono S1E1', id: '1201387964274725656', path: 'queen-sono-AqYzjPUmKq1', se: '1', ep: '1' }
  ];

  let results = [];
  for (const t of tests) {
    try {
      console.log(`Testing stream for: ${t.name}`);
      const url = `http://localhost:3005/api/stream?id=${t.id}&path=${t.path}&se=${t.se}&ep=${t.ep}`;
      const resp = await axios.get(url);
      results.push({ name: t.name, data: resp.data });
    } catch (err) {
      results.push({ name: t.name, error: err.message, response: err.response?.data });
    }
  }
  fs.writeFileSync('stream-test-results-sono-v2.json', JSON.stringify(results, null, 2));
  console.log('Results written to stream-test-results-sono-v2.json');
}

testStream();

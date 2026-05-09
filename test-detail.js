const axios = require('axios');
const fs = require('fs');

async function testDetail() {
  const paths = [
    'youngins-qPxHkRMGbB6',
    'in-from-the-cold-UG70gRleiB3',
    'queen-sono-AqYzjPUmKq1'
  ];

  let results = [];
  for (const path of paths) {
    try {
      console.log(`Fetching detail for: ${path}`);
      const url = `http://localhost:3005/api/detail?path=${path}`;
      const resp = await axios.get(url);
      results.push({ path, data: resp.data });
    } catch (err) {
      results.push({ path, error: err.message });
    }
  }
  fs.writeFileSync('detail-test-results.json', JSON.stringify(results, null, 2));
  console.log('Results written to detail-test-results.json');
}

testDetail();

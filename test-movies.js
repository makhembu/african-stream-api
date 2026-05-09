const axios = require('axios');

// Try different movies to find one that works
const movies = [1317288, 385687, 299536, 24428, 157336];

async function testMovie(id) {
  console.log(`Testing TMDB ${id}...`);
  try {
    const r = await axios.get(`http://localhost:3000/vidlink/movie?tmdb=${id}`, { timeout: 30000 });
    console.log(`  Stream URL: ${r.data.streamUrl}`);
    console.log('');
    return r.data.streamUrl;
  } catch (e) {
    console.log(`  Error: ${e.message}`);
    return null;
  }
}

async function main() {
  for (const id of movies) {
    const url = await testMovie(id);
    if (url) break;
  }
}

main();
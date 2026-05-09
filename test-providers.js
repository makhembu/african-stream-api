const axios = require('axios');

async function testProvider(name, url) {
  console.log(`\n=== ${name} ===`);
  console.log(`URL: ${url}`);
  try {
    const resp = await axios.get(url, { timeout: 15000, validateStatus: () => true });
    console.log(`Status: ${resp.status}`);
    console.log(`Response: ${JSON.stringify(resp.data).substring(0, 500)}`);
  } catch (e) {
    console.log(`Error: ${e.message}`);
  }
}

async function main() {
  const tmdb = 385687; // Fast X
  
  await testProvider('StreamProvider', `https://streamprovider.byteful.me/?tmdbId=${tmdb}`);
  await testProvider('FlixQuest (vidsrc)', `https://flixquest-api.vercel.app/vidsrc/watch-movie?tmdbId=${tmdb}`);
  await testProvider('streamsrc.cc', `https://streamsrc.cc/tmdb=${tmdb}&json=1`);
  await testProvider('moviesapi.club', `https://moviesapi.club/movie/${tmdb}`);
  await testProvider('multiembed direct', `https://multiembed.mov/directstream.php?video_id=${tmdb}&tmdb=1`);
}

main();
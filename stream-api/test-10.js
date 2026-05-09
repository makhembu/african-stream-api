const { chromium } = require('playwright');

const MOVIES = [
  { tmdb: 385687, title: 'Fast X' },
  { tmdb: 1317288, title: 'Super Mario' },
  { tmdb: 438631, title: 'Dune Part Two' },
  { tmdb: 157336, title: 'Interstellar' },
  { tmdb: 299536, title: 'Avengers' },
  { tmdb: 872585, title: 'Oppenheimer' },
  { tmdb: 335984, title: 'Blade Runner' },
  { tmdb: 244786, title: 'The Walking Dead' },
  { tmdb: 603, title: 'The Matrix' },
  { tmdb: 155, title: 'The Dark Knight' },
];

const PLAY_DURATION_MS = 10000;

async function test() {
  const browser = await chromium.launch({ headless: false, slowMo: 50 });
  const page = await browser.newPage();
  
  const results = [];
  
  console.log('Testing 10 movies with Stream API...\n');
  
  for (let i = 0; i < MOVIES.length; i++) {
    const movie = MOVIES[i];
    console.log(`\n[${i + 1}/10] ${movie.title}`);
    
    try {
      await page.goto(`http://localhost:3000/watch/movie/${movie.tmdb}`, { 
        waitUntil: 'domcontentloaded',
        timeout: 15000 
      });
      
      await page.waitForTimeout(2000);
      
      let streamUrl = null;
      let playerReady = false;
      
      try {
        await page.waitForSelector('video', { timeout: 5000 });
        playerReady = true;
        
        const video = await page.$('video');
        if (video) {
          streamUrl = await video.getAttribute('src');
        }
        
        await page.waitForTimeout(PLAY_DURATION_MS);
        
      } catch (e) {
        console.log('  Player error:', e.message.substring(0, 50));
      }
      
      results.push({
        title: movie.title,
        success: playerReady && streamUrl?.includes('frostcomet'),
        streamUrl: streamUrl
      });
      
      console.log('  Status:', playerReady && streamUrl ? 'PLAYING' : 'FAILED');
      console.log('  URL:', streamUrl?.substring(0, 50) || 'none');
      
    } catch (e) {
      console.log('  ERROR:', e.message.substring(0, 50));
      results.push({ title: movie.title, success: false });
    }
  }
  
  console.log('\n' + '='.repeat(50));
  console.log('RESULTS: ' + results.filter(r => r.success).length + '/10 success');
  console.log('='.repeat(50));
  
  await browser.close();
}

test().catch(console.error);
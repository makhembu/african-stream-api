const { chromium } = require('playwright');

const MOVIES = [
  { tmdb: 385687, title: 'Fast X' },
  { tmdb: 1317288, title: 'The Super Mario Bros' },
  { tmdb: 438631, title: 'Dune Part Two' },
  { tmdb: 157336, title: 'Interstellar' },
  { tmdb: 299536, title: 'Avengers Endgame' },
  { tmdb: 872585, title: 'Oppenheimer' },
  { tmdb: 502356, title: 'The Super Mario Bros' },
  { tmdb: 315635, title: 'Spider-Man' },
  { tmdb: 335984, title: 'Blade Runner' },
  { tmdb: 244786, title: 'The Walking Dead' },
];

const PLAY_DURATION_MS = 10000;

async function test() {
  const browser = await chromium.launch({ headless: false, slowMo: 50 });
  const context = await browser.newContext();
  const page = await context.newPage();
  
  const results = [];
  
  console.log('Testing 10 movies with Stream API...\n');
  console.log('=' .repeat(60));
  
  for (let i = 0; i < MOVIES.length; i++) {
    const movie = MOVIES[i];
    console.log(`\n[${i + 1}/10] Testing: ${movie.title} (TMDB: ${movie.tmdb})`);
    console.log('-'.repeat(40));
    
    try {
      const startTime = Date.now();
      
      await page.goto(`http://localhost:3000/watch/movie/${movie.tmdb}`, { 
        waitUntil: 'domcontentloaded',
        timeout: 15000 
      });
      
      await page.waitForTimeout(2000);
      
      let streamUrl = null;
      let source = 'none';
      let quality = 'unknown';
      let playerReady = false;
      let playerError = null;
      
      try {
        await page.waitForSelector('video', { timeout: 8000 });
        playerReady = true;
        console.log('  Video element found');
        
        const video = await page.$('video');
        if (video) {
          streamUrl = await video.getAttribute('src');
          if (streamUrl) {
            console.log('  Stream URL:', streamUrl.substring(0, 60) + '...');
            
            if (streamUrl.includes('frostcomet') || streamUrl.includes('nightbreeze')) {
              source = 'streamprovider';
            } else if (streamUrl.includes('videostr')) {
              source = 'videostr';
            }
          }
        }
        
        const qualityBadge = await page.$('[class*="quality"]');
        if (qualityBadge) {
          quality = await qualityBadge.textContent();
        }
        
        await page.waitForTimeout(PLAY_DURATION_MS);
        
      } catch (e) {
        playerError = e.message;
        console.log('  Player error:', playerError);
      }
      
      const duration = Date.now() - startTime;
      
      results.push({
        title: movie.title,
        tmdb: movie.tmdb,
        success: playerReady && !playerError,
        streamUrl: streamUrl,
        source: source,
        quality: quality,
        duration: duration,
        error: playerError
      });
      
      console.log('  Status:', playerReady && !playerError ? 'SUCCESS' : 'FAILED');
      console.log('  Source:', source);
      console.log('  Duration:', (duration / 1000).toFixed(1) + 's');
      
    } catch (e) {
      console.log('  ERROR:', e.message);
      results.push({
        title: movie.title,
        tmdb: movie.tmdb,
        success: false,
        error: e.message
      });
    }
  }
  
  console.log('\n' + '='.repeat(60));
  console.log('RESULTS SUMMARY');
  console.log('='.repeat(60));
  
  const successCount = results.filter(r => r.success).length;
  console.log(`\nSuccessful: ${successCount}/10`);
  console.log(`Failed: ${10 - successCount}/10`);
  
  console.log('\nStream Sources:');
  const sources = {};
  for (const r of results) {
    if (r.success && r.source) {
      sources[r.source] = (sources[r.source] || 0) + 1;
    }
  }
  for (const [source, count] of Object.entries(sources)) {
    console.log(`  ${source}: ${count}`);
  }
  
  console.log('\nFailed Movies:');
  for (const r of results) {
    if (!r.success) {
      console.log(`  - ${r.title}: ${r.error}`);
    }
  }
  
  await browser.close();
  
  console.log('\nTest complete!');
}

test().catch(console.error);
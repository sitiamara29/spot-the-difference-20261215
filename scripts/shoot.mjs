import http from 'node:http';
import handler from 'serve-handler';
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const PORT = 8099;
const server = http.createServer((req, res) => {
  return handler(req, res, { public: 'game' });
});

server.listen(PORT, async () => {
  try {
    mkdirSync('screenshots', { recursive: true });
    
    const executablePath = '/root/.cache/ms-playwright/chromium-1208/chrome-linux64/chrome';
    const browser = await chromium.launch({
      executablePath,
      headless: true,
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--headless=new']
    });

    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 }
    });

    const page = await context.newPage();
    await page.goto(`http://localhost:${PORT}`);
    await page.waitForTimeout(500);

    // 1-title.jpg: Title screen
    await page.screenshot({ path: 'screenshots/1-title.jpg', type: 'jpeg', quality: 90 });
    console.log('Saved 1-title.jpg');

    // Click Start Journey to enter play screen
    await page.click('#btn-start');
    await page.waitForTimeout(600);

    // 2-play.jpg: Initial play screen showing both panels and remaining counter
    await page.screenshot({ path: 'screenshots/2-play.jpg', type: 'jpeg', quality: 90 });
    console.log('Saved 2-play.jpg');

    // Find a couple of differences by clicking on known difference coordinates
    // We can evaluate game level data or click canvas positions where differences exist
    await page.evaluate(() => {
      const diffs = window.game.levelData.differences;
      // Click first 3 differences
      for (let i = 0; i < 3; i++) {
        const d = diffs[i];
        window.game.handleGuess(d.x, d.y);
      }
    });
    await page.waitForTimeout(500);

    // 3-found.jpg: Several differences found with markers
    await page.screenshot({ path: 'screenshots/3-found.jpg', type: 'jpeg', quality: 90 });
    console.log('Saved 3-found.jpg');

    // Find the remaining differences
    await page.evaluate(() => {
      const diffs = window.game.levelData.differences;
      for (let i = 3; i < diffs.length; i++) {
        const d = diffs[i];
        window.game.handleGuess(d.x, d.y);
      }
    });
    await page.waitForTimeout(600);

    // 4-late.jpg: Level complete / victory or next level screen
    await page.screenshot({ path: 'screenshots/4-late.jpg', type: 'jpeg', quality: 90 });
    console.log('Saved 4-late.jpg');

    await browser.close();
    server.close();
    console.log('All screenshots captured successfully.');
    process.exit(0);
  } catch (err) {
    console.error('Error shooting screenshots:', err);
    server.close();
    process.exit(1);
  }
});

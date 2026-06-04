import { chromium } from 'playwright';
import { mkdir } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(__dirname, '../screenshots-review');
const baseUrl = process.env.BASE_URL || 'http://localhost:3000';

async function main() {
  await mkdir(outDir, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(baseUrl, { waitUntil: 'networkidle' });

  await page.evaluate(() => {
    Object.assign(state, {
      company: 'SLB',
      repName: 'Preview',
      industry: 'Renewables, Aerospace & Defense',
      logoUrl: '',
      pains: ['data-silos', 'pilot-purgatory'],
      audience: ['exec', 'ops'],
      slideToggles: Array(9).fill(true),
      selectedSectors: ['Renewables', 'Aerospace & Defense'],
    });
    state.content = getFallbackContent();
    renderDeck();
  });

  await page.waitForSelector('#deck.show', { timeout: 10000 });
  await page.waitForTimeout(400);

  const count = await page.evaluate(() => state.activeSlides.length);
  for (let i = 0; i < count; i++) {
    await page.evaluate((pos) => goToSlide(pos, true), i);
    await page.waitForTimeout(350);
    const slideIdx = await page.evaluate((pos) => state.activeSlides[pos], i);
    const metrics = await page.evaluate(() => {
      const slide = document.querySelector('.slide.active');
      const inner = slide?.querySelector('.slide-inner');
      if (!slide || !inner) return null;
      const scale = inner.classList.contains('slide-scaled')
        ? parseFloat((inner.style.transform.match(/scale\(([\d.]+)\)/) || [])[1] || '1')
        : 1;
      const needed = inner.scrollHeight;
      const scaledH = needed * scale;
      return {
        slideH: slide.clientHeight,
        needed,
        scale: scale.toFixed(3),
        scaledH: Math.round(scaledH),
        fits: scaledH <= slide.clientHeight + 4,
      };
    });
    await page.screenshot({
      path: path.join(outDir, `slide-${String(slideIdx).padStart(2, '0')}.png`),
      fullPage: false,
    });
    console.log(`slide ${slideIdx} (${i + 1}/${count}):`, metrics);
  }

  await browser.close();
  console.log('Saved to', outDir);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

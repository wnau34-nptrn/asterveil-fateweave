import { test, expect, type Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { chapterOne } from '../../src/content/world/chapter1';
import { MAPS } from '../../src/content/world/maps';
import { newProfile } from '../../src/core/world/profile';
import { SAVE_VERSION } from '../../src/core/save/expedition-save';
import { xpAt } from '../fixtures/camp-level';

// ART-PET-HOME-002 set A motion review for the owner: 390 × 844 Chromium video of each hero walking, sitting and
// cheering in the pet home. Not part of the gate (run on demand: PET_HOME_CLIPS=1).
const dir = 'docs/validation/pets/pet-home/clips';
test.skip(!process.env.PET_HOME_CLIPS, 'owner clips on demand');
test.use({ reducedMotion: 'no-preference', viewport: { width: 390, height: 844 } });
// This container's Playwright cannot encode video: frames are screenshots with their real timestamps, and the concat
// list gives each its true duration for the system ffmpeg (same as pets-camp-map-clips.spec.ts).
const frames: { file: string; at: number }[] = []; let tmp = '';
async function rec(page: Page, ms: number): Promise<void> {
  const end = Date.now() + ms;
  while (Date.now() < end) { const file = `${tmp}/f${String(frames.length).padStart(4, '0')}.png`; await page.screenshot({ path: file }); frames.push({ file, at: Date.now() }); }
}
function begin(name: string): void { tmp = `${process.env.PET_FRAMES ?? '/tmp'}/home-${name}`; mkdirSync(tmp, { recursive: true }); frames.length = 0; }
function finish(name: string): void {
  const list = frames.map((f, i) => `file '${f.file}'\nduration ${(((frames[i + 1]?.at ?? f.at + 100) - f.at) / 1000).toFixed(3)}`).join('\n') + `\nfile '${frames.at(-1)!.file}'\n`;
  writeFileSync(`${tmp}/list.txt`, list); mkdirSync(dir, { recursive: true });
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', `${tmp}/list.txt`, '-vf', 'fps=15,scale=390:-2', '-c:v', 'libvpx-vp9', '-crf', '36', '-b:v', '0', `${dir}/${name}.webm`]);
}

async function open(page: Page, hero: string): Promise<void> {
  const p = newProfile(chapterOne, 17, [...new Set(['guardian', 'tracer', 'weaver', 'healer', hero])]); p.tutorialDone = true;
  p.commander = { name: 'อารี', crest: 'star', color: 'gold', camp: 'ค่ายอารี' }; p.campXp = xpAt(12); p.cleared = MAPS.map(m => m.id);
  p.pets = { eggs: 0, shards: 0, owned: (['meadow_fox', 'thicket_piglet', 'rift_crystal_moth'] as const).map(kind => ({ kind, level: 1, exp: 0 })), chosen: 'meadow_fox', from: [] };
  p.guides = Object.fromEntries(chapterOne.guides.map(g => [g.id, 'skipped' as const]));
  const raw = JSON.stringify({ version: SAVE_VERSION, profile: p, run: null });
  await page.addInitScript(({ raw, hero }) => { localStorage.setItem('asterveil.fateweave.expedition.v1', raw); localStorage.setItem('asterveil.fateweave.petHome.hero', hero); }, { raw, hero });
  await page.goto('./'); await page.locator('#continue').click(); await page.locator('#pet-den').click();
  await expect(page.locator('#home-avatar .hero-art')).toHaveAttribute('data-actor', hero);
}
const tap = (page: Page, x: number, y: number) => page.locator('#pet-home-room').dispatchEvent('click', { clientX: 390 * x, clientY: 844 * y, bubbles: true });

for (const hero of (process.env.PET_HOME_HEROES ?? 'guardian,tracer,weaver,healer').split(',')) {
  test(`clip: ${hero} walks, sits and cheers`, async ({ page }) => {
    test.setTimeout(90_000);
    await open(page, hero); begin(hero); await rec(page, 700);
    await tap(page, .2, .74); await rec(page, 1800);
    await tap(page, .78, .7); await rec(page, 2400);
    await page.locator('#home-sit').click(); await rec(page, 1400);
    await page.locator('#home-cheer').click(); await rec(page, 1800);
    await tap(page, .45, .64); await rec(page, 1500);
    finish(hero);
  });
}

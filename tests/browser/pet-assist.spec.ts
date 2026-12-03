import { expect, test, type Page } from '@playwright/test';
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

// PET-5: the pet stands in the battle, its round chip counts to the assist, and the painted effect appears on the real
// recipient only when the resolver's pet event happens. Clips for the owner only with PET_CLIPS=1.
test.skip(process.env.PLAYWRIGHT_PAGES === 'true', 'source fixture');
test.use({ viewport: { width: 390, height: 844 } });

async function open(page: Page, pet: string, assist: string, extra = ''): Promise<void> {
  await page.goto(`tests/browser/fixtures/pet-assist.html?pet=${pet}&assist=${assist}${extra}`);
  // A battle that resumes with commands (`warm`) has no start card.
  if (!extra.includes('warm')) await page.locator('#start').click();
}
// One hero command: attack the first foe the field offers; resolves once the stage presentation ends.
async function attack(page: Page): Promise<void> {
  await expect(page.locator('#action-attack')).toBeEnabled({ timeout: 20_000 });
  await page.locator('#action-attack').click();
  await page.locator('[id^="target-f"]').first().click();
}
const chip = (page: Page) => page.locator('[data-ui="pet-chip"]');

test('the pet stands in battle and the round chip counts 1/3, 2/3, 3/3', async ({ page }) => {
  await open(page, 'meadow_fox', 'strike');
  await expect(page.locator('#battle-pet .pet-sprite')).toHaveAttribute('data-pose', 'idle');
  await expect(chip(page)).toHaveText('สัตว์ 1/3');
  // The pet is never a touch target: the field's targets and the pet do not overlap in hit testing.
  expect(await page.locator('#battle-pet').evaluate(el => getComputedStyle(el).pointerEvents)).toBe('none');
  while (!/^สัตว์ 3\/3$/.test((await chip(page).textContent()) ?? '')) { await attack(page); await page.waitForTimeout(300); }
  await expect(chip(page)).toHaveText('สัตว์ 3/3');
});

test('a battle with no pet shows neither the pet nor the chip', async ({ page }) => {
  await page.goto('tests/browser/fixtures/battle-hud.html'); await page.locator('#start').click();
  await expect(page.locator('#battle-pet')).toBeHidden(); await expect(chip(page)).toHaveCount(0);
});

for (const [lineup, column] of [['fffbb', 'back'], ['ffbbb', 'front']] as const) {
  test(`pet occupies the vacant ${column} cell in ${lineup}, including after resize`, async ({ page }, info) => {
    await open(page, 'meadow_fox', 'strike', `&lineup=${lineup}&down=tracer`);
    const pet = page.locator('#battle-pet');
    await expect(pet).toBeVisible();
    for (const viewport of [{ width: 390, height: 844 }, { width: 320, height: 650 }]) {
      await page.setViewportSize(viewport);
      await expect.poll(async () => page.evaluate(expectedBack => {
        const game = document.querySelector('#game')!.getBoundingClientRect();
        const bounds = document.querySelector('#battle-pet')!.getBoundingClientRect();
        const [back, front] = [...new Set(window.petQA.heroFeet().map(hero => hero.x))].sort((a, b) => a - b);
        const rows = [...new Set(window.petQA.heroFeet().map(hero => hero.y))].sort((a, b) => a - b);
        const x = bounds.left + bounds.width / 2 - game.left, y = bounds.bottom - game.top;
        return Math.abs(front! - back! - game.width * .255) < 1
          && Math.abs(x - (expectedBack ? back! : front!)) < 1 && Math.abs(y - rows[1]!) < 1
          && !window.petQA.heroFeet().some(hero => Math.abs(hero.x - x) < 1 && Math.abs(hero.y - y) < 1);
      }, column === 'back')).toBe(true);
      if (viewport.width === 390) await page.screenshot({ path: info.outputPath(`pet-${column}-390.png`) });
    }
  });
}

for (const [pet, assist] of [['meadow_fox', 'strike'], ['rift_crystal_moth', 'expose'], ['thicket_piglet', 'heal'], ['fort_gargoyle_pup', 'shield'], ['forest_lantern_owl', 'hasten'], ['gate_starveil_slime', 'groupHeal']] as const) {
  test(`${pet} (${assist}): assist pose and painted effect only with the real pet event`, async ({ page }) => {
    test.setTimeout(90_000);
    await open(page, pet, assist, assist === 'hasten' ? '&every=1&warm=1' : '');
    let seen = false, pose = false; const total = assist === 'hasten' ? 14 : 12;
    for (let i = 0; i < total && !(seen && pose); i++) {
      await attack(page);
      for (let t = 0; t < 40; t++) {
        const frames = await page.evaluate(() => window.petQA.painted()); if (frames.some(f => f.startsWith(pet))) seen = true;
        if (await page.locator('#battle-pet .pet-sprite').getAttribute('data-pose') === 'assist') pose = true;
        await page.waitForTimeout(100);
      }
    }
    expect(seen).toBe(true); expect(pose).toBe(true);
  });
}

// ---- owner clips (PET_CLIPS=1): real-time 390px screenshots of the command in which each pet's assist plays, Chromium
// emulation, not a phone. The frames keep their real timestamps; ffmpeg (system) encodes them.
const clips = process.env.PET_CLIPS;
for (const [pet, assist, mode] of [['meadow_fox', 'strike', 'motion'], ['rift_crystal_moth', 'expose', 'motion'], ['thicket_piglet', 'heal', 'motion'], ['fort_gargoyle_pup', 'shield', 'motion'], ['forest_lantern_owl', 'hasten', 'motion'], ['gate_starveil_slime', 'groupHeal', 'motion'], ['fort_gargoyle_pup', 'shield', 'reduced']] as const) {
  test(`clip: ${pet} ${mode}`, async ({ browser }) => {
    test.skip(!clips, 'owner clips only'); test.setTimeout(240_000);
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: mode === 'reduced' ? 'reduce' : 'no-preference' }), page = await context.newPage();
    try {
      await open(page, pet, assist, assist === 'hasten' ? '&every=1&warm=1' : '');
      const dir = `${process.env.PET_FRAMES ?? '/tmp'}/pet5-${pet}-${mode}`; mkdirSync(dir, { recursive: true });
      for (let i = 0; i < 16; i++) {
        const frames: { file: string; at: number }[] = []; let seen = false, seenAt = 0;
        await attack(page);
        const end = Date.now() + 5500;
        while (Date.now() < end) {
          const file = `${dir}/c${i}-${frames.length}.png`; await page.screenshot({ path: file }); frames.push({ file, at: Date.now() });
          if ((await page.evaluate(() => window.petQA.painted())).some(f => f.startsWith(pet))) { if (!seen) seenAt = frames.length; seen = true; if (frames.length > 3 && Date.now() > end - 2000) break; }
        }
        if (seen) {
          const list = frames.map((f, n) => `file '${f.file}'\nduration ${(((frames[n + 1]?.at ?? f.at + 100) - f.at) / 1000).toFixed(3)}`).join('\n') + `\nfile '${frames.at(-1)!.file}'\n`;
          writeFileSync(`${dir}/list.txt`, list); mkdirSync('docs/validation/pets/pet5', { recursive: true });
          execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', `${dir}/list.txt`, '-vf', 'fps=15,scale=390:-2', '-c:v', 'libvpx-vp9', '-crf', '36', '-b:v', '0', `docs/validation/pets/pet5/${pet}-${mode}.webm`]);
          copyFileSync(frames[Math.min(frames.length - 1, seenAt + 3)]!.file, `docs/validation/pets/pet5/${pet}-${mode}.png`);
          return;
        }
      }
      throw new Error('no assist seen');
    } finally { await context.close(); }
  });
}

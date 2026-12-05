import { test, expect, type Page } from '@playwright/test';

// Owner 2026-11-27 (“เก็บข้อ 3 ไว้ เอาเข้าเกมได้”): a gentle breath (slower at low HP), a barrier glow, a still light at
// the turn owner's feet, sparkles on victory and a slump on defeat. No sway, float, tilt, step, lean or hop. All of it
// follows the shown state and the real outcome, and is off under reduced motion and the quiet effect setting.
// Turn ring (owner 2026-12-05, docs/validation/battle-art-direction): the light is a small mint ring with a short sparkle
// on turn entry; the still ring is a shape, so reduced motion and quiet effects keep it (only the sparkle needs motion).
test.skip(process.env.PLAYWRIGHT_PAGES === 'true', 'source-only fixture');
const life = (page: Page) => page.evaluate(() => window.heroLifeQA.life());
const open = async (page: Page, query = '') => {
  await page.goto(`tests/browser/fixtures/hero-life.html${query}`);
  await expect(page.locator('#start')).toBeEnabled(); await page.locator('#start').click();
};

test('breath, low HP, barrier glow and the turn owner light follow the shown state', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  try {
    await open(page);
    await expect.poll(async () => (await life(page)).heroes.guardian?.ring).toBe(true);
    const ready = await life(page);
    expect(ready.turnFlashes).toEqual(['guardian']);           // one turn-entry sparkle (~0.4 s)
    await expect.poll(async () => (await life(page)).heroes.guardian!.flash).toBe(false);
    expect((await life(page)).heroes.guardian!.ring).toBe(true);   // then only the still ring
    expect(ready.enabled).toBe(true);
    for (const id of ['weaver', 'lalin', 'mira', 'lio']) expect(ready.heroes[id]!.ring, id).toBe(false);
    await expect.poll(async () => (await life(page)).heroes.weaver!.low).toBeGreaterThan(.9);   // 25 / 100 HP
    expect(ready.heroes.guardian!.low).toBe(0);
    expect(ready.heroes.lalin!.glow).toBe(true);             // gear barrier 20
    expect(ready.heroes.guardian!.glow).toBe(false);
    // Choosing skills moves nobody: only the breath (code breath, or the drawn standing loop once its atlas is in) changes the body.
    const scales = new Set<string>();
    for (const action of ['bash', 'guard', 'attack']) {
      await page.locator(`#action-${action}`).click();
      for (let i = 0; i < 3; i++) {
        const now = await life(page);
        for (const [id, hero] of Object.entries(now.heroes)) expect([hero.x, hero.y, hero.rotation, hero.bodyY], id).toEqual([0, 0, 0, 0]);
        const m = now.heroes.mira!; scales.add(`${m.texture}:${m.frame}:${m.sy}`); await page.waitForTimeout(150);
      }
    }
    expect(scales.size).toBeGreaterThan(1);
    // The turn passes on: the light follows the next owner.
    await page.locator('#target-f1').click();
    await expect.poll(async () => (await life(page)).heroes.weaver!.ring, { timeout: 8000 }).toBe(true);
    expect((await life(page)).heroes.guardian!.ring).toBe(false);
    expect((await life(page)).turnFlashes).toEqual(['guardian', 'weaver']);
    // Quiet effects (the device setting, read when the battle opens) turn it all off.
    await page.evaluate(() => localStorage.setItem('asterveil.fateweave.presentation.v1', JSON.stringify({ speed: 'normal', intensity: 'reduced' })));
    await open(page);
    await expect.poll(async () => (await life(page)).enabled).toBe(false);
    await expect.poll(async () => (await life(page)).heroes.guardian!.ring).toBe(true);
    for (const [id, hero] of Object.entries((await life(page)).heroes)) expect([hero.glow, hero.ring, hero.flash], id).toEqual([false, id === 'guardian', false]);
    expect((await life(page)).turnFlashes).toEqual([]);
  } finally { await ctx.close(); }
});

test('reduced motion keeps every hero still and plays no finale motion', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  try {
    await open(page, '?end=victory');
    const still = await life(page);
    expect(still.enabled).toBe(false);
    for (const [id, hero] of Object.entries(still.heroes)) expect([hero.glow, hero.ring, hero.flash], id).toEqual([false, id === 'guardian', false]);
    expect((await life(page)).turnFlashes).toEqual([]);
    const first = Object.values(still.heroes).map(h => h.sy);
    await page.waitForTimeout(500);
    expect(Object.values((await life(page)).heroes).map(h => h.sy)).toEqual(first);
    await page.locator('#target-f1').click();
    await expect(page.locator('#leave-battle')).toBeVisible();
    expect((await life(page)).finale).toBe('victory');
    expect((await life(page)).sparkles).toEqual([]);
  } finally { await ctx.close(); }
});

test('victory sparkles without a hop and defeat slumps, from the real battle outcome', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  try {
    await open(page, '?end=victory');
    expect((await life(page)).finale).toBeUndefined();
    await page.locator('#target-f1').click();
    await expect.poll(async () => (await life(page)).finale, { timeout: 8000 }).toBe('victory');
    for (let i = 0; i < 8; i++) {
      for (const [id, hero] of Object.entries((await life(page)).heroes)) expect(hero.bodyY, id).toBe(0);
      await page.waitForTimeout(100);
    }
    await expect.poll(async () => (await life(page)).sparkles.length).toBeGreaterThan(0);
    await open(page, '?end=defeat');
    await expect.poll(async () => (await life(page)).finale, { timeout: 8000 }).toBe('defeat');
  } finally { await ctx.close(); }
});

test('Lio plays the LIFE-002 cheer once and holds it; heroes without one keep the idle', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  try {
    await open(page, '?end=victory&cast=lio');
    await page.locator('#target-f1').click();
    await expect.poll(async () => (await life(page)).finale, { timeout: 8000 }).toBe('victory');
    await expect.poll(async () => { const h = (await life(page)).heroes.lio!; return `${h.texture}#${h.frame}`; }, { timeout: 5000 }).toBe('unit-victory-lio#5');
    await page.waitForTimeout(800);
    expect((await life(page)).heroes.lio!.frame).toBe('5');
    expect((await life(page)).heroes.mira!.texture).toMatch(/^unit-pilot-/);
  } finally { await ctx.close(); }
});

test('drawn cheers play once from the real victory and hold their last frame; reduced motion keeps the idle', async ({ browser }) => {
  for (const reducedMotion of ['no-preference', 'reduce'] as const) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion });
    const page = await ctx.newPage();
    try {
      await open(page, '?end=victory&cast=cheer');
      await page.locator('#target-f1').click();
      await expect.poll(async () => (await life(page)).finale, { timeout: 8000 }).toBe('victory');
      if (reducedMotion === 'reduce') {
        await page.waitForTimeout(1500);
        for (const id of ['guardian', 'weaver', 'healer', 'tracer']) expect((await life(page)).heroes[id]!.texture, id).toMatch(/^unit-pilot-/);
        continue;
      }
      for (const [id, sheet] of [['guardian', 'aegis'], ['weaver', 'eira'], ['healer', 'seren'], ['tracer', 'lyra']] as const)
        await expect.poll(async () => { const h = (await life(page)).heroes[id]!; return `${h.texture}#${h.frame}`; }, { timeout: 5000 }).toBe(`unit-victory-${sheet}#5`);
      await page.waitForTimeout(800);
      expect((await life(page)).heroes.guardian!.frame).toBe('5');          // held, not reset to the idle
      expect((await life(page)).heroes.lalin!.texture).toMatch(/^unit-pilot-/);   // no drawn cheer: idle + sparkles
    } finally { await ctx.close(); }
  }
});

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  test(`LIFE-002 trial cheers respect motion preference: ${reducedMotion}`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion });
    const page = await ctx.newPage();
    const heroes = ['kael', 'wynne', 'astrid'] as const;
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    try {
      await open(page, '?end=victory&cast=trial');
      for (const id of heroes)
        await expect.poll(async () => (await life(page)).heroes[id]?.texture).toMatch(new RegExp(`^unit-(pilot|idle)-${id}$`));   // W1d loop may be playing
      await page.locator('#target-f1').click();
      await expect.poll(async () => (await life(page)).finale, { timeout: 8000 }).toBe('victory');
      for (const id of heroes) {
        const expected = reducedMotion === 'reduce' ? `unit-pilot-${id}#0` : `unit-victory-${id}#5`;
        const shown = async () => {
          const hero = (await life(page)).heroes[id]!;
          return `${hero.texture}#${hero.frame}`;
        };
        await expect.poll(shown, { timeout: 5000 }).toBe(expected);
      }
      await page.waitForTimeout(800);
      for (const id of heroes) {
        const hero = (await life(page)).heroes[id]!;
        expect(hero.bodyY, id).toBe(0);
        expect(hero.frame, id).toBe(reducedMotion === 'reduce' ? '0' : '5');
      }
      expect(errors).toEqual([]);
    } finally { await ctx.close(); }
  });
}

test('Aegis W1 idle loop plays its warped frames (code breath steps aside) and stays on frame 0 under reduced motion', async ({ browser }) => {
  for (const reducedMotion of ['no-preference', 'reduce'] as const) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion });
    const page = await ctx.newPage();
    try {
      await open(page);
      await expect.poll(async () => (await life(page)).heroes.guardian?.texture).toBe('unit-pilot-aegis');
      const seen = new Set<string>(), scales = new Set<number>();
      for (let i = 0; i < 12; i++) { const g = (await life(page)).heroes.guardian!; seen.add(g.frame); scales.add(g.sy); await page.waitForTimeout(250); }
      if (reducedMotion === 'reduce') expect([...seen]).toEqual(['0']);
      else { expect(seen.size).toBeGreaterThan(3); for (const f of seen) expect(['0', '32', '33', '34', '35', '36', '37', '38']).toContain(f); }
      expect(scales.size).toBe(1);   // no code breath on top of the drawn loop
    } finally { await ctx.close(); }
  }
});

for (const [batch, query, heroes] of [['W1c', '?cast=idle', { tracer: 'lyra', weaver: 'eira', healer: 'seren' }], ['W1d', '?cast=idle2', { lio: 'lio', kael: 'kael', wynne: 'wynne', astrid: 'astrid' }],
  ['W1e a', '?cast=idle3', { mira: 'mira', garran: 'garran', brann: 'brann', sefa: 'sefa' }], ['W1e b', '?cast=idle4', { toma: 'toma', metta: 'metta', lalin: 'lalin' }]] as const)
test(`${batch}: warped standing loops play from the optional idle atlases and stay on frame 0 under reduced motion`, async ({ browser }) => {
  for (const reducedMotion of ['no-preference', 'reduce'] as const) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion });
    const page = await ctx.newPage(); const issues: string[] = [];
    page.on('pageerror', e => issues.push(e.message)); page.on('console', m => { if (m.type() === 'error') issues.push(m.text()); });
    try {
      await open(page, query);
      const [first, firstSheet] = Object.entries(heroes)[0]!;
      if (reducedMotion === 'no-preference') await expect.poll(async () => (await life(page)).heroes[first]?.texture, { timeout: 8000 }).toBe(`unit-idle-${firstSheet}`);
      else await page.waitForTimeout(1500);
      const seen: Record<string, Set<string>> = Object.fromEntries(Object.keys(heroes).map(id => [id, new Set<string>()])), scales = new Set<string>();
      for (let i = 0; i < 14; i++) {
        const now = (await life(page)).heroes;
        for (const [id, sheet] of Object.entries(heroes)) {
          const h = now[id]!; seen[id]!.add(`${h.texture}:${h.frame}`); scales.add(`${id}:${h.sx}:${h.sy}`);
          expect(h.texture, id).toMatch(new RegExp(`^unit-(pilot|idle)-${sheet}$`));
        }
        await page.waitForTimeout(250);
      }
      for (const [id, sheet] of Object.entries(heroes)) {
        if (reducedMotion === 'reduce') expect([...seen[id]!], id).toEqual([`unit-pilot-${sheet}:0`]);
        else expect([...seen[id]!].filter(f => f.startsWith(`unit-idle-${sheet}:`)).length, id).toBeGreaterThan(3);
      }
      expect(scales.size).toBe(Object.keys(heroes).length);   // no code breath on top of a drawn loop
      expect(issues).toEqual([]);
    } finally { await ctx.close(); }
  }
});

import { describe, it, expect, vi } from 'vitest';
import { ForgeWorkbench } from '../src/ui/forge-workbench';
import { chapterOne as map } from '../src/content/world/chapter1';
import { encounterById } from '../src/content/encounters/catalog';
import { newProfile, salvage } from '../src/core/world/profile';
import { enhanceTo, enhancementCostTo, itemLevelCost, raiseItemLevel } from '../src/core/world/forge';
import { heroCatalog } from '../src/core/world/world';
import type { Profile } from '../src/core/world/types';

// Owner 2026-12-04: enhance / level reach a goal in one commit, and several pieces recycle at once. UI only: the
// commands (`enhance` / `raiseItemLevel` with a target, `salvage` with uids) and their rules are unchanged.
const button = (action: string, extra: Record<string, string> = {}) => ({ dataset: { forge: action, ...extra }, disabled: false }) as unknown as HTMLButtonElement;
function fixture(ore = 400, dust = 200) {
  const p = newProfile(map, 17); p.bank.ore = ore; p.bank.dust = dust; p.forgeLevel = 10;
  p.items = [{ uid: 1, slot: 'body', rarity: 2, level: 1, affixes: [], plus: 0 }, { uid: 2, slot: 'head', rarity: 0, level: 2, affixes: [] }, { uid: 3, slot: 'gloves', rarity: 0, level: 1, affixes: [], locked: true }]; p.nextItem = 4;
  const host = { enhance: vi.fn(), transfer: vi.fn(), craft: vi.fn(), fuse: vi.fn(), level: vi.fn(), reroll: vi.fn(), salvage: vi.fn(), lock: vi.fn(), smelt: vi.fn() };
  const ui = new ForgeWorkbench(map, heroCatalog(encounterById, map), encounterById(map.tutorialEncounterId)!, host);
  return { p, ui, host };
}
const strike = (ui: ForgeWorkbench, p: Profile) => { const t = /data-forge="strike" data-uid="1" data-target="(\d+)"/.exec(ui.render(p))![1]!; ui.click(button('strike', { uid: '1', target: t }), p); return Number(t); };

describe('forge goals: several steps in one commit', () => {
  it('enhance +1 by default, +5 and the furthest affordable step, each as one command', () => {
    const { p, ui, host } = fixture(); ui.open(1); ui.render(p);
    expect(strike(ui, p)).toBe(1); expect(host.enhance).toHaveBeenLastCalledWith(1, 1);
    ui.click(button('goal', { goal: 'five' }), p); expect(strike(ui, p)).toBe(5); expect(host.enhance).toHaveBeenLastCalledWith(1, 5);
    ui.click(button('goal', { goal: 'max' }), p); const t = strike(ui, p); expect(host.enhance).toHaveBeenLastCalledWith(1, t);
    const cap = map.equipment.forge.plusCap[2]!; const paid = (n: number) => { const c = enhancementCostTo(map, p.items[0]!, n)!; return c.ore <= p.bank.ore && c.dust <= p.bank.dust; };
    expect(paid(t)).toBe(true); if (t < cap) expect(paid(t + 1)).toBe(false);
    expect(enhanceTo(p, map, 1, t).event.type).not.toBe('blocked');
    expect(host.enhance).toHaveBeenCalledTimes(3);
  });
  it('the max goal still offers one step (with its shortage) when nothing is affordable', () => {
    const { p, ui, host } = fixture(0, 0); ui.open(1); ui.render(p); ui.click(button('goal', { goal: 'max' }), p);
    const html = ui.render(p); expect(html).toMatch(/id="forge-enhance"[^>]*data-target="1"[^>]*disabled/); expect(html).toContain('แร่ดาวขาด');
    ui.click(button('strike', { uid: '1', target: '1' }), p); expect(host.enhance).not.toHaveBeenCalled();
  });
  it('a stale or mismatched target is refused', () => {
    const { p, ui, host } = fixture(); ui.open(1); ui.render(p); ui.click(button('goal', { goal: 'five' }), p); ui.render(p);
    ui.click(button('strike', { uid: '1', target: '3' }), p); ui.click(button('strike', { uid: '1', target: '5' }), structuredClone(p)); expect(host.enhance).not.toHaveBeenCalled();
  });
  it('item level reaches the goal through one review and one confirm', () => {
    const { p, ui, host } = fixture(); ui.open(1); ui.render(p); ui.click(button('tasks'), p); ui.click(button('task', { task: 'level' }), p); ui.click(button('goal', { goal: 'max' }), p);
    const html = ui.render(p); const t = Number(/ตรวจรายการเพิ่มเลเวล Lv(\d+)/.exec(html)![1]); expect(t).toBeGreaterThan(2);
    const c = itemLevelCost(map, p.items[0]!, t)!; expect(c.ore).toBeLessThanOrEqual(p.bank.ore);
    ui.click(button('review'), p); ui.render(p); ui.click(button('confirm'), p); expect(host.level).toHaveBeenCalledExactlyOnceWith(1, t);
    expect(raiseItemLevel(p, map, 1, t).event.type).not.toBe('blocked');
  });
});

describe('recycling several pieces at once', () => {
  it('ticks, select-all skips locked pieces, and one review + confirm sends every uid once', () => {
    const { p, ui, host } = fixture(); ui.open(); ui.render(p); ui.click(button('task', { task: 'recycle' }), p);
    let html = ui.render(p); expect(html).toMatch(/id="forge-select-3"[^>]*disabled/); expect(html).toMatch(/id="forge-recycle-many"[^>]*disabled/);
    ui.click(button('toggle', { uid: '2' }), p); ui.click(button('toggle', { uid: '1' }), p); html = ui.render(p); expect(html).toContain('รีไซเคิล 2 ชิ้น');
    ui.click(button('select-none'), p); ui.click(button('select-all'), p); expect(ui.render(p)).toContain('รีไซเคิล 2 ชิ้น');
    ui.click(button('recycle-many'), p); html = ui.render(p); expect(html).toContain('จะทำลาย 2 ชิ้น'); expect(html).toContain('#1'); expect(html).toContain('#2');
    const result = salvage(p, map, [1, 2]); expect(result.event.type).toBe('salvaged');
    if (result.event.type === 'salvaged') expect(html).toContain(`แร่ ${result.event.ore} · ฝุ่น ${result.event.dust}`);
    ui.click(button('review'), p); ui.render(p); ui.click(button('confirm'), p); ui.click(button('confirm'), p); expect(host.salvage).toHaveBeenCalledExactlyOnceWith([1, 2]);
    ui.serviced(result.profile, 'recycle', 1); expect(ui.render(result.profile)).not.toContain('data-receipt="true"');
    ui.serviced(result.profile, 'recycle', 2); html = ui.render(result.profile); expect(html).toContain('ทำลาย 2 ชิ้นแล้ว');
    ui.click(button('next-preview'), result.profile); expect(ui.render(result.profile)).toContain('รีไซเคิล 0 ชิ้น');
  });
  it('a batch changed after the review is not sent', () => {
    const { p, ui, host } = fixture(); ui.open(); ui.render(p); ui.click(button('task', { task: 'recycle' }), p); ui.click(button('select-all'), p); ui.click(button('recycle-many'), p); ui.render(p);
    ui.click(button('review'), p); const next = structuredClone(p); next.items = next.items.filter(i => i.uid !== 2); ui.render(next); ui.click(button('confirm'), next); expect(host.salvage).not.toHaveBeenCalled();
  });
});

describe('the forge remembers the last task (proposal item 4)', () => {
  it('first visit shows the task list; later visits return to the last task and item; a missing item falls back to the picker', () => {
    const { p, ui } = fixture(); ui.open(); ui.render(p); expect(ui.heading).toBe('เลือกงานโรงตีเหล็ก');
    ui.resume(); expect(ui.heading).toBe('เลือกงานโรงตีเหล็ก');
    ui.click(button('task', { task: 'level' }), p); ui.click(button('pick', { uid: '2' }), p); ui.render(p); expect(ui.heading).toBe('เพิ่มเลเวลอุปกรณ์');
    ui.click(button('tasks'), p); ui.resume(); expect(ui.heading).toBe('เพิ่มเลเวลอุปกรณ์'); expect(ui.selected).toBe(2); expect(ui.render(p)).toContain('id="forge-change-item"');
    const gone = structuredClone(p); gone.items = gone.items.filter(i => i.uid !== 2); ui.resume(); ui.render(gone); expect(ui.heading).toBe('เลือกอุปกรณ์ · เพิ่มเลเวล');
    ui.click(button('task', { task: 'smelt' }), p); ui.resume(); ui.render(p); expect(ui.heading).toBe('หลอมแร่เป็นฝุ่น');
  });
  it('an item opened from the character page skips the task list', () => {
    const { p, ui } = fixture(); ui.open(1); ui.render(p); expect(ui.heading).toBe('ตีบวกอุปกรณ์'); ui.resume(); expect(ui.heading).toBe('ตีบวกอุปกรณ์');
  });
});

import type { ExpeditionState, Item, MapDefinition, Profile, RunOutcome } from '../core/world/types';
import { tomeCount } from '../core/world/tomes';
import { campLevel } from '../core/world/world';
import { storyArt } from '../game/visuals/assets';
import { gearArt, itemArt, riftCoreArt, tomeCollectionArt, type MaterialArtId } from './equip-art';
import { icon, type IconName } from './icons';
import { itemName, rarityText, mapQuestText, sideQuestText } from './th';
import type { StoryPanel } from './story-ui';

// 4F: the expedition summary shown once when a run ends, before the lobby. It is built from the profile before
// and after `settle` plus the finished run, so it owns no rules and needs no save of its own.
export interface RunSummary {
  outcome: RunOutcome; firstClear: boolean; mapId: string; mapName: string; camp: string;
  steps: number; wins: number; defeats: number; elites: number; chests: number; puzzles: number; secrets: number; herbs: number;
  kept: { ore: number; gold: number; shard: number; dust: number; tomes: number; core: number }; items: Item[]; salvaged: number; overflow?:number;
  // The camp level before and after (P01: one level for every member; missing = unchanged).
  campLevel?: { from: number; to: number };
  quests: { id: string; npc: string; from: number; to: number; target: number; ready: boolean }[];
}
export function runSummary(before: Profile, run: ExpeditionState, after: Profile, outcome: RunOutcome, map: MapDefinition): RunSummary {
  const kept = { ore: after.bank.ore - before.bank.ore, gold: after.bank.gold - before.bank.gold, shard: after.bank.shard - before.bank.shard, dust: after.bank.dust - before.bank.dust,
    tomes: tomeCount(after.tomes) - tomeCount(before.tomes), core: (after.riftCore ?? 0) - (before.riftCore ?? 0) };
  // New items come home in the bag or worn (map bag): anything with a uid the profile did not have before.
  const all = (p: Profile) => [...p.items,...p.overflow??[], ...Object.values(p.members).flatMap(m => Object.values(m.gear ?? {}) as Item[])];
  const known = new Set(all(before).map(i => i.uid));
  const items = all(after).filter(i => !known.has(i.uid)).sort((a, b) => b.rarity - a.rarity);
  const from = campLevel(map, before.campXp), to = campLevel(map, after.campXp);
  const quests = map.sideQuests.map(q => ({ id: q.id, npc: q.npc, from: before.quests[q.id]?.progress ?? 0, to: after.quests[q.id]?.progress ?? 0, target: q.target, ready: !after.quests[q.id]?.claimed && (after.quests[q.id]?.progress ?? 0) >= q.target }))
    .filter(q => q.to > q.from);
  return {
    outcome, firstClear: outcome === 'complete' && !before.cleared.includes(run.mapId), mapId: run.mapId, mapName: map.name, camp: after.commander?.name ?? '',
    steps: run.steps, wins: run.wins, defeats: run.defeats, elites: run.elitesDefeated.length + Object.values(run.respawns).reduce((a, b) => a + b, 0), chests: run.openedChests.length,
    puzzles: run.solved.length, secrets: run.secrets.length, herbs: outcome === 'wiped' ? 0 : run.herbs.length,
    kept, items, overflow:after.overflow?.length??0, salvaged: after.last?.salvaged ?? 0, ...(to > from ? { campLevel: { from, to } } : {}), quests,
  };
}

// The first time the rift warden falls, Vargoth answers before the summary (lore 2026-10-16).
export const firstClearStory: readonly StoryPanel[] = [
  { speaker: 'vargoth', scene: 'rift', text: 'แม่ทัพของข้าล้มแล้วหรือ… ผู้ทอชะตา เจ้าเก่งกว่าที่ข้าคิดไว้' },
  { speaker: 'vargoth', scene: 'retreat', text: 'แต่รอยแยกยังมีอีกมาก และเผ่าของข้ายังไม่หมด เดินลึกเข้ามาอีกเถิด ข้าจะรอ' },
  { speaker: 'guardian', scene: 'retreat', text: 'ชายแดนปลอดภัยแล้ว… อย่างน้อยก็ตอนนี้ กลับค่ายไปฉลองกันก่อนเถอะ ผู้บัญชาการ' },
];

const titles: Record<RunOutcome, { title: string; sub: string; scene: 'awaken' | 'rift' | 'retreat' }> = {
  complete: { title: 'สำเร็จการเดินทาง', sub: 'บอสล้มแล้ว · ทุกอย่างที่หามาได้กลับค่ายครบ', scene: 'retreat' },
  withdrawn: { title: 'ถอนตัวกลับค่าย', sub: 'ทีมกลับมาอย่างปลอดภัย · ของที่หามาได้กลับค่ายครบ', scene: 'awaken' },
  wiped: { title: 'ทีมล้มทั้งหมด', sub: 'เก็บทรัพยากรได้ครึ่งเดียว · อุปกรณ์เก็บได้แค่ชิ้นที่ดีที่สุด · สมุนไพรหายไป · เลเวลยังอยู่', scene: 'rift' },
};

export class SummaryUI {
  private done: (() => void) | undefined;
  constructor(private readonly root: HTMLElement, private readonly map: MapDefinition) {
    root.id = 'summary-view'; root.className = 'summary-view'; root.hidden = true;
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'summary-title');
    root.addEventListener('click', e => { if ((e.target as HTMLElement).closest('#summary-done')) this.finish(); });
    root.ownerDocument.addEventListener('keydown', e => { if (!root.hidden && e.key === 'Escape') { e.preventDefault(); this.finish(); } });
  }
  get open(): boolean { return !this.root.hidden; }
  show(s: RunSummary, done: () => void): void {
    this.done = done; const t = titles[s.outcome];
    const stat = (glyph: IconName, label: string, value: number) => `<li>${icon(glyph)}<b>${value}</b><small>${label}</small></li>`;
    const haul = ([['ore', 'แร่ดาว', s.kept.ore], ['gold', 'เหรียญทอง', s.kept.gold], ['shard', 'เศษกลาง', s.kept.shard], ['dust', 'ฝุ่นดาว', s.kept.dust], ['tomes', 'ตำราศึก', s.kept.tomes], ['core', 'แก่นรอยแยก', s.kept.core]] satisfies [MaterialArtId | 'tomes' | 'core', string, number][])
      .filter(([, , n]) => n > 0).map(([g, l, n]) => `<li>${g === 'core' ? riftCoreArt() : g === 'tomes' ? tomeCollectionArt() : itemArt(g)}<b>+${n}</b><small>${l}</small></li>`).join('');
    const items = s.items.slice(0, 12).map(i => `<li data-rarity="${i.rarity}" title="${itemName(i)} Lv${i.level}"><span class="tile">${gearArt(i)}<span class="tile-lv">Lv${i.level}</span>${i.plus?`<i class="tile-plus">+${i.plus}</i>`:''}</span><small>${itemName(i)}</small><em>${rarityText[i.rarity]}</em></li>`).join('');
    const levels = s.campLevel ? `<li><span><b>เลเวลค่าย</b><small>Lv${s.campLevel.from} → <em>Lv${s.campLevel.to}</em> · ทุกคนในค่าย</small></span></li>` : '';
    const quests = s.quests.map(q => { const kind = this.map.sideQuests.find(x => x.id === q.id)!.kind;
      return `<li class="${q.ready ? 'ready' : ''}"><b>${(mapQuestText[q.id] ?? sideQuestText[kind]).name}</b><span class="summary-bar"><i style="width:${Math.round(q.to / q.target * 100)}%"></i></span><small>${q.to}/${q.target}${q.ready ? ' · พร้อมรับรางวัลที่ค่าย!' : ` (+${q.to - q.from})`}</small></li>`; }).join('');
    this.root.dataset.outcome = s.outcome;
    this.root.style.setProperty('--summary-bg', `url(${storyArt(`story_${t.scene}`)})`);
    this.root.innerHTML = `<div class="summary-card">
      <header><p class="eyebrow">${s.camp ? `${escapeText(s.camp)} · ` : ''}${s.mapName}</p><h2 id="summary-title">${t.title}</h2><p>${t.sub}</p></header>
      <div class="summary-body">
        <ul class="summary-stats">${stat('footprints', 'ก้าว', s.steps)}${stat('star', 'ชนะศึก', s.wins)}${stat('danger', 'ถอยทัพ', s.defeats)}${stat('boss', 'อีลิท', s.elites)}${stat('chest', 'กล่อง', s.chests)}${stat('set', 'ปริศนา', s.puzzles)}</ul>
        <h3>${icon('pack')} ได้กลับค่าย</h3>${haul ? `<ul class="summary-haul">${haul}</ul>` : '<p class="summary-none">ไม่มีทรัพยากรกลับมา</p>'}
        ${items ? `<h3>${icon('gearWeapon')} อุปกรณ์ใหม่ <small>${s.items.length} ชิ้น${s.overflow?` · รอจัดเข้าคลัง ${s.overflow} ชิ้นที่ค่าย`:''}${s.salvaged ? ` · คลังเต็ม แยกชิ้นอัตโนมัติ ${s.salvaged}` : ''}</small></h3><ul class="summary-items">${items}</ul>` : ''}
        ${levels ? `<h3>${icon('starFilled')} เลเวลขึ้น</h3><ul class="summary-levels">${levels}</ul>` : ''}
        ${quests ? `<h3>${icon('flag')} เควสต์ในค่าย</h3><ul class="summary-quests">${quests}</ul>` : ''}
      </div>
      <button id="summary-done" class="primary">${icon('camp')}<span>กลับค่าย</span></button></div>`;
    this.root.hidden = false;
    this.root.querySelector<HTMLElement>('#summary-done')?.focus({ preventScroll: true });
  }
  private finish(): void {
    if (this.root.hidden) return;
    this.root.hidden = true; this.root.innerHTML = '';
    const done = this.done; this.done = undefined; done?.();
  }
}
function escapeText(text: string): string { return text.replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]!); }

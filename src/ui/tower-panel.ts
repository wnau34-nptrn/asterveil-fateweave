import { towerBook, towerEncounter, towerEntry, towerFloor, towerOpenFloors, towerStartReason, segmentStart } from '../core/world/tower';
import { partyLine } from '../core/world/tomes';
import type { EncounterLookup } from '../core/world/world';
import type { MapDefinition, Profile } from '../core/world/types';
import { heroText, sweepText } from './th';

// TOWER-2 (OD-65, docs/design/TOWER_PLAN_TH.md): the Tower of Fate sheet in the camp. Everything here reads the profile
// through the TOWER-1 rules (`core/world/tower.ts`); the buttons only send `towerStart` / `towerRestart` (and resume the
// open battle). Floors are listed top-down like a tower; the next floor carries the start button with the reason when the
// rules refuse it.

export const towerReasonText: Record<string, string> = {
  locked: 'หอคอยยังไม่เปิด', battle: 'มีศึกค้างอยู่ · สู้ต่อให้จบก่อน', stale: 'ต้องไปชั้นถัดไปตามลำดับ', closed: 'ชั้นนี้ยังไม่เปิด',
  team: 'ยังไม่มีทีมลงสนาม · จัดทีมที่ค่ายก่อน', downed: 'มีคนเลือดหมดในช่วงนี้ · สลับตัวหรือเริ่มช่วงใหม่', full: 'รางวัลครั้งแรกเกินเพดานคลัง · ใช้ทรัพยากรก่อน',
};
const kindText = { battle: '', elite: 'อีลิท', boss: 'บอส' } as const;
// ART-WORLD-TOWER-001 R1 (owner 2026-12-05): floor-list icons (96 px lossless, shown at 40 px); the number stays DOM text.
const ICON_V: Readonly<Record<string, string>> = { floor_normal: '6d327084', floor_elite: '6990fdbf', floor_boss: '22b129c1', floor_rest: '821af627', stamp_cleared: '4ec7dce2', floor_locked: '2fab5bd0' };
const towerIcon = (name: string): string => `<img src="${import.meta.env.BASE_URL}assets/tower/${name}.webp?v=${ICON_V[name]}" alt="" width="40" height="40">`;
const floorIcon = { battle: 'floor_normal', elite: 'floor_elite', boss: 'floor_boss' } as const;
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function towerPage(p: Profile, maps: readonly MapDefinition[], lookup: EncounterLookup): string {
  const map = maps[0]!; const book = towerBook(p); const rules = map.tower; const open = towerOpenFloors(p, maps);
  const total = rules.floors.length; const line = partyLine(map, p.party.deployed);
  const start = segmentStart(map, book.floor);
  const data = towerEncounter(p, map, lookup, book.floor);
  const hp = data ? towerEntry(p, data).hp : {};
  const team = data ? `<ul class="tower-team" aria-label="เลือดทีมที่ติดตัว">${data.heroes.map(h => {
    const now = Math.max(0, hp[h.id] ?? h.maxHp), pct = Math.round(now / h.maxHp * 100);
    return `<li class="tower-hero" data-down="${now <= 0}"><b>${esc(heroText[h.id]?.name ?? h.name)}</b><span class="tower-hp" role="img" aria-label="เลือด ${now} จาก ${h.maxHp}"><i style="width:${pct}%"></i></span><small>${now <= 0 ? 'ล้ม' : `${now}/${h.maxHp}`}</small></li>`;
  }).join('')}</ul>` : '<p class="camp-note">ยังไม่มีทีมลงสนาม · จัดทีมที่ค่ายก่อน</p>';
  const hurt = !!book.hp || book.floor !== start;
  const resume = book.battle ? `<div class="tower-resume" role="status"><p><b>ชั้น ${book.floor} ค้างอยู่</b> · ศึกยังไม่จบ ค่ายถูกล็อกจนกว่าจะสู้จบหรือยอมแพ้</p><button id="tower-resume" class="primary" data-lobby="tower-resume">สู้ต่อที่ชั้น ${book.floor} →</button><button id="tower-giveup" class="secondary" data-lobby="tower-restart">ยอมแพ้ (นับเป็นแพ้)</button></div>` : '';
  const rows = rules.floors.map((f, i) => {
    const n = i + 1; const state = n <= book.best ? 'cleared' : n === book.floor && n <= open ? 'next' : 'locked';
    const name = lookup(f.encounterId)?.name ?? f.encounterId;
    const rewardLine = n <= book.best ? 'รับรางวัลครั้งแรกแล้ว' : `รางวัลครั้งแรก · ${sweepText(f.reward, line)}`;
    const reason = state === 'next' && !book.battle ? towerStartReason(p, maps, lookup, n) : '';
    const act = state === 'next' && !book.battle
      ? `<button id="tower-start-${n}" class="primary" data-lobby="tower-start" data-floor="${n}"${reason ? ' disabled' : ''}>${n <= book.best ? 'สู้ซ้ำ' : 'เริ่มชั้น ' + n} →</button>${reason ? `<span class="tower-why">${towerReasonText[reason] ?? reason}</span>` : ''}`
      : '';
    const rest = n % rules.segment === 0 ? `<li class="tower-rest" aria-hidden="true">${towerIcon('floor_rest')} จุดพัก · เลือดเต็มหลังชั้น ${n}</li>` : '';
    return `<li id="tower-floor-${n}" class="tower-floor" data-state="${state}" data-kind="${f.kind}"><span class="tower-num" aria-hidden="true">${towerIcon(state === 'cleared' ? 'stamp_cleared' : state === 'locked' ? 'floor_locked' : floorIcon[f.kind])}<b>${n}</b></span><span class="sr-only">ชั้น ${n}</span><div class="tower-body"><b>${esc(name)}${kindText[f.kind] ? `<em>${kindText[f.kind]}</em>` : ''}</b><small>${state === 'locked' ? 'ล็อก · ผ่านชั้นก่อนหน้าก่อน' : state === 'cleared' ? 'ผ่านแล้ว' : 'ชั้นถัดไป'} · Lv${f.level}</small><small class="tower-reward">${rewardLine}</small>${act}</div></li>${rest}`;
  });
  const restart = !book.battle && hurt
    ? `<button id="tower-restart" class="secondary" data-lobby="tower-restart">เริ่มช่วงใหม่ที่ชั้น ${start} · เลือดเต็ม</button>` : '';
  const more = total < 30 ? `<p class="camp-note">ชั้น ${total + 1}–30 เปิดตามแผนที่ 6 และ 8 · ยังไม่มีเนื้อหาตอนนี้</p>` : '';
  return `<div class="tower-page" aria-labelledby="lobby-sheet-title">
    <div class="tower-summary"><span class="glass-capsule">ผ่านแล้ว <b>${book.best}/${total}</b></span><span class="glass-capsule">ชั้นถัดไป <b>${Math.min(book.floor, open || book.floor)}</b></span></div>
    <p class="camp-note">ชั้นละ 1 ศึก ศัตรูตายตัว · เลือดติดตัวรายคนจนถึงจุดพัก · ไม่มียา ไม่มีออโต้ · แพ้หรือยอมแพ้กลับต้นช่วงโดยไม่เสียของ · รางวัลรับครั้งแรกเท่านั้น</p>
    ${resume}${team}${restart}
    <ol class="tower-floors" aria-label="ชั้นของหอคอย">${rows.join('')}</ol>${more}</div>`;
}

// The label on the camp tower's plank (the landmark is ART-WORLD-TOWER-001 R1). `towerFloor` keeps the label honest.
export function towerGateLabel(p: Profile, maps: readonly MapDefinition[]): string {
  const map = maps[0]!; const book = towerBook(p);
  if (book.battle) return `ศึกค้างชั้น ${book.floor}`;
  return towerFloor(map, book.floor) ? `ชั้น ${book.floor}` : 'ครบแล้ว';
}

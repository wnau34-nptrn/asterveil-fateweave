import type { Profile } from '../core/world/types';
import { npcAtlasUrl } from '../game/visuals/assets';
import { itemArt } from './equip-art';
import { icon } from './icons';
import './forge-room.css';

// Forge room (owner 2026-12-04 “อยากให้หน้าโรงตีเหล็ก โรงอัพเกรดเป็นแบบหน้าเต้นท์ด้วยอ่ะ”): the smith's forge opens as a
// full-screen room inside the building, like the rest tent (`pet-home.ts`): a painted back plate, the smith ลุงบอร์ก at
// the anvil, a glass header with “กลับค่าย”, and a bottom HUD whose buttons slide the forge's existing panel (the
// `#lobby-sheet` drawn by `ForgeWorkbench`) up from the bottom. Presentation only: the HUD picks the same tasks as
// the launcher cards (`ForgeWorkbench.chooseTask`), so rules, costs, saves and reviews stay exactly as before.
// Plan and art brief: docs/design/FORGE_ROOM_PLAN_TH.md, ART-FORGE-ROOM-001 (docs/handoffs/CODEX-FORGE-ROOM-TH.md).

// Painted art from ART-FORGE-ROOM-001 once it is imported (lossless WebP under public/assets/forge/). Until then the room
// uses a CSS-painted stand-in and the HUD uses the game's line icons; switching is a matter of filling these in.
export const forgeAsset = (name: string): string => `${import.meta.env.BASE_URL}assets/forge/${name}`;
export const FORGE_ROOM_ART: { room?: string; icons: Partial<Record<ForgeRoomTask, string>> } = { icons: {} };

export type ForgeRoomTask = 'enhance' | 'level' | 'craft' | 'recycle' | 'tasks';
// The HUD: the two everyday upgrade jobs, the weapon craft, recycling, and every task (the launcher, which also holds
// rarity fuse, reroll, transfer and smelting).
const HUD: readonly { id: ForgeRoomTask; label: string; aria: string; glyph: Parameters<typeof icon>[0] }[] = [
  { id: 'enhance', label: 'ตีบวก', aria: 'ตีบวกอุปกรณ์', glyph: 'enhance' },
  { id: 'level', label: 'เลเวล', aria: 'เพิ่มเลเวลอุปกรณ์', glyph: 'up' },
  { id: 'craft', label: 'สร้างอาวุธ', aria: 'สร้างอาวุธ', glyph: 'attack' },
  { id: 'recycle', label: 'รีไซเคิล', aria: 'รีไซเคิลอุปกรณ์', glyph: 'act-reset' },
  { id: 'tasks', label: 'งานทั้งหมด', aria: 'งานทั้งหมดของโรงตีเหล็ก', glyph: 'tab-forge' },
];

export interface ForgeRoomState { folded: boolean; active: string; open: (id: ForgeRoomTask) => boolean }

export function forgeRoomHtml(p: Profile, s: ForgeRoomState): string {
  const art = FORGE_ROOM_ART.room ? ` style="background-image:url(${FORGE_ROOM_ART.room})"` : '';
  const glyph = (id: ForgeRoomTask, g: Parameters<typeof icon>[0]): string => FORGE_ROOM_ART.icons[id] ? `<img class="forge-room-icon" src="${FORGE_ROOM_ART.icons[id]}" alt="" draggable="false">` : icon(g);
  return `<section id="forge-room" class="forge-room" data-folded="${s.folded}" data-painted="${!!FORGE_ROOM_ART.room}" aria-labelledby="forge-room-title">
    <div class="forge-room-backdrop" aria-hidden="true"${art}><i class="forge-room-hearth"></i><i class="forge-room-glow"></i><i class="forge-room-anvil"></i></div>
    <span class="forge-room-smith" aria-hidden="true" style="--atlas:url(${npcAtlasUrl('smith')})"><b><i></i></b></span>
    <header class="forge-room-top"><button id="forge-room-back" data-lobby="close" class="round-glass" aria-label="กลับค่าย">${icon('left')}</button><h2 id="forge-room-title" tabindex="-1">โรงตีเหล็ก</h2><p class="forge-room-bank" aria-label="แร่ดาว ${p.bank.ore} ฝุ่นดาว ${p.bank.dust}"><span class="glass-capsule">${itemArt('ore')}<b>${p.bank.ore}</b></span><span class="glass-capsule">${itemArt('dust')}<b>${p.bank.dust}</b></span></p></header>
    ${s.folded ? '<p class="forge-room-hint" id="forge-room-hint">แตะปุ่มด้านล่างเพื่อเลือกงานของช่าง</p>' : ''}
    <nav class="forge-room-hud" aria-label="โรงตีเหล็ก">${HUD.map(h => { const on = !s.folded && s.active === h.id, enabled = s.open(h.id); return `<button id="forge-room-${h.id}" data-lobby="room-task" data-room-task="${h.id}" class="forge-room-button${on ? ' active' : ''}" aria-label="${h.aria}${enabled ? '' : ' · ยังไม่ปลดล็อก'}" aria-expanded="${on}" aria-controls="lobby-sheet"${enabled ? '' : ' disabled'}>${glyph(h.id, h.glyph)}<span>${h.label}</span></button>`; }).join('')}</nav>
  </section>`;
}

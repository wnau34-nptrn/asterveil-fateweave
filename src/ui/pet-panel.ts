import { bagsTo, feedReason, hatchReason, petLevelCap, spareShards } from '../core/world/pets';
import { petBlessing } from '../core/world/pet-blessings';
import type { MapDefinition, PetBlessing, PetDefinition, PetKind, Profile } from '../core/world/types';
import { blessingIcon, petPortrait } from './pet-art';

// PET-3: the camp pet page (hatch an egg, choose the pet for the next expedition); PET-6 adds feeding (food bought with
// gold, or spare egg shards) up to the camp-level cap. Pure: every number comes from `map.pets` and the profile; the commands run in the rules.
export const petBlessingText = (kind: PetBlessing, value: number): { name: string; text: string } => ({
  luck: { name: 'โชค', text: `หีบธรรมดามีโอกาส ${value}% เปิดเป็นหีบหายาก` },
  forage: { name: 'หาของ', text: `ทุกหีบและการค้นแคมป์ร้างได้แร่ดาวเพิ่ม +${value}` },
  farsight: { name: 'มองไกล', text: `เปิดหมอกไกลขึ้น +${value} ช่อง` },
  ward: { name: 'ลดการเจอศัตรู', text: `ศึกสุ่มเกิดน้อยลง ${value}% (ไม่ลดอีลิท/บอส/เหตุการณ์)` },
  lantern: { name: 'ไฟนำทาง', text: `เห็นหีบและเหตุการณ์ในหมอกไกลอีก ${value} ช่อง (เห็นเฉพาะจุด พื้นยังมืด)` },
  renewal: { name: 'ฟื้นฟู', text: `เดินครบทุก 10 ก้าว ทีมฟื้น HP ${value}%` },
}[kind]);
const hatchWhy: Record<string, string> = { egg: 'ยังไม่มีไข่ · ชนะบอสแผนที่ 4 และ 5 ครั้งแรกเพื่อรับไข่เลือกได้', owned: '', locked: 'ยังไม่เปิดระบบสัตว์เลี้ยง', unknown: '' };

const levelStep = (map: MapDefinition, def: PetDefinition, level: number): number => petBlessing({ pet: { kind: def.id, level } }, map, def.blessing.kind);

export function petPage(profile: Profile, maps: readonly MapDefinition[], map: MapDefinition): string {
  const book = profile.pets; const eggs = book?.eggs ?? 0; const shards = book?.shards ?? 0;
  const spare = spareShards(book, map);
  const eggLine = `<div class="pet-eggs"><span class="glass-capsule">ไข่เลือกได้ <b>${eggs}</b></span><span class="glass-capsule">เศษไข่ <b>${shards}/${map.pets.eggShards}</b></span><span class="glass-capsule">ทอง <b>${profile.bank.gold}</b></span>${spare ? `<span class="glass-capsule">เศษไข่เหลือใช้ <b>${spare}</b></span>` : ''}</div>`;
  const note = `<p class="camp-note">ฟักไข่แล้วเลือกสัตว์ 1 ตัวพาไปเดินทาง · พรของมันทำงานบนแผนที่ตลอดการเดินทาง และเปลี่ยนตัวได้เฉพาะที่ค่าย · อาหาร 1 ถุง ${map.pets.foodGold} ทอง (Lv n → n+1 ใช้ n ถุง) · เลเวลสัตว์ไม่เกินเลเวลค่าย ÷ ${map.pets.campLevelsPerLevel} (ตอนนี้ Lv${petLevelCap(profile, map)}) · อีลิทแผนที่ 4–5 ให้เศษไข่ เศษที่เกินจากไข่ที่ยังต้องฟักใช้แทนอาหารได้</p>`;
  const cards = map.pets.kinds.map(def => card(profile, maps, map, def)).join('');
  const none = book?.owned.length ? `<button class="secondary" data-lobby="pet-choose" data-pet=""${book.chosen ? '' : ' disabled'} aria-pressed="${!book.chosen}">เดินทางโดยไม่พาสัตว์</button>` : '';
  return `<div class="pet-page" aria-labelledby="pet-title">${eggLine}${note}${cards}${none}</div>`;
}
function card(profile: Profile, maps: readonly MapDefinition[], map: MapDefinition, def: PetDefinition): string {
  const book = profile.pets; const own = book?.owned.find(p => p.kind === def.id); const chosen = book?.chosen === def.id;
  const level = own?.level ?? 1;
  const now = petBlessingText(def.blessing.kind, levelStep(map, def, level)); const later = petBlessingText(def.blessing.kind, def.blessing.at6);
  const reason = own ? '' : hatchReason(profile, maps, map, def.id as PetKind);
  const act = own
    ? `<button class="${chosen ? 'primary' : 'secondary'}" data-lobby="pet-choose" data-pet="${def.id}"${chosen ? ' disabled' : ''} aria-pressed="${chosen}">${chosen ? 'พาไปเดินทาง' : 'เลือกพาไป'}</button>${feedButtons(profile, maps, map, def.id as PetKind)}`
    : `<button class="primary" data-lobby="pet-hatch" data-pet="${def.id}"${reason ? ' disabled' : ''}>ฟักไข่เป็น${def.name}</button>${reason ? `<span class="pet-why">${hatchWhy[reason] ?? ''}</span>` : ''}`;
  return `<section id="pet-${def.id}" class="pet-card" data-owned="${!!own}" data-chosen="${chosen}">${petPortrait(def.id as PetKind)}
    <div><h3>${def.name}${own ? `<small>Lv${own.level}</small>` : ''}</h3>${own && own.level < map.pets.maxLevel ? `<p class="pet-food" id="pet-food-${def.id}">อาหาร ${own.exp}/${own.level} ถุงถึง Lv${own.level + 1}</p>` : ''}<p>${blessingIcon(def.blessing.kind)}<b>พร${now.name}</b> · ${now.text}</p>${level >= map.pets.blessingLevel ? '' : `<p class="pet-why">เลเวล ${map.pets.blessingLevel} ขึ้นไป: ${later.text}</p>`}</div>
    <div class="pet-actions">${act}</div></section>`;
}

// PET-6: feed one bag, or enough to reach the next level, with gold; one bag with a spare egg shard. A button the rules
// would refuse is disabled with the reason (the cap, the gold), so the page never offers a command that fails.
const feedWhy: Record<string, string> = { cap: 'ถึงเพดานเลเวลค่าย', gold: 'ทองไม่พอ', shards: '', bags: '', unowned: '', locked: '' };
function feedButtons(profile: Profile, maps: readonly MapDefinition[], map: MapDefinition, kind: PetKind): string {
  const pet = profile.pets?.owned.find(p => p.kind === kind); if (!pet || pet.level >= map.pets.maxLevel) return '';
  const next = bagsTo(pet, pet.level + 1);
  const btn = (bags: number, food: 'gold' | 'shards', label: string) => {
    const why = feedReason(profile, maps, map, kind, bags, food);
    return `<button class="secondary" data-lobby="pet-feed" data-pet="${kind}" data-bags="${bags}" data-food="${food}"${why ? ` disabled title="${feedWhy[why] ?? ''}"` : ''}>${label}</button>`;
  };
  const capped = feedReason(profile, maps, map, kind, 1, 'gold') === 'cap';
  return `${btn(1, 'gold', `ให้อาหาร 1 ถุง · ${map.pets.foodGold} ทอง`)}${next > 1 ? btn(next, 'gold', `ให้ ${next} ถุงถึง Lv${pet.level + 1} · ${next * map.pets.foodGold} ทอง`) : ''}${spareShards(profile.pets, map) ? btn(1, 'shards', 'ให้อาหารด้วยเศษไข่ 1 เศษ') : ''}${capped ? `<span class="pet-why">ถึงเพดานแล้ว · เพิ่มเลเวลค่ายอีกเพื่อเลี้ยงต่อ (Lv ค่าย ${(pet.level + 1) * map.pets.campLevelsPerLevel})</span>` : ''}`;
}

// PET-HOME-1: the pet home's bottom panels. `status` is the whole management page (the den's former sheet); `hatch` shows
// the kinds still to hatch, `feed` the hatched pets' food buttons, `release` who plays in the room (a device preference).
export type PetHomeView = 'hatch' | 'feed' | 'status' | 'release' | 'decor' | 'hero';
export function petHomePanel(profile: Profile, maps: readonly MapDefinition[], map: MapDefinition, view: PetHomeView, out: readonly PetKind[] = []): string {
  if (view === 'status') return petPage(profile, maps, map);
  const book = profile.pets; const eggs = book?.eggs ?? 0; const shards = book?.shards ?? 0;
  const owned = (k: PetDefinition) => !!book?.owned.some(p => p.kind === k.id);
  if (view === 'hatch') {
    const left = map.pets.kinds.filter(k => !owned(k));
    const line = `<div class="pet-eggs"><span class="glass-capsule">ไข่เลือกได้ <b>${eggs}</b></span><span class="glass-capsule">เศษไข่ <b>${shards}/${map.pets.eggShards}</b></span></div>`;
    if (!left.length) return `<div class="pet-page">${line}<p class="camp-note" id="home-hatch-none">ฟักครบทุกชนิดแล้ว · เศษไข่ที่เหลือใช้แทนอาหารได้</p></div>`;
    const why = eggs || shards >= map.pets.eggShards ? '' : `<p class="camp-note" id="home-hatch-none">${hatchWhy.egg} · หรือสะสมเศษไข่ ${map.pets.eggShards} เศษจากอีลิท</p>`;
    return `<div class="pet-page">${line}${why}${left.map(def => card(profile, maps, map, def)).join('')}</div>`;
  }
  if (view === 'feed') {
    const mine = map.pets.kinds.filter(owned);
    const line = `<div class="pet-eggs"><span class="glass-capsule">ทอง <b>${profile.bank.gold}</b></span><span class="glass-capsule">เศษไข่เหลือใช้ <b>${spareShards(book, map)}</b></span><span class="glass-capsule">เพดาน <b>Lv${petLevelCap(profile, map)}</b></span></div>`;
    if (!mine.length) return `<div class="pet-page">${line}<p class="camp-note" id="home-feed-none">ยังไม่มีสัตว์ให้ป้อนอาหาร · ฟักไข่ก่อน</p></div>`;
    return `<div class="pet-page">${line}${mine.map(def => feedCard(profile, maps, map, def)).join('')}</div>`;
  }
  if (view === 'release') {
    const mine = map.pets.kinds.filter(owned);
    if (!mine.length) return `<div class="pet-page"><p class="camp-note" id="home-release-none">ยังไม่มีสัตว์ที่ฟักแล้ว · ห้องเปิดได้แม้ยังไม่มีสัตว์</p></div>`;
    const rows = mine.map(def => { const on = out.includes(def.id as PetKind);
      return `<button id="home-release-${def.id}" class="pet-release secondary" data-home="release" data-pet="${def.id}" aria-pressed="${on}">${petPortrait(def.id as PetKind)}<span>${def.name}</span><b>${on ? 'กำลังเล่น' : 'พักในรัง'}</b></button>`; }).join('');
    return `<div class="pet-page"><p class="camp-note">ปล่อยให้เดินเล่นในห้องหรือเรียกกลับรัง · ไม่เปลี่ยนตัวที่พาไปเดินทาง (เลือกได้ในแผงสถานะ)</p><div class="pet-release-list">${rows}</div></div>`;
  }
  return `<div class="pet-page"><p class="camp-note" id="home-decor-soon">ร้านเฟอร์นิเจอร์และการจัดห้องมาในระยะถัดไป · ราคาและการซื้อจะตรวจบนเซิร์ฟเวอร์ให้หักทองครั้งเดียวต่อคำขอ</p></div>`;
}
function feedCard(profile: Profile, maps: readonly MapDefinition[], map: MapDefinition, def: PetDefinition): string {
  const own = profile.pets!.owned.find(p => p.kind === def.id)!;
  const food = own.level < map.pets.maxLevel ? `<p class="pet-food" id="pet-food-${def.id}">อาหาร ${own.exp}/${own.level} ถุงถึง Lv${own.level + 1}</p>` : '<p class="pet-food">เลเวลสูงสุดแล้ว</p>';
  return `<section id="pet-${def.id}" class="pet-card" data-owned="true" data-chosen="${profile.pets!.chosen === def.id}">${petPortrait(def.id as PetKind)}
    <div><h3>${def.name}<small>Lv${own.level}</small></h3>${food}</div><div class="pet-actions">${feedButtons(profile, maps, map, def.id as PetKind)}</div></section>`;
}

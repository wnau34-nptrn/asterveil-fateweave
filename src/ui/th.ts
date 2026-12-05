import type { MineAction } from '../core/world/mine';
import {bossNames,bossDescription} from './boss-equipment';
import type { ActionId, PassiveId, BattleEvent, BattleState, EncounterDefinition, Intent, IntentAim, TalentCap, TalentRule } from '../core/battle/types';
import { TOME_LINES, TOME_SIZES, type BoardKind, type ContractKind, type SweepReward, type TomeBag, type TomeLine, type TomeSize } from '../core/world/types';
import type { EquipmentRules, ExpGain, ExpeditionState, Gear, GearSlot, GearStat, Item, PotionId, PotionRules, ResourceId, Resources, SetDefinition, SetId, TalentNodeDef, MapEventKind, EventChoice, EventRules, QuestObjective, SideQuestDefinition, SideQuestKind, ShopItemId, MapEventDefinition, Profile } from '../core/world/types';
import type { GearSpecial, HeroDefinition } from '../core/battle/types';
import { setCounts, statLines } from '../core/world/equipment';
import { BEAT_MAX, braceStrikePower, CHARGE_EXPOSED, PIERCE_BEHIND, PIN_PERCENT, SHOVE_LOCK, SPEARWALL_MAX, SPEARWALL_STEP, DEEP_BEAT_LOW, ROUND_PAIR_BONUS, HEX_MAX, hexTickPower, PET_SOURCE, petPlan, CHI_MAX, RELEASE_PER_CHI, releasePower, saintRatioOf, vowThresholdOf, VOW_PERCENT, VOW_SHIELD, LAST_LIGHT_P4, SHARE_COST, SHARE_COST_LIGHT, SHARE_COST_DEEP, CATALYST_PER_ROUND, CATALYST_SPLASH, HASTE_BATON, SLAM_GRUDGE, SLAM_GRUDGE_MAX, AEGIS_SHARD, ARCANE_MAX, DISPEL_PER_CHARGE, EIRA_STEADY_CUT, CIRCLE_HP_PERCENT, SOLO_NOTE, FINALE_PER_ROUND, NOTE_MAX_ROUNDS, CHALLENGE_GRUDGE_MAX, ROUSE_CUT, SANCTUARY_HEAL, BLADE_HITS, COAT_HITS, VENOM_MAX, VENOM_TICK, VENOM_ROUNDS, VENOM_BURST, DREAD_FINALE, FURY_EXPOSED, GUARD_STONE_HEAL, SOLO_TIMES, PARRY_REDUCTION, levelBarrier, rallyReductionOf, skillCooldown, skillLevel, ambushBonusOf, capAmount, corrodeBonusOf, finaleHealPower, guardReductionOf, hasCap, skillPower, songPower, talentRule, tauntReductionOf } from '../core/battle/engine';
import type { IconName } from './icons';
export const thaiFont = '"Noto Sans Thai", "Leelawadee UI", Tahoma, sans-serif';
export const heroText: Record<string, { name: string; role: string; help: string; icon: string }> = {
  guardian: { name: 'เอกิส', role: 'อัศวิน', help: 'รับแทนเพื่อนและหยุดการโจมตี', icon: '♜' },
  garran: { name: 'การ์แรน', role: 'ทหารหอก', help: 'ตั้งทวนแทงสวนการโจมตีกายภาพ', icon: '⟋' },
  mira: { name: 'มิร่า', role: 'นักธนู', help: 'ยิงสกัดให้ศัตรูไปลงมือท้ายสุด', icon: '➶' },
  lio: { name: 'ลิโอ', role: 'นักกวีรูน', help: 'บรรเลงเพลงค้างไว้ เพิ่มพลังโจมตีหรือฟื้นเลือดทั้งทีม', icon: '♪' },
  brann: { name: 'แบรนน์', role: 'ผู้พิทักษ์ค้อน', help: 'ยั่วยุให้ศัตรูทุกตัวตีตัวเองและรับเบาลง', icon: '⛨' },
  sefa: { name: 'เซฟา', role: 'นักสอดแนม', help: 'จู่โจมก่อนศัตรูขยับและก้าวเงาหลบการโจมตี', icon: '↯' },
  toma: { name: 'โทมะ', role: 'นักเล่นแร่', help: 'กรดกัดกร่อนและยาเร่งให้เพื่อนลงมือก่อน', icon: '⚗' },
  tracer: { name: 'ไลรา', role: 'นักดาบ', help: 'ติดตราแล้วฟันเจาะจุด', icon: '➶' },
  weaver: { name: 'ไอรา', role: 'จอมเวท', help: 'ศรเวทและโล่ป้องกัน', icon: '✧' },
  metta: { name: 'คอริน', role: 'นักบุญรบ', help: 'โจมตีแล้วแบ่งเลือดให้เพื่อนที่บาดเจ็บ', icon: '✚' },
  thiran: { name: 'โอดราน', role: 'นักบุญรบ', help: 'รุกแนวหน้าและเปลี่ยนดาเมจเป็นเลือดให้เพื่อน', icon: '✚' },
  kael: { name: 'เคล', role: 'นักมวย', help: 'สะสมปราณจากหมัดที่ทำเลือดลด แล้วจ่ายปิดท่า', icon: '✊' },
  astrid: { name: 'แอสทริด', role: 'โหราจารย์', help: 'เบนท่าศัตรูไปลงศัตรูอีกตัว เลื่อนท่าใหญ่ออกไปหนึ่งรอบ และเรียกดาวตกใส่ศัตรูทั้งหมด', icon: '✦' },
  wynne: { name: 'วินน์', role: 'นักสาป', help: 'ผูกสาปซ้อนชั้นที่ทำดาเมจทุกจบรอบ แล้วดึงด้ายให้สาปทำงานทันที', icon: '✂' },
  lalin: { name: 'เซรีส', role: 'นักเต้นรำ', help: 'คืนคูลดาวน์ให้เพื่อน ไม่เพิ่มเทิร์นหรือเปลี่ยนคิว', icon: '♪' },
  wila: { name: 'อิโซลด์', role: 'นักเต้นรำ', help: 'กระจายจังหวะให้สกิลของทีมพร้อมเร็วขึ้น', icon: '♪' },
  healer: { name: 'เซเรน', role: 'นักบวช', help: 'รักษาคนเดียวหรือฟื้นฟูทั้งทีม', icon: '✚' },
};
const names: Record<string, string> = { lio: 'ลิโอ', brann: 'แบรนน์', sefa: 'เซฟา', toma: 'โทมะ', mira: 'มิร่า', garran: 'การ์แรน', guardian: 'เอกิส', tracer: 'ไลรา', weaver: 'ไอรา', healer: 'เซเรน', party: 'ทั้งทีม', pet: 'สัตว์เลี้ยง' };
const foeLabel = (e: EncounterDefinition['enemies'][number]) => e.displayName ?? e.name;
export function actorName(id: string | undefined, data: EncounterDefinition): string {
  // Enemies carry the battle's monster level (2D-1).
  const foe = id ? data.enemies.find(e => e.id === id) : undefined;
  if (foe) {
    // Identical foes share their displayed name; targeting still uses the stable actor ID.
    const name = foeLabel(foe);
    return data.level ? `Lv${data.level} ${name}` : name;
  }
  return id ? heroText[id]?.name ?? names[id] ?? data.heroes.find(h => h.id === id)?.name ?? 'เป้าหมาย' : 'ทีม';
}
// Who an announced enemy turn affects, in words: a phase change, a charge, the whole party or one hero.
export function intentTargetThai(intent: Intent, data: EncounterDefinition, recipient = intent.targetId): string {
  return intent.raiseCrystalArmor ? 'ตัวเอง' : intent.special === 'phase' ? 'เปลี่ยนช่วงการต่อสู้' : intent.charge ? 'รวบรวมพลัง' : intent.all ? 'ทั้งทีม' : actorName(recipient, data);
}
// Seer delay (save v51): the stand-in move names the big move pushed to next round; that move then reads as delayed once.
export function intentDelayThai(intent: Intent): string {
  return intent.delayedMove ? `${intentName({ ...intent, name: intent.delayedMove })} เลื่อนไปรอบหน้า` : intent.delayedOnce ? 'ถูกเลื่อนแล้ว · เลื่อนซ้ำไม่ได้' : '';
}
// Enemy aim (owner 2026-11-19): how a move picks its target, shown with the announced move and in the foe's notes.
export const aimThai: Record<IntentAim, string> = { weakest: 'เล็ง HP ต่ำสุด', support: 'ไล่สายสนับสนุน', pack: 'ตามฝูง' };
export const aimNoteThai: Record<IntentAim, string> = { weakest: 'เลือกคนที่ HP เหลือ % ต่ำสุด', support: 'เลือกสายสนับสนุน/ฮีลก่อน', pack: 'ตีตามเป้าของศัตรูตัวแรกในกลุ่ม' };
// The rule line under an announced enemy turn.
export function intentRuleThai(intent: Intent): string {
  if (intent.raiseCrystalArmor) return 'กางเกราะสะท้อนเวท · ทุบให้แตกหรือรอให้หมด';
  if (intent.crystalCollapse) return 'โดนทั้งทีม · ใช้โล่หรือตั้งรับ · ขัดจังหวะไม่ได้';
  if (intent.special === 'phase') return 'ไม่โจมตีเทิร์นนี้ · เรียกพวก/เปลี่ยนท่า · ขัดจังหวะไม่ได้';
  // P11-05: a staggered move (a breakable charge was cancelled), a summon, the breakable charge and the court bonus.
  if (intent.special === 'stagger') return 'เสียหลัก · ไม่มีดาเมจรอบนี้';
  const label = intentDelayThai(intent), delay = label ? `${label} · ` : '';
  if (intent.summon) return `${delay}ไม่ทำความเสียหาย · เรียกลูกน้องที่ล้มกลับมา · ขัดจังหวะไม่ได้`;
  if (intent.charge) return `${delay}${intent.breakable ? '<b class="intent-tag">ทำลายได้</b> · ตัดจังหวะ (Bash/Sigil) แล้วท่าถัดไปเสียหลัก · ' : ''}ไม่ทำความเสียหาย · ท่าถัดไปแรงมาก เตรียมป้องกัน`;
  const reach = intent.all ? 'โดนทุกคน · ตั้งรับแทนไม่ได้' : intent.kind === 'physical' ? 'แนวหน้ารับก่อน' : 'ถึงแนวหลังได้';
  return delay + (intent.court ? `<b class="intent-tag">ราชสำนัก +${intent.court}%</b> · ` : '') + (intent.aim ? `<b class="intent-tag">${aimThai[intent.aim]}</b> · ` : '') + (intent.unstoppable ? `${reach} · ขัดจังหวะไม่ได้` : reach);
}
// A boss phase's name, from the same move-name table.
export const phaseThai = (name: string): string => intentName({ name } as Intent);
export function intentName(intent: Intent): string {
  return ({ 'Raking Slash': 'ฟันกวาด', 'Rift Bolt': 'ลำแสงรอยแยก', 'Crushing Blow': 'ทุบหนัก', 'Shadow Knife': 'มีดเงา', 'Rift Fury': 'โทสะรอยแยก', 'War Cry': 'คำรามศึก',
    'Seed Spark': 'ประกายเมล็ด', 'Tusk Charge': 'พุ่งงา', 'Thorn Pounce': 'ตะครุบหนาม', 'Spore Hex': 'คำสาปสปอร์', 'Thorn Bloom': 'หนามผลิบาน',
    'Briar Lash': 'แส้หนาม', 'Rune Lash': 'แส้อักขระ', 'Ribbon Snare': 'ริบบิ้นรัด', 'Crystal Fist': 'หมัดผลึก', 'Crystal Armor': 'เกราะผลึก', 'Crystal Collapse': 'ผลึกถล่ม', 'Crystal Split': 'แตกเป็นผลึกย่อย', 'Shard Beam': 'ลำแสงผลึก', 'Shard Prick': 'ผลึกแทง', 'Horn Charge': 'พุ่งเขา', 'Shard Burst': 'ผลึกระเบิด',
    'Jelly Bounce': 'กระเด้งชน', 'Ember Spark': 'ประกายถ่าน', 'Nip': 'งับ', 'Shield Smash': 'ทุบโล่', 'Mace Swing': 'ฟาดกระบอง', 'Thorn Bite': 'กัดหนาม',
    'Spore Dust': 'ฝุ่นสปอร์', 'Call the Hunt': 'เรียกพวกล่า', 'Call the Rift': 'เรียกวิญญาณรอยแยก', 'Rift Awakening': 'รอยแยกตื่น', 'Thorn Rage': 'โทสะพงหนาม', 'Gather Thorns': 'รวบรวมหนาม', 'Thorn Tempest': 'พายุหนามคลั่ง', 'Rift Gathering': 'รวบรวมพลังรอยแยก', 'Rift Cataclysm': 'มหันตภัยรอยแยก', 'Rift Wave': 'คลื่นรอยแยกกวาด', 'Thorn Storm': 'พายุหนาม', 'Rift Beam': 'คลื่นรอยแยก', 'Star Flame': 'เปลวดาว', 'Crystal Stab': 'แทงขาผลึก' } as Record<string, string>)[intent.name] ?? intent.name;
}
export function skillDescription(action: ActionId, heroId: string, data: EncounterDefinition): string {
  const skill = { ...data.skills[action], power: skillPower(data, heroId, action), cooldown: skillCooldown(data, heroId, action) };
  const hero = data.heroes.find(h => h.id === heroId)!;
  const cooldown = skill.cooldown ? ` ใช้แล้วพร้อมอีกครั้งใน ${skill.cooldown} รอบ` : '';
  const text: Record<ActionId, string> = {
    attack: `โจมตีศัตรู ${hero.attack}${hero.empoweredByStatuses ? ` หรือ ${hero.attack + data.rules.markedBonus} เมื่อเป้าหมายติดตรา (ใช้ตราหมด)` : ''} กำจัดผู้โจมตีได้ก็หยุดการโจมตีของมัน`,
    guard: `เอกิสรับการโจมตีแทนคนที่ศัตรูเล็ง ลดความเสียหาย ${Math.round(guardReductionOf(data, heroId) * 100)}% ปัดความเสียหายที่เหลือขึ้น แล้วใช้โล่ก่อนเลือด ป้องกันการโจมตีศัตรูถัดไปที่แสดงไว้ หมดเมื่อรับการโจมตีหรือถึงเทิร์นเอกิสอีกครั้ง`,
    bash: `โจมตี ${skill.power} และหยุดเทิร์นถัดไปของเป้าหมายหากการโจมตีนั้นเป็นกายภาพ พลังงานยังโจมตีต่อได้`,
    mark: `ยังไม่ทำความเสียหาย ติดตรา ${data.rules.markDuration} รอบรวมรอบนี้ เพื่อให้ไลราโจมตีหรือฟันเจาะจุดแรงขึ้น ${data.rules.markedBonus} (ใช้ตราหมดเมื่อโจมตี)`,
    execute: `ฟันเจาะจุด ${skill.power} หรือ ${skill.power + data.rules.markedBonus} เมื่อเป้าหมายติดตรา ใช้ตราหมด`,
    bolt: `ยิงศรเวทสร้างความเสียหาย ${skill.power} ให้ศัตรูหนึ่งตัว`,
    ward: `ให้โล่ ${skill.power} แก่เพื่อนที่ยังยืนอยู่ 1 คน โล่รับความเสียหายก่อนเลือด ไม่ซ้อนกัน อยู่จนถูกใช้หมด`,
    heal: `ฟื้นเลือด ${skill.power} ให้เพื่อนที่ยังยืนอยู่ 1 คน ไม่เกินเลือดสูงสุด`,
    prayer: `ฟื้นเลือดคนละ ${skill.power} ให้ทุกคนที่ยังยืนอยู่ ไม่เกินเลือดสูงสุด ไม่ชุบชีวิต`,
    brace: `แทงเป้าทันที ${braceStrikePower(data, heroId)} (ตีถึงแถวหลังเหมือนแทงทะลวง) แล้วตั้งทวนรอ เมื่อศัตรูโจมตีกายภาพใส่เพื่อนแนวหน้าคนใดก็ได้ (รวมตัวเอง) ครั้งแรก จะแทงสวนกลับ ${skill.power} หลังโดนตี อยู่จนสวนแล้วหรือถึงเทิร์นของตัวเองอีกครั้ง พลังงานไม่ทำให้สวน`,
    pierce: `แทงทะลวงสร้างความเสียหาย ${skill.power} ให้ศัตรูหนึ่งตัว ถ้าเป้าอยู่แถวหน้า ศัตรูที่ยืนหลังเป้าในคอลัมน์เดียวกันโดน ${Math.floor(skill.power * (hasCap(data, heroId, 'pierceline') ? 100 : PIERCE_BEHIND) / 100)}`,
    hinder: `ยิงสกัด ${skill.power} และเป้าหมายจะไปลงมือท้ายสุดในรอบถัดไป (ลำดับรอบนี้ไม่เปลี่ยน) ใช้ขวางศัตรูที่เร็วก่อนที่มันจะได้ตีก่อนทีม`,
    volley: `ยิงห่าธนูใส่ศัตรูทุกตัว ตัวละ ${skill.power}`,
    acid: `ปาขวดกรด ${skill.power} แล้วเป้าหมายถูกกัดกร่อน ${data.rules.corrodeDuration} รอบรวมรอบนี้ ทุกการโจมตีของทีมใส่ตัวนี้แรงขึ้น +${corrodeBonusOf(data, heroId)}`,
    ambush: `จู่โจม ${skill.power} หรือ ${skill.power + ambushBonusOf(data, heroId)} ถ้าเป้าหมายยังไม่ได้ลงมือในรอบนี้ (ดูคิว SPD) ใช้ได้ดีกับศัตรูที่ช้ากว่า`,
    evade: `ก้าวเงา: โจมตี ${skill.power} แล้วเตรียมหลบ การโจมตีของศัตรูครั้งแรกที่โดนเซฟา (กายภาพหรือพลังงาน) จะพลาดทั้งหมด อยู่จนหลบแล้วหรือถึงเทิร์นของตัวเองอีกครั้ง`,
    taunt: `ยั่วยุศัตรูทุกตัว ตั้งแต่ตอนนี้จนถึงเทิร์นถัดไปของแบรนน์ การโจมตีของศัตรูทุกครั้ง (กายภาพหรือพลังงาน) จะเล็งมาที่แบรนน์ และเขารับเบาลง ${Math.round(tauntReductionOf(data, heroId) * 100)}% แผนโจมตีศัตรูจะแสดงเป้าใหม่ทันที`,
    slam: `ทุบค้อนรูน ${skill.power} หรือ ${skill.power + data.rules.quakeBonus} ถ้าท่าถัดไปของเป้าหมายเล็งผู้ใช้ · แค้นสะสม: +${SLAM_GRUDGE}% ของดาเมจที่แบรนน์รับตั้งแต่คำสั่งก่อน (สูงสุด +${SLAM_GRUDGE_MAX})`,
    valor: `บรรเลงเพลงกล้าค้างไว้ ทุกการโจมตีของทีมแรงขึ้น +${songPower(data, heroId, 'valor')} (รวมสกิลและการสวน) จนกว่าจะเปลี่ยนเพลงหรือลิโอล้ม เล่นได้ทีละเพลง`,
    mend: `บรรเลงเพลงฟื้นค้างไว้ ทุกคนที่ยังยืนอยู่ฟื้นเลือด ${songPower(data, heroId, 'mend')} เมื่อเริ่มแต่ละรอบใหม่ จนกว่าจะเปลี่ยนเพลงหรือลิโอล้ม เล่นได้ทีละเพลง`,
    haste: `ให้ยาเร่งเพื่อนที่ยังยืนอยู่ 1 คน: ถ้ายังไม่ได้ลงมือในรอบนี้ ได้ลงมือต่อจากโทมะทันที ถ้าลงมือไปแล้ว (หรือให้ตัวเอง) ได้ลงมือก่อนทุกคนในรอบถัดไป · ส่งไม้: การลงมือครั้งนั้นแรงขึ้น ${HASTE_BATON}% (ดาเมจ รักษา และโล่) ไม่เพิ่มเทิร์น แค่เปลี่ยนลำดับ`,
    rally: `ตั้งรับหมู่ เพื่อนทุกคนที่ยังยืนอยู่ (รวมเอกิส) ลดความเสียหาย ${Math.round(rallyReductionOf(data, heroId) * 100)}% จากการโจมตีครั้งแรกที่โดน จนถึงเทิร์นถัดไปของเอกิส`,
    finisher: `ปลิดชีพ ${skill.power} หรือ ${skill.power * 2} ถ้าเลือดศัตรูต่ำกว่า ${data.rules.finisherThreshold * 100}% ไม่ใช้ตรา`,
    sigil: `ตรึงเวท ${skill.power} และยกเลิกท่าพลังงานครั้งถัดไปของเป้าหมาย ท่ากายภาพยังโจมตีตามปกติ (กระแทกโล่ใช้หยุดกายภาพ)`,
    sanctuary: `พรค้างให้เพื่อนที่ยังยืนอยู่ 1 คน (รวมตัวเอง) อยู่ได้ทั้งศึก: ครั้งแรกที่จะล้ม เหลือเลือด 1 แล้วรักษา ${SANCTUARY_HEAL} ทันที (ไม่ใช้เทิร์น) แล้วพรหมด · คนที่มีพรอยู่แล้วให้ซ้ำไม่ได้`,
    spearwall: `ตั้งกำแพงทวน ทุกครั้งที่ศัตรูโจมตีกายภาพใส่เพื่อนแนวหน้า (รวมตัวเอง) จะโดนแทงสวน ${skill.power} และแนวหน้ารับกายภาพลดลงอีก ${SPEARWALL_STEP}% ต่อครั้งที่สวน (สูงสุด ${SPEARWALL_STEP * SPEARWALL_MAX}%) จนถึงเทิร์นถัดไปของการ์แรน`,
    weakshot: `ยิงศรจุดอ่อน ${skill.power} หรือ ${skill.power + data.rules.weakshotBonus} ถ้าเป้าหมายถูกยิงสกัดเลื่อนเทิร์นอยู่`,
    bomb: `ปาขวดระเบิดใส่ศัตรูทุกตัว ตัวละ ${skill.power} ตัวที่ถูกกัดกร่อนอยู่โดนแรงขึ้นตามโบนัสกรด`,
    backstab: `พายุคม: ฟันเป้าเดียวรัว ${BLADE_HITS} ครั้ง ครั้งละ ${skill.power} (รวม ${BLADE_HITS * skill.power}) ทุกครั้งนับเป็นการโดนแยกกัน จึงได้โบนัสต่อการโดนทุกครั้ง`,
    quake: `ทุบปฐพีใส่ศัตรูแถวหน้าทุกตัว ตัวละ ${skill.power} ถ้าแถวหน้าว่างโดนแถวหลังแทน`,
    challenge: `ท้าดวลศัตรู 1 ตัว: โจมตี ${skill.power} และท่าถัดไปของมันจะเล็งเอกิสแทน (แผนโจมตีแสดงเป้าใหม่ทันที) · แค้นสะสม: ดาเมจที่ตัวนั้นทำกับเอกิสจนถึงเทิร์นถัดไป บวกเข้าการโจมตีครั้งแรกในเทิร์นถัดไปของเอกิส (สูงสุด +${CHALLENGE_GRUDGE_MAX})`,
    bulwark: `กำแพงโล่ เพื่อนแนวหน้าทุกคนรับความเสียหายลดลง ${skill.power}% จนถึงเทิร์นถัดไปของผู้ใช้ ไม่เปลี่ยนเป้าศัตรู`,
    rouse: `ยืนเคียงข้าง รับแทนเพื่อนที่ยังยืนและมีสัดส่วนเลือดต่ำสุด (ไม่นับตัวเอง) ทุกท่าเป้าเดี่ยวจนถึงเทิร์นถัดไปของผู้ใช้ ลดความเสียหาย ${Math.round(guardReductionOf(data, heroId) * 100)}% แล้วเบาลงอีก ${ROUSE_CUT}%`,
    parry: `ตั้งท่าปัดดาบ จนถึงเทิร์นถัดไปของไลรา การโจมตีกายภาพครั้งแรกที่โดนเธอเบาลง ${PARRY_REDUCTION * 100}% แล้วเธอฟันสวน ${skill.power}`,
    lunge: `พุ่งตัด ${skill.power} หรือ ${skill.power + data.rules.markedBonus} เมื่อเป้าหมายติดตรา (ใช้ตราหมด) ตีทะลุแถวหน้าถึงแถวหลังได้`,
    sweep: `ฟันกวาดศัตรูแถวหน้าทุกตัว ตัวละ ${skill.power} ถ้าแถวหน้าว่างโดนแถวหลังแทน แล้วติดตราเป้าที่เหลือเลือดน้อยสุดในแถวที่โดน`,
    storm: `พายุเวทโจมตีศัตรูทุกตัว ตัวละ ${skill.power} (พลังงาน)`,
    aegis: `เกราะผลึก เพื่อนทุกคนที่ยังยืนอยู่ได้โล่ ${skill.power} ไม่ซ้อนกับโล่ที่หนากว่า · ใครโล่แตกหมด ศัตรูที่ตีแตกโดนสะท้อน ${AEGIS_SHARD}`,
    dispel: `ปลดพลังเวท: ทุกครั้งที่ศรเวทโดนเป้า ไอราได้ประจุเวท 1 (สูงสุด ${ARCANE_MAX}) ท่านี้ใช้ประจุทั้งหมด ยิงพลังงาน ${skill.power} + ${DISPEL_PER_CHARGE} ต่อประจุ ตีถึงแถวหลังแม้แถวหน้าบัง`,
    revive: `ชุบเพื่อนที่ล้มในศึกนี้กลับมาด้วยเลือด ${skill.power}% ของเลือดสูงสุด ใช้ได้ 1 ครั้งต่อศึก คนที่ฟื้นได้เทิร์นตั้งแต่รอบถัดไป`,
    halo: `วงแสงคุ้มกัน จนถึงเทิร์นถัดไปของเซเรน ทุกคนรับความเสียหายพลังงานลดลง ${skill.power}%`,
    bless: `พรต่อเนื่อง เพื่อนที่ยังยืน 1 คน (รวมตัวเอง) ฟื้นเลือด ${skill.power} ทันที และอีก ${skill.power} ตอนเริ่มรอบถัดไป (ส่วนหลังหมดถ้าผู้ใช้ล้ม)`,
    hold: `ปักทวนตรึง ${skill.power + capAmount(data, heroId, 'holdcounter')} และท่าถัดไปของเป้าเบาลง ${PIN_PERCENT + capAmount(data, heroId, 'holdfirm')}%`,
    halt: `แทง ${skill.power} แล้วผลักศัตรูแถวหน้าไปแถวหลัง ตัวแถวหลังในคอลัมน์เดียวกันมาแทน จนจบเทิร์นถัดไปของตัวที่ถูกผลัก แล้วกลับที่เดิม · ผลักตัวเดิมซ้ำไม่ได้ ${SHOVE_LOCK} รอบ บอสและตัวใหญ่ไม่ถูกผลัก`,
    warcry: `พุ่งหอก ${skill.power} ตีถึงแถวหลังแม้แถวหน้าบัง แต่การ์แรนรับความเสียหายเพิ่ม ${CHARGE_EXPOSED}% จนถึงเทิร์นถัดไป`,
    disengage: `ยิงถอยหลัง ${skill.power} แล้วมิราหลบท่ากายภาพครั้งแรกที่โดน จนถึงเทิร์นถัดไปของเธอ (ท่าพลังงานยังโดน)`,
    pin: `ศรตรึงแถว ศัตรูแถวหน้าทุกตัวโดนตัวละ ${skill.power} และแถวหน้าเลิกบังแถวหลังถึงจบรอบถัดไป ทั้งทีมตีแถวหลังได้`,
    track: `ศรตามรอย ${skill.power} ถ้าเป้าหมายถูกยิงสกัดอยู่ จะยิงซ้ำอีก ${skill.power} ตอนจบรอบ ใส่ศัตรูที่เลือดน้อยสุดในตอนนั้น (แม้เป้าแรกล้มไปแล้ว)`,
    smoke: `ขวดควัน ท่าถัดไปของเป้าหมายเบาลง ${skill.power}% ไม่ว่ากายภาพหรือพลังงาน (ลดได้แต่ไม่ยกเลิก ใช้กับท่าไม้ตายบอสได้) · ถ้าเป้าหมายติดกรดอยู่แล้ว ควันลามไปศัตรูข้าง ๆ ในแถวเดียวกัน เบาลง ${Math.round(skill.power / 2)}%`,
    fury: `ยาคลั่ง เพื่อน 1 คน (รวมตัวเอง) โจมตีแรงขึ้น ${skill.power}% จนจบรอบถัดไป แต่รับความเสียหายเพิ่ม ${FURY_EXPOSED}% ในช่วงเดียวกัน`,
    catalyst: `ตัวเร่งปฏิกิริยา ${skill.power} ถ้าเป้าหมายถูกกัดกร่อนอยู่ กรดทำงานทันทีหนึ่งรอบ +${CATALYST_PER_ROUND} (กรดยังอยู่ ไม่ล้าง) และกระเด็น ${CATALYST_SPLASH}% ไปศัตรูข้าง ๆ ในแถวเดียวกัน`,
    knives: `เคลือบพิษ: ปามีดใส่ศัตรูแถวหลังทุกตัว ตัวละ ${skill.power} แม้แถวหน้าบังอยู่ (แถวหลังว่างจะโดนแถวหน้าแทน) แล้ว ${COAT_HITS} การโดนถัดไปของเซฟาติดพิษ 1 ชั้นต่อครั้ง (สูงสุด ${VENOM_MAX} ชั้นต่อเป้า) พิษกิน ${VENOM_TICK} ต่อชั้นตอนจบรอบ อยู่ ${VENOM_ROUNDS} รอบ`,
    decoy: `เงาคุ้มกัน ให้ก้าวเงาแก่เพื่อนที่ยังยืน 1 คน (ไม่ใช่ตัวเอง) หลบกายภาพหรือพลังงานครั้งแรกจนถึงเทิร์นถัดไปของผู้ให้`,
    disarm: `ระเบิดพิษ: ใช้กับเป้าที่ติดพิษของเซฟา โจมตี ${skill.power} แล้วพิษทุกชั้นระเบิดทันที ชั้นละ ${VENOM_BURST} และกระเด็นครึ่งหนึ่งไปศัตรูข้าง ๆ ในแถวเดียวกัน พิษบนเป้าหมดไป`,
    stonearmor: `เกราะหิน แบรนน์ได้โล่ ${skill.power}% ของเลือดสูงสุด (${Math.round(hero.maxHp * skill.power / 100)}) ไม่ซ้อนกับโล่ที่หนากว่า`,
    guardstone: `ศิลาดึง ท่าเป้าเดี่ยวแรกที่เล็งเพื่อนที่เลือกจนถึงเทิร์นถัดไปของผู้ใช้ เปลี่ยนมาใส่ผู้ใช้ ลด ${skill.power}% และผู้ใช้ฟื้นเลือด ${GUARD_STONE_HEAL} เมื่อรับท่า ไม่ดึงท่าหมู่หรือท่ารวบรวมพลัง`,
    tremor: `ปฐพีสั่น ศัตรูแถวหน้าทุกตัวโดน ${skill.power} แล้วท่าถัดไปเล็งผู้ใช้ ถ้าแถวหน้าว่างโดนแถวหลังแทน`,
    dread: `บรรเลงเพลงสะท้านค้างไว้ ทุกการโจมตีของศัตรูเบาลง ${songPower(data, heroId, 'dread')}% (เล่นได้ทีละเพลง เพลงอยู่จนเปลี่ยนเพลง ลิโอล้ม หรือจบศึก) บทสุดท้ายของเพลงนี้: เพื่อนทุกคนได้โล่ ${DREAD_FINALE}`,
    note: `โน้ตคม ${skill.power} พลังงาน เพิ่ม 3 ต่อรอบที่เพลงของผู้ใช้เล่นต่อเนื่อง สูงสุด 3 รอบ (+9)`,
    solo: `เพลงเดี่ยว เลือกเพื่อน 1 คน ได้ผลเพลงที่ลิโอบรรเลงอยู่ ×${SOLO_TIMES} จนจบรอบถัดไป (เพลงกล้า = ตีแรงขึ้น · เพลงฟื้น = ฟื้นมากขึ้น) และลิโอดีดโน้ตใส่ศัตรูเลือดน้อยสุดที่ตีถึง ${SOLO_NOTE} ต้องมีเพลงกล้าหรือเพลงฟื้นเล่นอยู่`,
    finale: `จบเพลงที่บรรเลงอยู่แล้วปล่อยพลังทันที (เพลงสะท้าน = เพื่อนทุกคนได้โล่ ${DREAD_FINALE}): เพลงกล้า = โจมตีศัตรูทุกตัว ${skill.power} · เพลงฟื้น = ฟื้นเลือดทุกคน ${finaleHealPower(data, heroId)} ต้องมีเพลงของลิโอเล่นอยู่ · แรงขึ้น ${FINALE_PER_ROUND}% ต่อรอบที่เพลงเล่นต่อเนื่อง สูงสุด ${NOTE_MAX_ROUNDS} รอบ (+${FINALE_PER_ROUND * NOTE_MAX_ROUNDS}%)`,
    saintstrike: `กายภาพ ${skill.power} เป้าเดียว แล้วแบ่งเลือดให้เพื่อนจากดาเมจที่ศัตรูเสียจริง`,
    communion: `เลือกเพื่อน 1 คน: ตีกายภาพ ${skill.power} ใส่ศัตรูตัวแรกในแผนที่เล็งเพื่อนคนนั้น (ถ้าไม่มีหรือตีไม่ถึง ตีศัตรูตัวแรกที่ตีถึง) แปลงดาเมจที่ศัตรูเสียจริง ${saintRatioOf(data, heroId, action)}% เป็นเลือดให้เพื่อนที่เลือกเท่านั้น`,
    saintarc: `กายภาพ ${skill.power} ใส่ศัตรูแถวหน้า ถ้าหน้าว่างโดนหลังแทน รวมดาเมจจริงแล้วแปลง ${saintRatioOf(data, heroId, action)}% กระจายเท่ากันให้เพื่อนบาดเจ็บทุกคน`,
    vowstrike: `กายภาพ ${skill.power} เป้าเดียว ถ้ามีเพื่อนเลือดต่ำกว่า ${vowThresholdOf(data, heroId)}% แปลงดาเมจ ${VOW_PERCENT}% ให้คนนั้น (แทน ${saintRatioOf(data, heroId, action)}%) ส่วนที่เกินหลอดเป็นโล่ ไม่เกิน ${VOW_SHIELD}% ของเลือดสูงสุดของเขา (ไม่ซ้อน)`,
    sharewound: `ไม่โจมตี เลือกเพื่อนบาดเจ็บ 1 คน: ผู้ใช้เสียเลือด ${hasCap(data, heroId, 'shareDeep') ? SHARE_COST_DEEP : hasCap(data, heroId, 'shareLight') ? SHARE_COST_LIGHT : SHARE_COST}% ของเลือดสูงสุดตัวเอง (อย่างน้อย 1) เพื่อนได้ ${hasCap(data, heroId, 'shareDeep') ? '2' : '1.5'} เท่าของที่เสีย ไม่เกินเลือดที่ขาด ใช้ได้แม้ตีศัตรูไม่ถึง ต้องเหลือเลือดมากกว่าที่จ่าย`,
    lastlight: `กายภาพ ${skill.power} เป้าเดียว แบ่งเลือดให้เพื่อนเลือดต่ำสุด แล้ว${hasCap(data, heroId, 'lastlightTwo') ? 'เพื่อน 2 คน' : 'เพื่อน'}ที่สัดส่วนเลือดต่ำสุดหลังตีได้แสงคุ้มจนถึงเทิร์นถัดไปของผู้ใช้: ครั้งแรกที่จะล้ม${hasCap(data, heroId, 'metta4') ? ` เหลือเลือด ${LAST_LIGHT_P4}% ของเลือดสูงสุด` : 'เหลือเลือด 1'} ไม่ชุบชีวิต`,
    cadence: `เลือกเพื่อนที่ยังยืนอยู่คนอื่น ให้โล่ ${skill.power} (ไม่ซ้อน ใช้ค่าที่มากกว่า) และสกิลที่คูลดาวน์เหลือมากสุดพร้อมเร็วขึ้น 1 รอบ (สกิลหนึ่งถูกเร่งได้ครั้งเดียวต่อการใช้ ต้องรออย่างน้อย 1 รอบเสมอ สกิลคูลดาวน์ 4 ขึ้นไปและชุบชีวิตเร่งได้ครั้งเดียวต่อศึก)`,
    duet: `ผูกเพื่อนที่ยังยืนอยู่คนอื่น 1 คน ถึงจบรอบถัดไป: ครั้งแรกที่เพื่อนใช้สกิล เซริสตามซ้ำ ${skill.power}% ของดาเมจที่เพื่อนทำ (ลงเป้าเดิม) และ ${skill.power}% ของเลือดและโล่ที่เพื่อนให้ (รักษาเพื่อนเลือดน้อยสุด) ไม่ลดคูลดาวน์`,
    rounddance: `เพื่อนที่ยังยืนอยู่ทุกคน ยกเว้นผู้ใช้ ได้โล่ ${skill.power} (ไม่ซ้อน) และผู้ใช้ได้จังหวะ 1 ต่อเพื่อนที่ร่วมวง (สูงสุด ${BEAT_MAX})`,
    deepbeat: `ทั้งทีม: ทุกการโจมตีของศัตรูที่โดนใครก็ได้ในทีมจนจบรอบนี้เบาลง ${skill.power}% และศัตรูที่ตีโดนดาเมจเท่าที่ถูกกันไว้กลับไป ผู้ใช้ได้จังหวะ 1`,
    echofoot: `กายภาพ ${skill.power} เป้าเดียว และผู้ใช้ได้จังหวะ 1`,
    closingstep: `ใช้จังหวะทั้งหมด ศัตรูทุกตัวโดน ${skill.power} + ${skill.power} ต่อจังหวะ จังหวะได้เมื่อเพื่อนใช้สกิล (สูงสุด ${BEAT_MAX})`,
    gatherfist: `กายภาพ ${skill.power} เป้าเดียว ทำเลือดศัตรูลดได้ สะสมปราณ 1`,
    releasefist: `จ่ายปราณทั้งหมด (ต้องมีอย่างน้อย 1) กายภาพ ${data.skills.releasefist.power} + ${RELEASE_PER_CHI} ต่อแต้ม · จ่าย 1/2/3 แต้ม = ${[1, 2, 3].map(n => releasePower(data, heroId, n)).join('/')}`,
    flowfist: `กายภาพ ${skill.power} เป้าเดียว ทำเลือดลดได้ สะสมปราณ 2 แทน 1`,
    circlefist: `จ่ายปราณ 1 (ไม่มีปราณ: จ่ายเลือด ${CIRCLE_HP_PERCENT}% ของเลือดสูงสุดแทน) กายภาพ ${skill.power} ใส่ศัตรูแถวหน้าทุกตัว ถ้าหน้าว่างโดนหลังแทน`,
    storedfist: `กายภาพ ${skill.power} เป้าเดียว ไม่สะสมและไม่จ่ายปราณที่มี · ปะทะท่า: ถ้าท่าถัดไปของเป้าเล็งเคล ท่านั้นเบาลงเท่าดาเมจที่หมัดทำได้จริง (เหลือแค่ส่วนต่าง)`,
    perfectfist: `จ่ายปราณ 3 กายภาพ ${skill.power} เป้าเดียว`,
    deflectfate: `พลังงาน ${skill.power} ใส่ศัตรูผู้โจมตี แล้วเลือกศัตรูอีกตัวเป็นผู้รับ ท่าโจมตีเป้าเดี่ยวครั้งถัดไปของมันในรอบนี้ลงที่ผู้รับแทน คงพลังและชนิดเดิม (ท่าหมู่/ชาร์จ/เปลี่ยนช่วง/ท่าไม้ตายขัดไม่ได้เบนไม่ได้)`,
    turncycle: `พลังงาน ${skill.power} เป้าเดียว ถ้าท่าถัดไปของเป้าเป็นท่าใหญ่ (ชาร์จ/หมู่/ไม้ตาย หรือแรงสุดในวงท่า) เลื่อนออกไป 1 รอบ: รอบนั้นใช้ท่าถัดไปในวงแทน ท่าใหญ่มารอบหน้า (ชาร์จเลื่อนพร้อมท่าแรงที่ตามมา) ศัตรูยังได้เทิร์นปกติ · ท่าเดิมเลื่อนซ้ำไม่ได้จนออกจริง · ท่าที่ถูกขัด/ถูกเบนรอบนั้นเลื่อนไม่ได้ · ท่าอื่นโดนพลังงานอย่างเดียว`,
    starneedle: `เข็มดาวพลังงาน ${skill.power} เป้าเดียว`,
    crossing: `พลังงาน ${skill.power} แล้วเบนท่าปกติถัดไปของเป้าไปลงศัตรูอื่นที่เลือดมากสุด`,
    readorbit: `พลังงาน ${skill.power} เป้าเดียว ดูวงท่าที่จะมาถึงได้ในแผงสถานะศัตรู`,
    doubledial: `ตั้งท่าเทิร์นนี้ ดาวตกลงตอนจบรอบ พลังงาน ${skill.power} ใส่ศัตรูทุกตัว${capAmount(data, heroId, 'seerMeteorBig') ? ` (+${capAmount(data, heroId, 'seerMeteorBig')} ใส่ตัวที่ท่าถัดไปเป็นท่าใหญ่)` : ''} · ถ้าผู้ใช้ล้มก่อนจบรอบ ท่าหาย`,
    threadhex: `ผูกสาปเพิ่ม 1 ชั้น (สูงสุด ${HEX_MAX}) ทุกจบรอบเสียเลือดพลังงาน ${hexTickPower(data, heroId, 1)} ต่อชั้น อยู่ถึงจบรอบถัดไป ลงซ้ำต่ออายุ`,
    lifetoll: `เป้าที่ติดสาปของเธอ: สาปทำงานทันทีหนึ่งครั้ง เท่าจบรอบ แล้วคลายลง 1 ชั้นและต่ออายุถึงจบรอบถัดไป · สาป 1/2/3 ชั้น = พลังงาน ${[1, 2, 3].map(n => hexTickPower(data, heroId, n) + n * capAmount(data, heroId, 'hexPullHeavy')).join('/')}`,
    wovenhex: 'ศัตรูแถวหน้าทุกตัวติดสาปเพิ่ม 1 ชั้น ถ้าหน้าว่างโดนหลังแทน',
    longthread: 'ผูกสาปเพิ่ม 1 ชั้น และอยู่ถึงจบรอบที่สามนับรอบนี้',
    tollring: `ศัตรูทุกตัว: ตัวที่ติดสาปของเธอ สาปทำงานทันทีหนึ่งครั้ง (ไม่คลายชั้น) · ตัวที่ยังไม่มีสาป ติดสาป 1 ชั้น`,
    knothex: `ผูกสาปเพิ่ม 2 ชั้นในเป้าเดียว (สูงสุด ${HEX_MAX})`,
  };
  const passive = hero.passive && passiveText[hero.passive].actions.includes(action) ? ` · ★5 ${passiveText[hero.passive].name}: ${passiveText[hero.passive].help(data)}` : '';
  // Skill level (tomes): the level, and the barrier a levelled skill without numbers gives its user.
  const level = skillLevel(data, heroId, action); const shield = levelBarrier(data, heroId, action);
  const lv = level > 1 ? ` · Lv${level}${shield ? ` ผู้ใช้ได้โล่ ${shield}` : ''}` : '';
  const classNote = hero.role === 'Saint' && ['attack', 'saintstrike', 'vowstrike', 'lastlight'].includes(action) ? ` · แบ่งพื้นฐาน ${saintRatioOf(data, heroId, action)}% ของเลือดที่ศัตรูเสียจริงให้เพื่อนบาดเจ็บ ไม่นับดาเมจเกินเลือด ไม่รวมตัวเอง ไม่ชุบชีวิต` : hero.role === 'Hexer' && action !== 'attack' ? ' · สาปของแต่ละคนแยกชั้นกัน ไม่ระเบิด ไม่ติดตรา/กร่อน ต้องมีผู้สาปยืนอยู่จึงทำงาน' : hero.role === 'Martial' ? ` · ปราณสูงสุด ${CHI_MAX} (สะสมเมื่อคำสั่งที่ไม่จ่ายปราณทำเลือดศัตรูลด ครั้งละ 1 ไม่เพิ่ม SPD หรือเทิร์น)` : hero.role === 'Dancer' && ['cadence', 'duet', 'rounddance', 'deepbeat', 'echofoot', 'closingstep'].includes(action) ? ' · ไม่ลดสกิลคืนคูลดาวน์ของนักเต้นรำ ป้องกันการวนซ้ำ สกิลพร้อมอยู่แล้วไม่รับผล' : '';
  return text[action] + classNote + passive + talentNotes(action, heroId, data) + lv + cooldown;
}
// ---- Talent tree (2D-1b) ----
// Branch names per class (A, B), matching docs/EXPEDITION_DESIGN.md "Talent tree".
// Big skill trees (A6): three branch names per class, matching docs/design/SKILL_TREE_KNIGHT_TH.md.
// Release A trees: docs/design/SKILL_TREES_ALL_TH.md.
export const bigBranches: Record<string, readonly string[]> = { astrid: ['เบนชะตา', 'เลื่อนท่า', 'เข็มดาว', 'ประจำตัว'], wynne: ['ด้ายสาป', 'ดึงด้าย', 'ปมยาว', 'ประจำตัว'], kael: ['รวมปราณ', 'ปล่อยปราณ', 'เก็บแรง', 'ประจำตัว'], metta: ['หมัดเมตตา', 'คำสัตย์', 'แบ่งบาดแผล', 'ประจำตัว'], thiran: ['หมัดเมตตา', 'คำสัตย์', 'แบ่งบาดแผล', 'ประจำตัว'], lalin: ['จังหวะเดี่ยว', 'ประสาน', 'ก้าวส่งท้าย', 'ประจำตัว'], wila: ['จังหวะเดี่ยว', 'ประสาน', 'ก้าวส่งท้าย', 'ประจำตัว'], guardian: ['ปราการ', 'ลงทัณฑ์', 'ธงนำ', 'ประจำตัว'],
  tracer: ['ตราล่า', 'ปลิดชีพ', 'ระบำดาบ', 'ประจำตัว'], weaver: ['เวทโจมตี', 'เวทป้องกัน', 'ผนึกเวท', 'ประจำตัว'], healer: ['เยียวยา', 'คุ้มครอง', 'พรศรัทธา', 'ประจำตัว'],
  garran: ['ทวนรับ', 'ทวนรุก', 'ยึดแนว', 'ประจำตัว'], mira: ['แม่นธนู', 'ฝนธนู', 'พรานป่า', 'ประจำตัว'],
  toma: ['กรดกัดกร่อน', 'ยาเสริม', 'ควันและปฏิกิริยา', 'ประจำตัว'], sefa: ['ลอบสังหาร', 'เงา', 'ก่อกวน', 'ประจำตัว'], brann: ['ปราการศิลา', 'ค้อนรูน', 'ศิลาผู้พิทักษ์', 'ประจำตัว'], lio: ['เพลงรบ', 'เพลงปลอบ', 'ท่วงทำนอง', 'ประจำตัว'] };
export const talentBranches: Record<string, readonly [string, string]> = {
  guardian: ['ผู้ลงทัณฑ์', 'ปราการ'], tracer: ['ดาบเจาะ', 'นักเต้นดาบ'], weaver: ['เวทโจมตี', 'เวทป้องกัน'], healer: ['ผู้เยียวยา', 'ผู้คุ้มครอง'],
  garran: ['ทวนรุก', 'ทวนรับ'], mira: ['นักแม่นธนู', 'ฝนธนู'], toma: ['กรดกัดกร่อน', 'ยาเสริม'], sefa: ['นักลอบ', 'นักหลบ'],
  brann: ['ค้อนรูน', 'ปราการหิน'], lio: ['เพลงรบ', 'เพลงปลอบ'],
};
const ruleText: Record<TalentRule, { actions: readonly ActionId[]; help: (n: number) => string }> = {
  guardReduction: { actions: [], help: n => `ตั้งรับแทนลดความเสียหายเพิ่ม ${Math.round(n * 100)}%` },
  tauntReduction: { actions: [], help: n => `ยั่วยุลดความเสียหายที่รับเพิ่ม ${Math.round(n * 100)}%` },
  corrodeBonus: { actions: [], help: n => `กรดกัดกร่อนแรงขึ้น +${n}` },
  ambushBonus: { actions: [], help: n => `โบนัสจู่โจมก่อน +${n}` },
  executeHeal: { actions: ['execute'], help: n => `ฟันเจาะจุดใส่ศัตรูที่ติดตรา ฟื้นเลือดตัวเอง ${n}` },
  healBarrier: { actions: ['heal'], help: n => `รักษาแล้วให้โล่ ${n} ด้วย (ไม่ซ้อนกัน)` },
  hasteHeal: { actions: ['haste'], help: n => `ยาเร่งฟื้นเลือดให้คนที่ได้ ${n}` },
  dodgeHeal: { actions: ['evade'], help: n => `หลบได้แล้วฟื้นเลือดตัวเอง ${n}` },
};
const capText: Record<TalentCap, { actions: readonly ActionId[]; help: (n: number) => string }> = {
  communionRatio: { actions: ['communion'], help: n => `แบ่งแรงใจแปลงดาเมจเพิ่ม ${n} จุดเปอร์เซ็นต์` },
  saintRatio: { actions: ['attack', 'saintstrike', 'saintarc', 'vowstrike', 'lastlight'], help: n => `อัตราแปลงพื้นฐานเพิ่ม ${n} จุดเปอร์เซ็นต์ ไม่บวกซ้ำกับท่าที่กำหนดอัตราเฉพาะ` },
  vowThreshold: { actions: ['vowstrike'], help: n => `คำสัตย์ใช้เกณฑ์เลือดเพื่อนต่ำกว่า ${n}%` },
  saintFinish: { actions: ['saintstrike'], help: n => `หมัดที่ล้มศัตรูได้แปลงดาเมจเป็นเลือด ${n}%` },
  shareLight: { actions: ['sharewound'], help: () => `แบ่งบาดแผลเสียเลือด ${SHARE_COST_LIGHT}% แทน ${SHARE_COST}%` },
  shareDeep: { actions: ['sharewound'], help: () => `แบ่งบาดแผลให้ 2 เท่าแต่เสียเลือด ${SHARE_COST_DEEP}%` },
  lastlightTwo: { actions: ['lastlight'], help: () => 'แสงคุ้มให้เพื่อน 2 คนที่เลือดต่ำสุด แต่คูลดาวน์เพิ่ม 1 รอบ' },
  dancerCadenceQuick: { actions: ['cadence'], help: n => `คืนจังหวะพร้อมเร็วขึ้น ${n} รอบ` },
  dancerCadenceShort: { actions: ['cadence'], help: () => 'คืนจังหวะเลือกสกิลที่คูลดาวน์เหลือน้อยสุดที่ยังไม่พร้อม' },
  dancerRoundPair: { actions: ['rounddance'], help: () => `รำวงให้โล่เฉพาะเพื่อนสองคนที่เลือดน้อยสุด แต่หนาขึ้น +${ROUND_PAIR_BONUS}` },
  dancerDuetFocus: { actions: ['duet'], help: () => 'รำประสานตามซ้ำแรงขึ้น +15%' },
  dancerDuetQuick: { actions: ['duet'], help: n => `คู่จังหวะพร้อมเร็วขึ้น ${n} รอบ` },
  dancerDeep: { actions: ['deepbeat'], help: () => 'ย้ำจังหวะลดดาเมจเพิ่ม 10% แต่คูลดาวน์เพิ่ม 1 รอบ' },
  dancerEchoChoose: { actions: ['echofoot'], help: () => 'ก้าวสะท้อนได้จังหวะ 2 แทน 1' },
  dancerClosingQuick: { actions: ['closingstep'], help: n => `ก้าวปิดท้ายที่ใช้จังหวะเต็ม ${BEAT_MAX} คูลดาวน์ลด ${n} รอบ` },
  metta1: { actions: ['communion'], help: n => `แบ่งแรงใจแปลงเพิ่ม ${n} จุดเปอร์เซ็นต์` },
  metta2: { actions: ['saintstrike'], help: n => `หมัดเมตตาเพิ่ม ${n} เมื่อเพื่อนมีเลือดต่ำกว่าครึ่ง` },
  metta3: { actions: ['sharewound'], help: () => 'แบ่งบาดแผลเสียเลือดเท่าที่เพื่อนได้จริงเท่านั้น (ไม่เกินค่าเต็ม อย่างน้อย 1)' },
  metta4: { actions: ['lastlight'], help: () => `แสงคุ้มที่ช่วยไว้คืนเลือดถึง ${LAST_LIGHT_P4}% ของเลือดสูงสุด (แทน 1)` },
  thiran2: { actions: ['attack', 'saintstrike', 'vowstrike', 'lastlight'], help: () => 'แบ่งเลือดให้เพื่อนบาดเจ็บแนวหน้าก่อน' },
  thiran3: { actions: ['vowstrike'], help: n => `คำสัตย์เพิ่ม ${n} เมื่อแนวหน้าเจ็บสองคน` },
  thiran4: { actions: ['attack', 'saintstrike', 'vowstrike', 'lastlight'], help: () => 'แบ่งเลือดพื้นฐานให้สองคนแทนหนึ่ง ยอดรวมเดิม' },
  lalin1: { actions: ['cadence'], help: n => `คืนจังหวะครั้งแรกต่อศึกคูลดาวน์ลด ${n} รอบ` },
  lalin2: { actions: ['duet'], help: () => 'รำประสานตามซ้ำการโจมตีปกติของเพื่อนด้วย' },
  lalin3: { actions: ['deepbeat'], help: n => `ย้ำจังหวะลดดาเมจเพิ่ม ${n * DEEP_BEAT_LOW}% เมื่อคนที่โดนตีเลือดต่ำกว่าครึ่ง` },
  lalin4: { actions: ['closingstep'], help: n => `ก้าวปิดท้ายคูลดาวน์ลด ${n} รอบ` },
  wila1: { actions: ['rounddance'], help: n => `ระบำวงครั้งแรกต่อศึกคูลดาวน์ลด ${n} รอบ` },
  wila3: { actions: ['rounddance'], help: n => `รำวงที่ให้โล่ได้ตั้งแต่สามคน คูลดาวน์ลด ${n} รอบ` },
  wila4: { actions: ['duet'], help: () => 'รำประสานผูกเพื่อนเลือดน้อยสุดอีกคนด้วย' },
  martialGatherChi: { actions: ['gatherfist'], help: n => `หมัดรวมปราณที่เริ่มจากปราณ 0 สะสมเพิ่มอีก ${n}` },
  martialFlowZero: { actions: ['flowfist'], help: n => `หมัดสายน้ำเพิ่ม ${n} เมื่อเริ่มจากปราณ 0` },
  martialReleasePer: { actions: ['releasefist'], help: n => `ปล่อยปราณแรงขึ้น ${n} ต่อแต้ม` },
  martialReleaseQuick: { actions: ['releasefist'], help: n => `ปล่อยปราณที่จ่ายครบ 3 คูลดาวน์ลด ${n} รอบ` },
  martialCircleCrowd: { actions: ['circlefist'], help: n => `หมัดวงกลมเพิ่ม ${n} เมื่อแถวหน้ามีศัตรูอย่างน้อยสองตัว` },
  martialStoredFull: { actions: ['storedfist'], help: n => `หมัดเก็บแรงเพิ่ม ${n} เมื่อมีปราณเต็ม 3` },
  martialStoredBuild: { actions: ['storedfist'], help: n => `หมัดเก็บแรงที่ทำเลือดลดสะสมปราณ 1 แต่พลังลด ${n}` },
  martialPerfectHeavy: { actions: ['perfectfist'], help: n => `หมัดสมบูรณ์เพิ่ม ${n} แต่คูลดาวน์เพิ่ม 1 รอบ` },
  seerDeflectQuick: { actions: ['deflectfate'], help: n => `เบนชะตาคูลดาวน์ลด ${n} รอบ` },
  seerDeflectHold: { actions: ['deflectfate'], help: () => 'เบนชะตาคงอยู่ถึงจบรอบถัดไปถ้าท่ายังไม่ออก' },
  seerCrossingHit: { actions: ['crossing'], help: n => `ทางแยกชะตาเพิ่ม ${n} เมื่อเบนได้จริง` },
  seerTurnQuick: { actions: ['turncycle'], help: n => `เลื่อนท่าใหญ่คูลดาวน์ลด ${n} รอบ` },
  seerTurnRefund: { actions: ['turncycle'], help: n => `เลื่อนท่าใหญ่ได้จริง คูลดาวน์ลดอีก ${n} รอบ` },
  seerMeteorBig: { actions: ['doubledial'], help: n => `ดาวตกเพิ่ม ${n} ใส่ศัตรูที่ท่าถัดไปเป็นท่าใหญ่` },
  seerNeedleLone: { actions: ['starneedle'], help: n => `เข็มดาราเพิ่ม ${n} เมื่อเหลือศัตรูตัวเดียว` },
  seerNeedleBlocked: { actions: ['starneedle'], help: n => `เข็มดาราเพิ่ม ${n} เมื่อเบนท่าของเป้าไม่ได้` },
  seerOrbitLocked: { actions: ['readorbit'], help: n => `อ่านวงโคจรเพิ่ม ${n} เมื่อท่าถัดไปของเป้าล็อก` },
  astrid1: { actions: ['deflectfate'], help: n => `เบนชะตาครั้งแรกต่อศึกคูลดาวน์ลด ${n} รอบ` },
  astrid3: { actions: ['readorbit'], help: n => `อ่านวงโคจรเพิ่ม ${n} เมื่อท่าถัดไปเป็นท่าหมู่` },
  astrid4: { actions: ['deflectfate'], help: () => 'เบนชะตาไปลงศัตรูต่างแถว คูลดาวน์ลด 1 รอบ' },
  hexThreadPer: { actions: ['threadhex'], help: n => `สาปเสียเลือดเพิ่ม ${n} ต่อชั้น` },
  hexThreadFresh: { actions: ['threadhex'], help: n => `ด้ายสาปใส่เป้าที่ยังไม่มีสาปของเธอได้ ${n} ชั้น` },
  hexWovenQuick: { actions: ['wovenhex'], help: n => `สาปถักทอคูลดาวน์ลด ${n} เมื่อแถวหน้ายืนอย่างน้อยสองตัว` },
  hexPullHeavy: { actions: ['lifetoll'], help: n => `ดึงด้ายเสียเลือดเพิ่ม ${n} ต่อชั้น` },
  hexPullKeep: { actions: ['lifetoll'], help: () => `ดึงด้ายจากสาปเต็ม ${HEX_MAX} ชั้นไม่คลายชั้น` },
  hexRingFull: { actions: ['tollring'], help: n => `วงด้ายดึงเสียเลือดเพิ่ม ${n} ต่อชั้นกับเป้าที่สาปเต็ม` },
  hexLongLife: { actions: ['longthread'], help: n => `ด้ายยาวอยู่นานขึ้น ${n} รอบ` },
  hexLongDouble: { actions: ['longthread'], help: n => `ด้ายยาวผูก ${n} ชั้น แต่ไม่ยืดอายุ` },
  hexKnotLife: { actions: ['knothex'], help: n => `ปมสาปต่ออายุสาปที่มีอยู่อีก ${n} รอบ (ไม่เกินสามจบรอบข้างหน้า)` },
  wynne1: { actions: ['threadhex'], help: n => `ด้ายสาปครั้งแรกต่อเป้าอยู่นานขึ้น ${n} รอบ` },
  wynne2: { actions: ['longthread'], help: n => `ด้ายยาวคูลดาวน์ลด ${n} รอบ` },
  wynne3: { actions: ['threadhex', 'knothex'], help: n => `สาปที่เต็ม ${HEX_MAX} ชั้นเสียเลือดเพิ่ม ${n} ต่อชั้น` },
  wynne4: { actions: ['threadhex', 'knothex', 'longthread', 'wovenhex'], help: () => 'ต่อสาปที่เต็มแล้ว อยู่ได้อีกอย่างน้อยสองจบรอบข้างหน้า' },
  // OD-29 personal branches of the ten original characters.
  aegis1: { actions: ['guard', 'rouse'], help: n => `รับแทนเพื่อนที่เลือดต่ำกว่าครึ่ง ลดความเสียหายเพิ่ม ${n}%` },
  aegis2: { actions: ['guard', 'rouse'], help: n => `ทุกครั้งที่รับการโจมตีแทนเพื่อน ฟื้นเลือดตัวเอง ${n}` },
  aegis3: { actions: ['rally'], help: n => `ตั้งรับหมู่: เพื่อนที่เลือดต่ำสุดตอนใช้ ลดความเสียหายเพิ่ม ${n}%` },
  aegis4: { actions: ['rouse'], help: n => `ยืนเคียงข้างรับแทนเพื่อนเลือดต่ำสุดสองคน แต่ส่วนลดของยืนเคียงข้างเหลือ ${ROUSE_CUT - n}%` },
  lyra1: { actions: ['execute'], help: n => `ฟันเจาะจุดใส่ศัตรูที่ท่าถัดไปเล็งเพื่อน (ไม่ใช่ไลรา) +${n}` },
  lyra2: { actions: ['lunge'], help: n => `พุ่งตัดใส่เป้าที่ติดตรา +${n}` },
  lyra3: { actions: ['sweep'], help: () => 'ฟันกวาดติดตราสองเป้าที่เลือดน้อยสุดแทนหนึ่ง' },
  lyra4: { actions: ['finisher'], help: n => `ปลิดชีพใส่เป้าที่ติดตรา ใช้ตราเพื่อยกเกณฑ์เลือดขึ้น ${n}% แต่คูลดาวน์เพิ่ม 1 รอบ` },
  eira1: { actions: ['bolt'], help: n => `ศรเวทใส่เป้าที่ท่าถัดไปเป็นพลังงาน +${n}` },
  eira2: { actions: ['sigil'], help: n => `ตรึงเวทหยุดท่าได้ ได้ประจุเวท ${n} (ต้องติดตั้งปลดพลังเวท)` },
  eira3: { actions: ['bolt'], help: n => `ศรเวทที่โดนเป้าซึ่งถูกตรึงเวทอยู่ ได้ประจุเวทเพิ่ม ${n}` },
  eira4: { actions: ['dispel'], help: n => `ปลดพลังเวทใช้ประจุครั้งละไม่เกิน ${n} เก็บที่เหลือไว้ คูลดาวน์ลด 1 รอบ แต่ประจุละ ${DISPEL_PER_CHARGE - EIRA_STEADY_CUT}` },
  seren1: { actions: ['heal'], help: n => `รักษาเพื่อนที่เลือดต่ำกว่าครึ่ง +${n}` },
  seren2: { actions: ['prayer'], help: n => `สวดภาวนาฟื้นเพิ่มคนละ ${n} เมื่อมีเพื่อนล้มอยู่` },
  seren3: { actions: ['prayer'], help: n => `สวดภาวนา: เพื่อนที่เลือดต่ำสุดฟื้นเพิ่ม ${n}` },
  seren4: { actions: ['revive'], help: n => `ฟื้นคืนได้ 2 ครั้งต่อศึก ครั้งที่สองได้เลือดครึ่งหนึ่ง แต่คูลดาวน์เพิ่ม ${n} รอบ` },
  garran1: { actions: ['brace'], help: n => `ตั้งทวนแทงสวน +${n}` },
  garran2: { actions: ['brace'], help: n => `ตั้งทวนแทงสวนได้ คูลดาวน์ตั้งทวนลด ${n} รอบ` },
  garran3: { actions: ['spearwall'], help: n => `กำแพงทวน: เพื่อนแนวหน้าที่เลือดต่ำสุดรับกายภาพลดลงอีก ${n}%` },
  garran4: { actions: ['warcry'], help: () => 'พุ่งหอกระหว่างตั้งทวนหรือกำแพงทวนของตัวเอง ไม่เปิดช่องรับความเสียหายเพิ่ม แต่ท่าตั้งรับนั้นจบทันที' },
  mira1: { actions: ['hinder'], help: n => `ยิงสกัดใส่เป้าที่ยังไม่ถูกสกัด +${n}` },
  mira2: { actions: ['track'], help: n => `ศรตามรอยใส่เป้าที่ถูกสกัด +${n}` },
  mira3: { actions: ['track'], help: () => 'ศรตามรอยที่ยิงซ้ำตอนจบรอบ เลือกศัตรูที่ถูกสกัดก่อน' },
  mira4: { actions: ['hinder'], help: () => 'ยิงสกัดใส่เป้าที่เลือดต่ำกว่าครึ่ง แรงขึ้นสองเท่า แต่ไม่ทำให้ช้า' },
  toma1: { actions: ['acid'], help: n => `กรดกัดกร่อนแรงขึ้น +${n}` },
  toma2: { actions: ['smoke'], help: n => `ขวดควันใส่เป้าที่ถูกกัดกร่อน ลดท่าถัดไปเพิ่ม ${n}%` },
  toma3: { actions: ['catalyst'], help: () => 'ตัวเร่งปฏิกิริยากระเด็นไปศัตรูทุกตัวที่ถูกกัดกร่อน แทนตัวข้างเคียง' },
  toma4: { actions: ['acid'], help: () => 'ขวดกรดโดนศัตรูทั้งแถวของเป้า แต่โบนัสกัดกร่อนเหลือครึ่งหนึ่ง' },
  sefa1: { actions: ['ambush'], help: n => `จู่โจมใส่ศัตรูที่ท่าถัดไปเล็งแถวหลัง +${n}` },
  sefa2: { actions: ['backstab'], help: n => `พายุคมใส่เป้าที่ยังไม่ได้ลงมือในรอบนี้ +${n} ต่อครั้ง` },
  sefa3: { actions: ['disarm'], help: n => `ระเบิดพิษที่กระเด็นโดนศัตรูข้างเคียง ติดพิษ ${n} ชั้น` },
  sefa4: { actions: ['evade', 'backstab'], help: n => `ก้าวเงาหลบได้ คูลดาวน์พายุคมลด ${n} รอบ` },
  brann1: { actions: ['slam'], help: n => `ทุบค้อนรูนใส่เป้าที่ท่าถัดไปเป็นท่าใหญ่ +${n}` },
  brann2: { actions: ['taunt'], help: n => `ยั่วยุขณะเลือดต่ำกว่าครึ่ง ลดความเสียหายเพิ่ม ${n}%` },
  brann3: { actions: ['quake'], help: n => `ทุบปฐพีฟื้นเลือดตัวเอง ${n} ต่อศัตรูที่โดนซึ่งท่าถัดไปเล็งแบรนน์` },
  brann4: { actions: ['tremor'], help: () => 'ปฐพีสั่นดึงท่าถัดไปของศัตรูแถวหลังมาที่แบรนน์ แทนตัวที่โดน' },
  lio1: { actions: ['valor', 'mend', 'dread'], help: () => 'เปลี่ยนเพลงแล้ว เพลงใหม่นับว่าเล่นมาแล้ว 1 รอบ' },
  lio2: { actions: ['valor'], help: n => `เพลงกล้าที่เล่นต่อเนื่องอย่างน้อย 2 รอบ แรงขึ้นอีก +${n}` },
  lio3: { actions: ['solo'], help: () => 'เพลงเดี่ยวให้เพื่อนที่โจมตีแรงสุดอีกคนด้วย แต่ผลเพิ่มของทั้งสองคนเหลือครึ่งหนึ่ง' },
  lio4: { actions: ['finale'], help: n => `บทสุดท้ายไม่หยุดเพลง เพลงเดิมเล่นต่อโดยเริ่มนับใหม่ แต่บทสุดท้ายอ่อนลง ${n}%` },
  kael1: { actions: ['gatherfist'], help: n => `หมัดรวมปราณเพิ่ม ${n} เมื่อเริ่มจากปราณ 0` },
  kael2: { actions: ['flowfist'], help: n => `หมัดสายน้ำที่เริ่มจากปราณ 0 คูลดาวน์ลด ${n} รอบ` },
  kael3: { actions: ['releasefist'], help: n => `ปล่อยปราณที่จ่ายครบสามแต้มเพิ่ม ${n}` },
  kael4: { actions: ['perfectfist'], help: n => `หมัดสมบูรณ์เพิ่ม ${n} แต่คำสั่งถัดไปของเคลไม่สะสมปราณ` },
  retribution: { actions: ['bash'], help: n => `กระแทกโล่ที่หยุดท่ากายภาพได้ทำดาเมจเพิ่ม ${n}` },
  guardcounter: { actions: ['guard'], help: n => `ทุกครั้งที่รับการโจมตีแทน โต้กลับผู้โจมตี ${n} + 20% ของพลังโจมตี` },
  deepmark: { actions: ['attack', 'execute', 'finisher'], help: n => `ทุกการโจมตีของไลราใส่ศัตรูที่ติดตรา +${n}` },
  relentless: { actions: ['execute'], help: () => 'ล้มศัตรูได้แล้วฟันเจาะจุดพร้อมใช้ทันที' },
  splitbolt: { actions: ['bolt'], help: () => 'ศรเวทโดนศัตรูตัวอื่นด้วยครึ่งหนึ่ง' },
  wardreflect: { actions: ['ward'], help: n => `โล่เวทที่รับการโจมตีได้สะท้อนใส่ผู้โจมตี ${n} (ครั้งเดียว)` },
  twinheal: { actions: ['heal'], help: () => 'รักษาแล้วเพื่อนที่เลือดเหลือน้อยที่สุดอีกคนได้ครึ่งหนึ่ง' },
  solace: { actions: ['sanctuary'], help: n => `ตอนให้พรคุ้มภัย คนนั้นรับความเสียหายลดลง ${n}% จนถึงเทิร์นถัดไปของเซเรน` },
  pierceline: { actions: ['pierce'], help: () => 'แทงทะลวงโดนศัตรูหลังเป้าเต็มแรงแทนครึ่งหนึ่ง' },
  frontwall: { actions: ['brace', 'spearwall'], help: n => `ระหว่างตั้งทวน แนวหน้ารับความเสียหายกายภาพลดลง ${n}%` },
  hunter: { actions: ['attack', 'hinder', 'volley', 'weakshot'], help: n => `ทุกการโจมตีของมิร่าใส่ศัตรูที่ถูกสกัด +${n}` },
  volleyhinder: { actions: ['volley'], help: () => 'ห่าธนูสกัดศัตรูที่เร็วที่สุดให้ลงมือท้ายสุดในรอบถัดไป' },
  acidspread: { actions: ['acid'], help: () => 'ขวดกรดทำให้ศัตรูตัวอื่นถูกกัดกร่อนด้วย (ไม่มีดาเมจ)' },
  quickbrew: { actions: ['haste'], help: () => 'ยาเร่งพร้อมใช้อีกครั้งเร็วขึ้น 1 รอบ' },
  shadowlayer: { actions: ['ambush'], help: () => 'ใช้จู่โจมก่อนแล้วได้ก้าวเงาทันที' },
  doubleshadow: { actions: ['evade'], help: () => 'ก้าวเงาหลบได้ 2 ครั้ง' },
  hammercounter: { actions: ['taunt'], help: n => `ระหว่างยั่วยุ ทุกครั้งที่โดนตีจะทุบสวน ${n}` },
  stoneregen: { actions: ['taunt'], help: n => `เริ่มเทิร์นตอนเลือดต่ำกว่าครึ่ง ฟื้นเลือด ${n}` },
  chorus: { actions: ['valor'], help: n => `ระหว่างเพลงกล้า การโจมตีของศัตรูทุกครั้งเบาลง ${n}` },
  overture: { actions: ['mend'], help: () => 'เริ่มศึกพร้อมเพลงฟื้นที่บรรเลงอยู่แล้ว' },
  twoguard: { actions: ['guard'], help: n => `ตั้งรับแทนกันได้ 2 ครั้งจากศัตรูตัวใดก็ได้จนถึงเทิร์นถัดไป แต่ลดความเสียหายน้อยลง ${n}%` },
  reflectbash: { actions: ['bash'], help: n => `กระแทกโล่หยุดท่าพลังงานได้ด้วย แต่ดาเมจลดลง ${n}%` },
  brightbanner: { actions: ['rally'], help: n => `ตั้งรับหมู่แล้วทุกคนได้โล่ ${n} (ไม่ซ้อนกัน)` },
  rallybanner: { actions: ['rally'], help: () => 'ตั้งรับหมู่ลดการโจมตี 2 ครั้งต่อคน' },
  fatebanner: { actions: [], help: n => `เริ่มศึก ทุกคนได้โล่ ${n}% ของเลือดสูงสุดเอกิส` },
  sharedmark: { actions: ['mark'], help: n => `การโจมตีของเพื่อนใส่ศัตรูที่ติดตรา +${n}` },
  parrymark: { actions: ['parry'], help: () => 'ปัดดาบสำเร็จแล้วผู้โจมตีติดตรา' },
  parryall: { actions: ['parry'], help: n => `ปัดรอบตัว: ทุกท่าที่โดนไลราจนถึงเทิร์นถัดไปเบาลง ${n}% แต่ไม่ฟันสวน` },
  deadline: { actions: ['finisher'], help: n => `ปลิดชีพแรงสองเท่าเมื่อเลือดศัตรูต่ำกว่า ${n}%` },
  endlessdance: { actions: ['parry'], help: () => 'ปัดดาบสำเร็จแต่ละครั้ง ฟันเจาะจุดพร้อมเร็วขึ้น 1 รอบ' },
  piercebolt: { actions: ['bolt'], help: n => `ศรเวทแรงขึ้น +${n} และตีแถวหลังได้แม้ยืนแนวหน้า` },
  twinward: { actions: ['ward'], help: () => 'เพื่อนที่เลือดเหลือน้อยที่สุดอีกคนได้โล่ครึ่งหนึ่ง' },
  sigilreflect: { actions: ['sigil'], help: n => `ท่าที่ถูกตรึงเวทยกเลิก สะท้อน ${n}% ของท่านั้นใส่ผู้ใช้` },
  sigilward: { actions: ['sigil'], help: n => `ตรึงเวทยกเลิกท่าได้ คนที่ท่านั้นเล็งได้โล่ ${n}` },
  arcanecharge: { actions: ['bolt', 'storm'], help: () => 'ใช้ศรเวทแต่ละครั้ง พายุเวทพร้อมเร็วขึ้น 1 รอบ' },
  fateseal: { actions: ['sigil'], help: n => `ตรึงเวทยกเลิกท่าได้ ไอราได้โล่ ${n}` },
  sanctuaryward: { actions: ['sanctuary'], help: n => `พรคุ้มภัยให้โล่ ${n} ด้วย (ไม่ซ้อนกัน)` },
  longprayer: { actions: ['prayer'], help: () => 'พรฟื้นฟูฟื้นเลือดอีกครึ่งหนึ่งตอนเริ่มรอบถัดไป' },
  quickprayer: { actions: ['prayer'], help: () => 'พรฟื้นฟูพร้อมใช้อีกครั้งเร็วขึ้น 1 รอบ' },
  lastprayer: { actions: [], help: n => `ครั้งแรกในศึกที่เพื่อนล้ม ทุกคนที่ยังยืนอยู่ฟื้นเลือด ${n}` },
  dawn: { actions: ['prayer'], help: () => 'เริ่มศึกด้วยพรที่ค้างอยู่ ทุกคนฟื้นเลือดเท่าพรฟื้นฟูตอนเริ่มรอบ 2' },
  deeppierce: { actions: ['pierce'], help: n => `แทงทะลวงใส่ศัตรูแถวหลังแรงขึ้น ${n}%` },
  spearfury: { actions: ['brace', 'spearwall', 'pierce'], help: () => 'โต้กลับแต่ละครั้ง แทงทะลวงพร้อมเร็วขึ้น 1 รอบ' },
  holdfirm: { actions: ['hold'], help: n => `ปักทวนตรึงทำให้ท่าถัดไปของเป้าเบาลงเพิ่ม ${n}%` },
  holdcounter: { actions: ['hold'], help: n => `ปักทวนตรึงแรงขึ้น ${n}` },
  unyielding: { actions: ['warcry'], help: () => 'ครั้งแรกในศึกที่จะล้มระหว่างพุ่งหอก เหลือเลือด 1' },
  heavyhinder: { actions: ['hinder'], help: () => `ยิงสกัดเลื่อนเป้าไปท้ายคิว 2 รอบถัดไป` },
  chase: { actions: ['hinder'], help: () => 'ล้มศัตรูได้แล้วยิงสกัดพร้อมใช้ทันที' },
  quickstep: { actions: ['disengage'], help: () => 'ยิงถอยหลังแล้วเป้าหมายถูกสกัดด้วย (ลงมือท้ายสุดรอบถัดไป)' },
  covershot: { actions: ['disengage'], help: n => `ยิงถอยหลังแรงขึ้น +${n} ถ้าท่าถัดไปของเป้าเล็งเพื่อนคนอื่น` },
  stalker: { actions: [], help: () => 'เริ่มศึก ศัตรูที่เร็วที่สุดถูกสกัดให้ลงมือท้ายสุดในรอบแรก' },
  smokepoison: { actions: ['smoke'], help: () => 'ขวดควันทำให้เป้าหมายถูกกัดกร่อนด้วย' },
  smokewide: { actions: ['smoke'], help: n => `ขวดควันโดนศัตรูทั้งแถวของเป้าหมาย แต่เบาลงแค่ ${n}%` },
  mobilelab: { actions: ['haste'], help: () => 'เริ่มศึก เพื่อนที่ช้าที่สุดได้ยาเร่งฟรี (ลงมือก่อนในรอบแรก)' },
  chainreaction: { actions: ['acid', 'catalyst'], help: () => 'ศัตรูที่ถูกกัดกร่อนล้ม กร่อนย้ายไปศัตรูตัวอื่นแถวเดียวกัน (ไม่มีก็แถวอื่น)' },
  twinknives: { actions: ['knives'], help: () => 'มีดบินโดนแถวหน้าด้วยครึ่งหนึ่ง' },
  quickknives: { actions: ['knives'], help: () => 'มีดบินพร้อมใช้อีกครั้งเร็วขึ้น 1 รอบ' },
  silentend: { actions: ['backstab', 'ambush'], help: () => 'พายุคมที่ล้มศัตรูได้ จู่โจมก่อนพร้อมใช้ทันที' },
  opportunist: { actions: ['attack', 'ambush', 'backstab', 'knives', 'disarm'], help: n => `ทุกการโจมตีของเซฟาใส่ศัตรูที่ยังไม่ได้ลงมือในรอบนี้ +${n}` },
  runequake: { actions: ['slam'], help: () => 'ทุบค้อนรูนโดนศัตรูอีกตัวในคอลัมน์เดียวกัน (หน้า–หลัง) ครึ่งหนึ่ง' },
  twinstone: { actions: ['guardstone'], help: n => `ศิลาดึงคุ้มเพื่อน 2 คน (คนที่เลือก + คนที่เลือดเหลือน้อยที่สุด) ลดคนละ ${n}%` },
  thickstone: { actions: ['guardstone'], help: n => `ศิลาดึงลดความเสียหาย ${n}%` },
  skyhammer: { actions: ['quake'], help: n => `ทุบปฐพีฟื้นเลือดผู้ใช้ ${n} ต่อเป้าที่โดน` },
  songnote: { actions: ['note'], help: n => `โน้ตคมแรงขึ้น ${n}% ระหว่างเพลงของผู้ใช้เล่น` },
  twinnote: { actions: ['note'], help: n => `โน้ตคมโดนศัตรูอีกตัวในแถวเดียวกัน ${n}%` },
  encore: { actions: ['finale'], help: () => 'หลังบทสุดท้าย เพลงเดิมเล่นต่อทันที (1 ครั้งต่อศึก)' },
  liferhythm: { actions: ['valor', 'mend', 'dread'], help: n => `เริ่มเพลงใหม่แต่ละครั้ง ทุกคนที่ยังยืนอยู่ได้โล่ ${n} (ไม่ซ้อนกัน)` },
};
const talentStatName = { hp: 'เลือดสูงสุด', attack: 'พลังโจมตี', skill: 'พลังเวท', armour: 'เกราะ' } as const;
// What one node does (per rank for multi-rank nodes); `data` names the skills.
export function talentHelp(node: TalentNodeDef, data: EncounterDefinition): string {
  const e = node.effect; const per = node.max > 1 ? ' ต่อขั้น' : '';
  if ('stat' in e) return `${talentStatName[e.stat]} +${e.percent}%${per}`;
  if ('power' in e) return `${data.skills[e.power].name} +${e.amount}${per}`;
  if ('rule' in e) return ruleText[e.rule].help(e.amount) + per;
  if ('unlock' in e) return `ปลดสกิล ${data.skills[e.unlock].name}: ${skillDescription(e.unlock, data.heroes[0]!.id, data)}`;
  if ('passive' in e) return `พาสซีฟ ${passiveText[e.passive].name}: ${passiveText[e.passive].help(data)}`;
  return capText[e.cap].help(e.amount ?? 0);
}
// Talent effects that change this skill, appended to its description in battle.
function talentNotes(action: ActionId, heroId: string, data: EncounterDefinition): string {
  const t = data.heroes.find(h => h.id === heroId)?.talents; if (!t) return '';
  const notes = [
    ...Object.keys(t.rules ?? {}).filter(r => ruleText[r as TalentRule].actions.includes(action)).map(r => ruleText[r as TalentRule].help(talentRule(data, heroId, r as TalentRule))),
    ...Object.keys(t.caps ?? {}).filter(c => hasCap(data, heroId, c as TalentCap) && capText[c as TalentCap].actions.includes(action)).map(c => capText[c as TalentCap].help(capAmount(data, heroId, c as TalentCap))),
  ];
  return notes.length ? ` · ความถนัด: ${notes.join(' · ')}` : '';
}
// ★5 passives (always on): name, short effect, and the skills they change.
export const passiveText: Record<PassiveId, { name: string; actions: readonly ActionId[]; help: (data: EncounterDefinition) => string }> = {
  stand: { name: 'ยืนหยัด', actions: ['guard', 'rally'], help: () => 'ครั้งแรกในศึกที่การโจมตีซึ่งเอกิสป้องกัน (ตั้งรับแทนหรือตั้งรับหมู่) จะทำให้ล้ม จะเหลือเลือด 1 แทน' },
  keeneye: { name: 'ตาเหยี่ยว', actions: ['mark'], help: d => `ตราที่ไลราติดอยู่ได้ ${d.rules.markDuration + 1} รอบ` },
  echo: { name: 'โล่ตอบสนอง', actions: ['ward'], help: d => `โล่เวทหนาขึ้น ${d.rules.echoBonus * 100}% เมื่อใส่ให้คนที่ศัตรูประกาศว่าจะโจมตี` },
  afterglow: { name: 'แสงอุ่น', actions: ['heal', 'prayer', 'finale'], help: d => `การรักษาที่เกินเลือดเต็มกลายเป็นโล่ สูงสุด ${d.rules.afterglowCap} · ฟื้นเลือดเลือกเพื่อนที่เลือดเต็มได้เมื่อโล่ยังเพิ่มได้` },
  heavycounter: { name: 'สวนหนัก', actions: ['brace'], help: d => `ตั้งทวนแทงสวนแรงขึ้น ${d.rules.heavyCounter * 100}%` },
  tailwind: { name: 'ลมใต้ปีก', actions: ['volley'], help: d => `ห่าธนูพร้อมใช้อีกครั้งใน ${d.skills.volley.cooldown - 1} รอบ` },
  potent: { name: 'สูตรเข้มข้น', actions: ['acid', 'bomb'], help: d => `กรดกัดกร่อนอยู่ได้ ${d.rules.corrodeDuration + 1} รอบ` },
  shadowcounter: { name: 'เงาสวน', actions: ['evade'], help: d => `หลบได้แล้วแทงสวนผู้โจมตี ${d.rules.shadowCounter}` },
  stoneskin: { name: 'ผิวหิน', actions: ['taunt'], help: d => `ยั่วยุลดความเสียหายที่รับ ${d.rules.stoneskinReduction * 100}%` },
  resound: { name: 'เพลงก้อง', actions: ['valor', 'mend'], help: d => `ผลของเพลงแรงขึ้น ${d.rules.resound * 100}%` },
};
export function reasonThai(reason: string): string {
  if (!reason) return '';
  if (reason.startsWith('Cooldown: ')) return `คูลดาวน์ · พร้อมใน ${reason.slice(10)} รอบ`;
  return ({
    'The encounter has ended.': 'การต่อสู้จบแล้ว',
    'This hero is down.': 'ฮีโร่คนนี้ล้มแล้ว',
    'Revive is used once per battle.': 'ใช้ฟื้นคืนไปแล้วในศึกนี้ (ศึกละ 1 ครั้ง)',
    'This ally is standing.': 'เพื่อนคนนี้ยังยืนอยู่',
    'Only an ally who fell in this battle.': 'ชุบได้เฉพาะเพื่อนที่ล้มในศึกนี้',
    'Bless another ally.': 'เลือกเพื่อนคนอื่น',
    'It is not this hero’s turn.': 'ยังไม่ถึงเทิร์นฮีโร่คนนี้',
    'This hero does not have this action.': 'อาชีพนี้ไม่มีสกิลนี้',
    'This enemy is down.': 'ศัตรูตัวนี้ถูกกำจัดแล้ว',
    'Guard must protect the announced target.': 'ศัตรูไม่ได้เล็งคนนี้',
    'This ally is at full health.': 'เลือดเต็มแล้ว',
    'The living party is at full health.': 'ทีมที่ยังยืนอยู่มีเลือดเต็มแล้ว',
    'This ally already has this barrier.': 'มีโล่เวทเต็มแล้ว',
    'No eligible skill is cooling down.': 'เพื่อนไม่มีสกิลที่กำลังรอคูลดาวน์และรับจังหวะได้',
    'Choose an eligible cooling skill.': 'เลือกสกิลที่ยังรอคูลดาวน์',
    'Choose an ally with an eligible cooling skill.': 'เลือกเพื่อนที่มีสกิลกำลังรอคูลดาวน์',
    'Invalid cooldown recipient.': 'เลือกเพื่อนรับการคืนคูลดาวน์ใหม่',
    'No cooldown to reduce.': 'เพื่อนไม่มีสกิลที่กำลังรอคูลดาวน์',
    'Choose another ally.': 'เลือกเพื่อนคนอื่นที่ยังยืนอยู่',
    'Invalid cooldown action.': 'เลือกสกิลที่ยังรอคูลดาวน์ใหม่',
    'Invalid target.': 'เลือกเป้าหมายใหม่',
    'The party already has this barrier.': 'ทุกคนมีโล่เท่านี้หรือมากกว่าแล้ว',
    'Already steadying the party.': 'ย้ำจังหวะยังคุ้มทีมอยู่', 'Already evading.': 'มีก้าวเงาคุ้มกันอยู่แล้ว',
    'Already braced.': 'ตั้งทวนอยู่แล้ว',
    'Not enough chi.': 'ปราณไม่พอ',
    'Not enough HP to pay for it.': 'เลือดไม่พอจ่าย',
    'No curse on this enemy.': 'ศัตรูตัวนี้ยังไม่ติดสาป',
    'This move cannot be bent.': 'ท่าถัดไปเป็นท่าที่ล็อก (หมู่/ชาร์จ/เปลี่ยนช่วง/ไม้ตาย) เบนไม่ได้',
    'Not a big move.': 'ท่าถัดไปไม่ใช่ท่าใหญ่ (ยังตีได้ แต่ไม่เลื่อน)',
    'This move was already delayed.': 'ท่านี้ถูกเลื่อนไปแล้ว เลื่อนซ้ำไม่ได้จนกว่าจะออก',
    'This move is already interrupted.': 'ท่านี้ถูกขัดจังหวะรอบนั้นแล้ว เลื่อนไม่ได้',
    'This move is already bent.': 'ท่านี้ถูกเบนชะตาไว้แล้ว เลื่อนไม่ได้',
    'Too few moves in its cycle.': 'วงท่าของศัตรูตัวนี้สั้นเกินไป',
    'This enemy has already acted this round.': 'ศัตรูตัวนี้ลงมือรอบนี้ไปแล้ว',
    'No other enemy to bend it onto.': 'ไม่มีศัตรูตัวอื่นให้รับท่า',
    'Choose another standing enemy.': 'เลือกศัตรูอีกตัวที่ยังยืนอยู่',
    'Choose the enemy to bend it onto.': 'เลือกศัตรูที่จะรับท่าก่อนยืนยัน',
    'No curse on any enemy.': 'ยังไม่มีศัตรูติดสาป',
    'Already playing this song.': 'กำลังบรรเลงเพลงนี้อยู่แล้ว',
    'Already hasted.': 'ได้ยาเร่งอยู่แล้ว (ยังไม่ได้ใช้)',
    'No song is playing.': 'ต้องบรรเลงเพลงอยู่ก่อน',
    'This enemy is aiming at the scout.': 'ศัตรูตัวนี้เล็งเซฟาอยู่',
    'A front-row enemy shields this target.': 'ศัตรูแถวหน้าบังอยู่ ต้องล้มแถวหน้าก่อน หรือใช้สกิลตีทะลุ',
    'The preview is stale. Select an action again.': 'จังหวะเปลี่ยนแล้ว กรุณาเลือกใหม่',
  } as Record<string, string>)[reason] ?? 'คำสั่งนี้ยังใช้ไม่ได้ กรุณาเลือกใหม่';
}
// PET-4: the pet's round-end assist, in words (events from the resolver; the forecast reads the same `petPlan`).
function petEventThai(event: BattleEvent, target: string, data: EncounterDefinition): string {
  switch (event.type) {
    case 'counter': return `สัตว์เลี้ยงงับ${target} ${event.amount ?? 0}`;
    case 'weaken': return `สัตว์เลี้ยงเปิดจุดอ่อน${target} ${event.duration ?? 1} รอบ · ทุกการตีแรงขึ้น ${event.amount ?? 0}`;
    case 'heal': return `สัตว์เลี้ยงฮีล${target} ${event.amount ?? 0}`;
    case 'barrier': return `สัตว์เลี้ยงให้โล่${target} ${event.amount ?? 0}`;
    case 'cooldown': return `สัตว์เลี้ยงเร่ง${target} · ${event.action ? data.skills[event.action].name : 'สกิล'} พร้อมเร็วขึ้น ${event.amount ?? 0} รอบ`;
    default: return 'สัตว์เลี้ยงช่วย';
  }
}
const PET_ASSIST_THAI: Record<NonNullable<EncounterDefinition['pet']>['assist'], string> = {
  strike: 'งับศัตรู HP น้อยสุด', heal: 'ฮีลฮีโร่ HP% น้อยสุด', expose: 'เปิดจุดอ่อนศัตรู HP มากสุด 1 รอบ',
  shield: 'โล่ให้ฮีโร่ HP% น้อยสุด', hasten: 'ลดคูลดาวน์ฮีโร่ที่สกิลรอนานสุด', groupHeal: 'ฮีลทุกคนที่ยังยืน',
};
// The forecast line: which round's end brings the next assist and, from the current state, whom it would touch.
export function petForecastThai(state: BattleState, data: EncounterDefinition): string {
  const plan = petPlan(state, data); const pet = data.pet; if (!plan || !pet) return '';
  const who = plan.targets.length ? plan.targets.map((id, i) => {
    const action = plan.actions[i], barrier = plan.barriers[i];
    return `${actorName(id, data)}${action ? ` (${data.skills[action].name})` : ''}${plan.amounts[i] ? ` ${plan.amounts[i]}` : ''}${barrier ? ` + โล่ ${barrier}` : ''}`;
  }).join(', ') : 'ยังไม่มีเป้า (ข้าม)';
  const when = plan.round === state.round ? 'จบรอบนี้' : `จบรอบ ${plan.round}`;
  return `สัตว์เลี้ยง ${when} · ${pet.assist === 'expose' && plan.duration === 2 ? 'เปิดจุดอ่อนศัตรู HP มากสุด 2 รอบ' : PET_ASSIST_THAI[pet.assist]} (${pet.power}) · ตอนนี้: ${who}`;
}
export function eventThai(event: BattleEvent, after: BattleState, data: EncounterDefinition): string {
  const target = actorName(event.targetId, data); const source = actorName(event.sourceId, data);
  if (event.text === 'Crystal armor reflects magic.') return `เกราะสะท้อนเวทใส่${target} · เสียเลือด ${event.amount ?? 0}${event.absorbed ? ` (โล่รับ ${event.absorbed})` : ''}`;
  if (event.text === 'Crystal armor breaks.') return 'เกราะผลึกแตกแล้ว';
  if (event.text === 'Crystal armor expires.') return 'เกราะผลึกหมดเวลา';
  if (event.text === 'Crystal armor rises.') return 'ยักษ์กางเกราะสะท้อนเวท';
  if (event.text === 'The worker surrenders.') return 'คนงานวางอาวุธและยอมแพ้';
  if (event.sourceId === PET_SOURCE) return petEventThai(event, target, data);
  switch (event.type) {
    case 'cooldown': return `${target} · ${event.action ? data.skills[event.action].name : 'สกิล'} พร้อมเร็วขึ้น ${event.amount ?? 0} รอบ (ไม่เพิ่มเทิร์น)`;
    case 'deflect': return event.text === 'Fate is bent.' ? `${source}เบนท่าถัดไปของ${target}ไปลงศัตรูอีกตัว` : `ท่าของ${target}ถูกเบนออกจากฝ่ายเรา`;
    case 'dial': return `${source}เลื่อนท่าใหญ่ของ${target}ไปรอบหน้า (ศัตรูยังได้เทิร์น ใช้ท่าถัดไปในวงแทน)`;
    case 'meteor': return event.text === 'The star falls.' ? `ดาวตกของ${source}ลงศัตรูทุกตัว` : `${source}ตั้งท่าดาวตก ลงตอนจบรอบ`;
    case 'beat': { const now = after.heroes.find(h => h.id === event.targetId)?.beats ?? 0; return (event.amount ?? 0) > 0 ? `${target} ได้จังหวะ +${event.amount} (มี ${now}/${BEAT_MAX})` : `${target} ใช้จังหวะ ${-(event.amount ?? 0)} แต้ม`; }
    case 'hex': return event.text === 'Curse loosened.' ? (event.amount ? `สาป${source}บน${target}คลายเหลือ ${event.amount}/${HEX_MAX} ชั้น` : `สาป${source}บน${target}หลุดหมด`) : `${target} ติดสาป${source} ${event.amount}/${HEX_MAX} ชั้น`;
    case 'chi': { const now = after.heroes.find(h => h.id === event.targetId)?.chi ?? 0; return (event.amount ?? 0) > 0 ? `${target} สะสมปราณ +${event.amount} (มี ${now}/${CHI_MAX})` : `${target} ปล่อยปราณ ${-(event.amount ?? 0)} แต้ม (เหลือ ${now})`; }
    case 'damage': return `${target} เสียเลือด ${event.amount ?? 0}${event.absorbed ? ` (โล่รับไว้ ${event.absorbed})` : ''}`;
    case 'guard': return `${source}${event.sourceId === event.targetId ? 'ตั้งรับ' : `รับการโจมตีแทน${target}`} ลดความเสียหาย ${Math.round(guardReductionOf(data, event.sourceId) * 100)}%`;
    case 'mark': return `${target} ติดตรา ${data.rules.markDuration} รอบ รวมรอบนี้`;
    case 'barrier': return `${target} ได้รับโล่เพิ่ม ${event.amount}`;
    case 'heal': return event.text === 'Leech.' ? `${target} ดูดเลือด ${event.amount}` : `${target} ฟื้นเลือด ${event.amount}`;
    case 'interrupt': return `${target} จะเสียเทิร์นโจมตีกายภาพครั้งถัดไป`;
    case 'cancel': return event.cause === 'sealed' ? 'ตรึงเวทยกเลิกท่าพลังงานของศัตรูได้' : event.cause === 'interrupted' ? 'กระแทกโล่หยุดการโจมตีกายภาพของศัตรูได้' : 'กำจัดผู้โจมตีได้ การโจมตีของมันถูกยกเลิก';
    case 'down': return `${target}${data.heroes.some(h => h.id === event.targetId) ? 'ล้มแล้ว' : 'ถูกกำจัดแล้ว'}`;
    case 'brace': return after.counter?.wall || event.text.startsWith('Spear wall') ? `${source}ตั้งกำแพงทวน · ทุกการตีกายภาพใส่แนวหน้าจะโดนสวน ${event.amount}` : `${source}ตั้งทวน · ศัตรูที่ตีแนวหน้าด้วยกายภาพจะโดนสวน ${event.amount}`;
    case 'rally':
      return `${source}ตั้งรับหมู่ · การโจมตีครั้งแรกที่ทุกคนโดนเบาลง ${Math.round(rallyReductionOf(data, event.sourceId) * 100)}%`;
    case 'sigil': return `${target}ถูกตรึงเวท · ท่าพลังงานครั้งถัดไปจะถูกยกเลิก`;
    case 'sanctuary': return event.text.startsWith('Sanctuary keeps') ? `พรคุ้มภัยทำให้${target}ยังยืนอยู่ด้วยเลือด 1 แล้วรักษา ${SANCTUARY_HEAL}` : `${target}ได้รับพรคุ้มภัย · ครั้งแรกที่จะล้มในศึกนี้ เหลือเลือด 1 และรักษา ${SANCTUARY_HEAL}`;
    case 'stand': return event.text.startsWith('Last stand') ? `อุปกรณ์ยืนหยัดทำให้${target}รอดด้วยเลือด 1` : `${source}ยืนหยัด · ${target}รอดด้วยเลือด 1`;
    case 'finale': return `${source}บรรเลงบทสุดท้าย · ${event.text === 'Finale of valor.' ? 'โจมตีศัตรูทุกตัว' : 'ฟื้นเลือดทั้งทีม'}`;
    case 'counter': return event.text === 'The ward reflects the hit.' ? `โล่เวทของ${source}สะท้อนใส่${target} ${event.amount}` : event.text === 'The knight counters.' ? `${source}โต้กลับ${target} ${event.amount}` : event.text === 'The warden hammers back.' ? `${source}ทุบสวน${target} ${event.amount}` : event.text === 'Thorns strike back.' ? `หนามของ${source}สวน${target} ${event.amount}` : `${source}แทงสวน${target} ${event.amount}`;
    case 'corrode': return `${target}ถูกกัดกร่อน · ทุกการโจมตีของทีม +${event.amount}`;
    case 'haste': return `${event.text === 'Ally acts next.' ? `${target}ลงมือต่อทันที` : `${target}จะลงมือก่อนทุกคนในรอบถัดไป`} · การลงมือครั้งนั้นแรงขึ้น ${HASTE_BATON}%`;
    case 'song': return `${source}เริ่มบรรเลงเพลงใหม่ ค้างไว้จนเปลี่ยนเพลง`;
    case 'taunt': if (event.text === 'Challenge.') return `${source}ท้าดวล${target} · ท่าถัดไปของมันจะเล็ง${source}`;
      return `${source}ยั่วยุ · ศัตรูทุกตัวจะเล็ง${source}จนถึงเทิร์นถัดไป (รับเบาลง ${Math.round(tauntReductionOf(data, event.sourceId) * 100)}%)`;
    case 'evade': return event.text === 'Dodges the next physical hit.' ? `${target}เตรียมหลบ · การโจมตีกายภาพครั้งแรกที่โดนจะพลาด` : `${source}ก้าวเงา · การโจมตีครั้งแรกที่โดนจะพลาด`;
    case 'dodge': return `${target}หลบการโจมตีของ${source}ได้`;
    case 'delay': return event.text === 'Enemy acts last this round.' ? `${target}ถูกหยุดยั้ง · ไปลงมือท้ายสุดของรอบนี้` : `${target}จะลงมือท้ายสุดในรอบถัดไป`;
    case 'phase': return `${source}เข้าสู่ช่วงใหม่ · ${phaseThai(event.text)}`;
    case 'summon': return event.text === 'The court returns.' ? `${source}เรียก${target}กลับมา · เลือดเต็ม เริ่มลงมือรอบหน้า` : `${target}ถูกเรียกเข้าสนาม · เริ่มลงมือรอบหน้า`;
    case 'stagger': return `${source}เสียหลักหลังถูกตัดการรวบพลัง · เทิร์นนี้ไม่โจมตี`;
    case 'charge': return `${source}รวบรวมพลัง · ท่าถัดไปจะรุนแรงและขัดจังหวะไม่ได้`;
    case 'resist': return event.text === 'Unstoppable move.' ? `${target}กำลังใช้ท่าไม้ตาย · ขัดจังหวะไม่ได้` : `${target}ไม่หวั่นไหว · เพิ่งถูกขัดจังหวะ จึงขัดซ้ำไม่ได้จนพ้น 2 รอบ`;
    case 'parry': return event.sourceId === event.targetId ? `${source}ตั้งท่าปัดดาบ · การโจมตีกายภาพครั้งแรกที่โดนจะเบาลงและถูกสวน` : `${source}ปัดดาบของ${target}ได้`;
    case 'revive': return `${source}ชุบ${target}กลับมาด้วยเลือด ${event.amount} · ลงมือได้ตั้งแต่รอบถัดไป`;
    case 'buff':
      if (event.text === 'Bulwark.') return `${source}กางกำแพงโล่ · แนวหน้ารับเบาลง ${event.amount}%`;
      if (event.text === 'Renew.') return `${target}ได้รับพรต่อเนื่อง · ฟื้น ${event.amount} ต่อรอบ 2 รอบ`;
      if (event.text === 'War cry.') return `${source}ให้แนวหน้าสวนกายภาพครั้งแรก ${event.amount}`;
      if (event.text === 'Guardian stone.') return `${target}ได้รับศิลาดึง · รับแทนโดย${source} ลด ${event.amount}%`;
      return event.text === 'Halo.' ? `${source}กางวงแสงคุ้มกัน · ความเสียหายพลังงานลดลง ${event.amount}% จนถึงเทิร์นถัดไป` : `${target}โจมตีแรงขึ้น ${event.amount}%${event.text === 'War cry.' ? ' ถึงจบรอบ' : ' จนจบรอบถัดไป'}`;
    case 'shove': return event.text === 'Shoved to the back row.' ? `${source}ผลัก${target}ไปแถวหลังจนจบเทิร์นถัดไปของมัน` : event.text === 'Pulled to the front row.' ? `${target}ถูกดึงมาแถวหน้าแทน` : `${target}กลับแถวเดิม`;
    case 'pin': return `${source}ตรึงแถวหน้า · แถวหน้าเลิกบังแถวหลังถึงจบรอบถัดไป`;
    case 'dispel': return `${target}ถูกสลายเวท · เกราะพลังงานปิดถึงจบรอบถัดไป`;
    case 'weaken': return `ท่าถัดไปของ${target}เบาลง ${event.amount}%`;
    case 'venom': return event.targetId === event.sourceId ? `${source}เคลือบพิษอาวุธ · ${event.amount} การโดนถัดไปติดพิษ` : `${target}ติดพิษ ${event.amount} ชั้น`;
    case 'arcane': return (event.amount ?? 0) > 0 ? `${source}ได้ประจุเวท 1` : `${source}ปลดประจุเวท ${-(event.amount ?? 0)}`;
    case 'clash': return `หมัดเก็บแรงปะทะท่าถัดไปของ${target} · ท่าที่เล็ง${source}เบาลง ${event.amount}`;
    case 'outcome': return after.outcome === 'victory' ? 'ชนะแล้ว! รอยแยกสงบลง' : 'แพ้แล้ว ลองจัดแผนใหม่';
  }
}
export const resourceText: Record<ResourceId, { name: string; use: string }> = {
  ore: { name: 'แร่ดาว', use: 'พากลับค่าย ใช้อัปดาว ปรุงยา และตีอุปกรณ์' },
  gold: { name: 'เหรียญทอง', use: 'พากลับค่าย ใช้จ้างทหารรับจ้างเท่านั้น' },
  ember: { name: 'ถ่านคืนชีพ', use: 'ชุบสมาชิกที่ล้ม 1 คนที่แคมป์' },
  shard: { name: 'เศษกลาง', use: 'พากลับค่าย ใช้แทนเศษของใครก็ได้ตอนอัปดาว' },
};
export const resourceOrder: readonly ResourceId[] = ['ore', 'gold', 'ember', 'shard'];
// Skill tomes (save v37, docs/design/SKILL_TOMES_TH.md).
export const tomeLineText: Record<TomeLine, string> = { bulwark: 'ปราการ', blade: 'ศัสตรา', accord: 'ประสาน' };
export const tomeSizeText: Record<TomeSize, string> = { small: 'เล่มเล็ก', medium: 'เล่มกลาง', large: 'เล่มใหญ่' };
export function tomeThai(bag: TomeBag | undefined, core = 0): string {
  const parts = TOME_LINES.flatMap(l => TOME_SIZES.flatMap(z => bag?.[l][z] ? [`ตำรา${tomeLineText[l]}${tomeSizeText[z]} +${bag[l][z]}`] : []));
  return [...parts, ...core ? [`แก่นรอยแยก +${core}`] : []].join(' · ');
}
// Victory EXP (2D-1): the deployed lead's gain, any level-ups, and a note when the level gap cut it.
export function expThai(exp: Record<string, ExpGain> | undefined, state: ExpeditionState): string {
  if (!exp) return '';
  const lead = exp[state.roster.deployed[0]!]; if (!lead) return '';
  const ups = Object.entries(exp).filter(([, g]) => g.levelsUp > 0).map(([id, g]) => `${heroText[id]?.name ?? id} Lv${g.level}`);
  const cut = Object.values(exp).some(g => g.percent < 100);
  return ` · EXP +${lead.gained}${cut ? ' (บางคนได้น้อยลงเพราะเลเวลสูงกว่ามอน)' : ''}${ups.length ? ` · เลเวลอัป ${ups.join(', ')}` : ''}`;
}
export function lootThai(loot: Resources): string {
  const parts = resourceOrder.filter(id => loot[id] > 0).map(id => `${resourceText[id].name} +${loot[id]}`);
  return parts.length ? parts.join(' · ') : 'ไม่มีของตก';
}
// ---- Equipment (2D-2) ----
export const slotText: Record<GearSlot, string> = { weapon: 'อาวุธ', head: 'หมวก', body: 'เกราะ', gloves: 'ถุงมือ', boots: 'รองเท้า', charm: 'เครื่องราง' };
export const slotIcon = { weapon: 'gearWeapon', head: 'gearHead', body: 'gearBody', gloves: 'gearGloves', boots: 'gearBoots', charm: 'gearCharm' } as const;
export const rarityText = ['ธรรมดา', 'ดี', 'หายาก', 'ล้ำค่า', 'ตำนาน'] as const;
const weaponText: Record<string, string> = { guardian: 'ดาบอัศวิน', tracer: 'ดาบนักดวล', weaver: 'คทาเวท', healer: 'ไม้เท้าศักดิ์สิทธิ์', garran: 'ทวน', mira: 'ธนู', toma: 'ชุดขวดแร่', sefa: 'มีดสั้น', brann: 'ค้อนรูน', lio: 'พิณรูน' };
export const statText: Record<GearStat, (n: number) => string> = {
  hp: n => `เลือด +${n}`, attack: n => `พลังโจมตี +${n}%`, support: n => `พลังเวท +${n}%`, speed: n => `SPD +${n}`, armour: n => `เกราะ +${n}%`,
  resist: n => `ต้านพลังงาน +${n}%`, leech: n => `ดูดเลือด +${n}%`, barrier: n => `โล่เริ่มศึก ${n}`, regen: n => `ฟื้นฟูระหว่างเดิน +${n}`, luck: n => `โชค +${n}`,
};
// Name and unit of each gear stat, for big numbers with the label beside them (A7 item detail).
export const gearStatName: Record<GearStat, readonly [string, string]> = { hp: ['เลือด', ''], attack: ['พลังโจมตี', '%'], support: ['พลังเวท', '%'], speed: ['SPD', ''], armour: ['เกราะ', '%'],
  resist: ['ต้านพลังงาน', '%'], leech: ['ดูดเลือด', '%'], barrier: ['โล่เริ่มศึก', ''], regen: ['ฟื้นฟูระหว่างเดิน', ''], luck: ['โชค', ''] };
export const specialText: Record<GearSpecial, string> = {
  laststand: 'ครั้งแรกในศึกที่จะล้ม เหลือเลือด 1', markhunter: 'โจมตีศัตรูที่ติดตรา +8', renewal: 'ฟื้นเลือด 4 เมื่อเริ่มเทิร์นของตัวเอง',
};
export const itemName = (item: Item): string => `${item.boss?bossNames[item.boss]:`${item.slot === 'weapon' ? weaponText[item.hero!] ?? 'อาวุธ' : slotText[item.slot]}${rarityText[item.rarity]}`}${item.plus ? ` +${item.plus}` : ''}`;
export const statName: Record<GearStat, string> = { hp: 'เลือด', attack: 'พลังโจมตี', support: 'พลังเวท', speed: 'SPD', armour: 'เกราะ', resist: 'ต้านพลังงาน', leech: 'ดูดเลือด', barrier: 'โล่เริ่มศึก', regen: 'ฟื้นฟูระหว่างเดิน', luck: 'โชค' };
// Base stats first, then affixes; a legendary special and the set at the end.
// Each value shows the best its roll could have been (stats design: rolls are 80–120%).
export function itemLines(rules: EquipmentRules, item: Item): string[] {
  return [...(item.boss?[`◆ เฉพาะผู้คุมรอยแยก · ${bossDescription(item.boss,item.boss==='focus'?rules.boss.damage:rules.boss.barrier)}`]:[]), ...statLines(rules, item).map(l => `${statText[l.stat](l.value)}${l.value < l.max ? ` (สูงสุด ${l.max})` : ''}`), ...(item.special ? [`★ ${specialText[item.special]}`] : []),
    ...(item.set ? [`ชุด${setText[item.set]}`] : []), ...(item.transferSlot!==undefined?[`ถ่ายโอนได้เฉพาะคุณสมบัติช่อง ${item.transferSlot+1}`]:[])];
}
// ---- Equipment sets (2D-3) ----
export const setText: Record<SetId, string> = { dawn: 'ผู้พิทักษ์รุ่งอรุณ', wind: 'สายลมเร็ว', shadow: 'นักล่าเงา', thorn: 'หนามสวน', starveil: 'เวทแสงดาว', mender: 'ผู้เยียวยา' };
const twoText = (t: SetDefinition['two']) => t.map(x => x.stat === 'speed' ? `SPD +${x.value}` : `${({ hp: 'เลือด', attack: 'พลังโจมตี', support: 'พลังเวท' } as const)[x.stat]} +${x.value}%`).join(' · ');
const fourText = (f: SetDefinition['four']) => ({
  barrier: `เริ่มศึกพร้อมโล่ ${f.amount}`, firstStrike: 'รอบแรกของศึกลงมือก่อนทุกคน', freshHit: `ตีศัตรูที่ยังไม่ลงมือในรอบนี้ +${f.amount}`,
  thorns: `โดนตีกายภาพแล้วสวน ${f.amount}`, freeCast: 'สกิลแรกในแต่ละศึกไม่ติดคูลดาวน์', overflow: `รักษาเกินเลือดเต็มกลายเป็นโล่ (สูงสุด ${f.amount})`,
})[f.kind];
export const setBonusText = (rules: EquipmentRules, id: SetId) => ({ two: twoText(rules.sets[id].two), four: fourText(rules.sets[id].four) });
// The sets a member wears, with pieces and which bonuses are active.
export function wornSets(rules: EquipmentRules, gear: Gear | undefined): { id: SetId; name: string; pieces: number; two: string; four: string }[] {
  return (Object.entries(setCounts(gear)) as [SetId, number][]).map(([id, pieces]) => ({ id, name: setText[id], pieces, ...setBonusText(rules, id) }));
}
export const itemOwner = (item: Item): string => item.hero ? `เฉพาะ${heroText[item.hero]?.name ?? ''}` : 'ใส่ได้ทุกคน';
// ---- Map potions (2D-5) ----
export const potionIcon = { salve: 'potionSalve', tonic: 'potionTonic', repel: 'potionRepel', calm: 'potionCalm' } as const;
export const potionText: Record<PotionId, { name: string; help: (r: PotionRules) => string }> = {
  salve: { name: 'ยาฟื้นแผล', help: r => `ฟื้นเลือด ${r.salvePercent}% ให้สมาชิกที่ยังยืนอยู่ 1 คน` },
  tonic: { name: 'ยาฟื้นหมู่', help: r => `ฟื้นเลือด ${r.tonicPercent}% ให้ทุกคนที่ยังยืนอยู่` },
  repel: { name: 'ยาไล่อสูร', help: r => `${r.repelSteps} ก้าวถัดไปไม่เจอศัตรูสุ่ม (บอสยังขวางทาง)` },
  calm: { name: 'ยาฟื้นความเหนื่อย', help: r => `ลดความเหนื่อยล้า ${r.calmRecover} แต้มให้สมาชิก 1 คน` },
};
// ---- Camp NPCs (ART-CHAR-NPC-001): names, roles and a few lines each (live Thai text, never baked into art). ----
export const npcText: Record<'smith' | 'broker' | 'trainer' | 'keeper' | 'herbalist' | 'scout', { name: string; role: string; lines: readonly string[] }> = {
  smith: { name: 'ลุงบอร์ก', role: 'ช่างตีเหล็ก', lines: ['เอาของมาเลย จะตีให้เงาวับ!', 'ตีบวกที่ร้านข้าไม่มีวันพัง รับประกันด้วยค้อนเล่มนี้', 'สามชิ้นหลอมเป็นหนึ่ง ของดีขึ้นอีกขั้น'] },
  broker: { name: 'พีโน่', role: 'นายหน้าจ้างทหาร', lines: ['มีนักรบฝีมือดีมาใหม่ ราคาพิเศษเฉพาะท่านเลยนะ', 'จ้างคนเดิมซ้ำได้ตัวซ้ำไว้อัปดาว คุ้มสุดๆ', 'ป้ายเปลี่ยนใหม่ทุกครั้งที่ท่านกลับจากการเดินทาง'] },
  trainer: { name: 'ครูฮัลดา', role: 'ครูฝึก', lines: ['ถนัดทางเดียวให้สุด ดีกว่าทำได้ทุกอย่างครึ่งๆ', 'เลเวลขึ้นเมื่อไหร่ มาลงแต้มกับข้า', 'ลงแต้มผิดก็รีเซ็ตได้ ไม่ต้องกลัว'] },
  keeper: { name: 'มิมี่', role: 'ผู้ดูแลคลัง', lines: ['ใส่ให้พอดีตัวนะคะ ชุดครบสี่ชิ้นได้โบนัสใหญ่', 'คลังเก็บได้หกสิบชิ้น ถ้าเต็มจะแยกชิ้นให้อัตโนมัติค่ะ', 'ของหายากแยกชิ้นต้องกดยืนยันสองครั้งนะคะ'] },
  herbalist: { name: 'เฟิร์น', role: 'นักปรุงยา', lines: ['ยาใหม่ร้อนๆ เพิ่งต้มเสร็จเลย!', 'พกไปได้อย่างละสามขวดนะ อย่าลืม', 'ยาไล่อสูรช่วยให้เดินผ่านทุ่งได้เงียบๆ'] },
  scout: { name: 'คาเอล', role: 'ผู้นำทาง', lines: ['ทางข้างหน้ามืด เตรียมทีมให้พร้อม', 'ตัวสำรองสลับได้ที่เมนูทีม เว้นตอนต่อสู้ เลือกให้ดี', 'ศัตรูเล็งตามหมายเลขช่อง จัดแถวให้ดี'] },
};
// ---- Rift seal (3B): objective lines with live progress. ----
export function questLine(o: QuestObjective, state: ExpeditionState): string {
  if (o.kind === 'chests') return `เปิดกล่องสมบัติ ${o.count} กล่อง (${Math.min(o.count, state.openedChests.length)}/${o.count})`;
  if (o.kind === 'rescued') return `พาคนงานกลับค่าย ${o.count} คน (${Math.min(o.count, state.mine?.rescue.rescued.length ?? 0)}/${o.count})`;
  if (o.kind === 'lanterns' && state.mapId === 'crystal-mine') return `จุดตะเกียง ${o.count} ดวง (${Math.min(o.count, state.lanterns?.length ?? 0)}/${o.count})`;
  if (o.kind === 'lanterns') return `จุดโคมจันทร์ ${o.count} ดวงบนเกาะ (${Math.min(o.count, state.lanterns?.length ?? 0)}/${o.count})`;
  if (o.kind === 'elite') return questEliteText[o.target] ?? 'ชนะยักษ์หินแห่งรอยแผล (มินิบอส)';
  if (o.kind === 'chest') return questChestText[o.target] ?? 'เปิดกล่องสมบัติ';
  return questEventText[o.target] ?? 'ชำระรอยแยกเล็กในรอยแผล';
}
const questEliteText: Record<string, string> = { 'lake-serpent': 'ชนะอสรพิษเงาที่สะพานใหญ่', 'mine-overseer': 'ชนะหัวหน้าคุมเหมือง' };
const questChestText: Record<string, string> = { 'lake-oar': 'หาไม้พายในกล่องบนเกาะ', 'mine-ledger-yard': 'หน้าสมุดบัญชีที่ลานคนงาน', 'mine-ledger-workers': 'หน้าสมุดบัญชีที่ทางคนงาน', 'mine-ledger-vault': 'หน้าสมุดบัญชีหลังประตูผลึก' };
// P05-02: event objectives of the optional story quests (map 2) and the rift seal (map 3).
const questEventText: Record<string, string> = {
  'lake-shrine': 'ทำพิธีรำลึกที่ศาลเจ้าริมน้ำ', 'lake-ferryman': 'ช่วยคนพายเรือแก่ที่ท่าเรือ',
  'scar-rift': 'ชำระรอยแยกเล็กในรอยแผล',
  'forest-traveller': 'ตัดสินใจเรื่องนักเดินทางบาดเจ็บกลางป่า (ช่วยหรือชี้ทางก็ได้)',
  'forest-shrine': 'ตัดสินใจที่ศาลเก่ากลางป่า (สวดหรือถวายก็ได้)',
};
// P05-02: optional story quests of maps 1–2, by map id (the objectives come from the map's `quest`).
export const storyQuestText: Record<string, { name: string; ask: string; done: string }> = {
  'crystal-mine': { name: 'สมุดบัญชีเหมือง', ask: 'หาสมุดบัญชีทั้ง 3 หน้าแล้วนำกลับไปให้ลุงบอร์ก', done: 'ลุงบอร์ก: สมุดบัญชีครบแล้ว ข้าจำสูตรตีอาวุธผลึกได้ ไปสั่งได้ที่เตาตีเหล็ก' },
  'moon-lake': { name: 'เรือของคนพายเรือ', ask: 'คนพายเรือแก่ที่ท่าเรือร้างทำไม้พายหายไปบนเกาะกลางน้ำ ช่วยเขา หาไม้พายในกล่องบนเกาะ แล้วกลับค่ายในรอบเดียว · ได้เรือเล็กข้ามน้ำได้ทุกช่วงในรอบต่อ ๆ ไป', done: 'คาเอล: คนพายเรือฝากเรือเล็กไว้ให้ค่ายเรา ข้ามทะเลสาบได้ไม่ต้องรอน้ำลงแล้ว' },
  'ruined-border': { name: 'รอยธงของคนที่หนี', ask: 'ทหารที่หนีไปซ่อนธงประจำกองไว้ในกล่องสามใบทั่วซากป้อม เปิดให้ครบในรอบเดียวแล้วกลับค่าย', done: 'มิมี่: ธงของคนที่หนีกลับมาครบแล้ว ข้าเก็บเข้าคลังให้' },
  'deep-forest': { name: 'ด้ายที่ป่าฝืน', ask: 'ป่าบิดเบี้ยวเพราะรอยแยก ตัดสินใจเรื่องนักเดินทางและศาลเก่าให้ครบในรอบเดียวแล้วกลับค่าย', done: 'คาเอล: ป่าสงบลงหน่อยแล้ว คนเดินทางเริ่มกลับมาใช้เส้นทางนั้น' },
};
// P05-02: one short camp line per choice remembered from the latest return (speaker: line).
const campLineText: Record<string, string> = {
  'traveller:help': 'เฟิร์น: นักเดินทางที่ท่านให้ยาไว้ฝากคำขอบคุณมาถึงค่าย',
  'traveller:guide': 'คาเอล: คนที่ท่านชี้ทางให้ไปถึงหมู่บ้านแล้ว แม้จะยังเจ็บอยู่',
  'shrine:pray': 'ครูฮัลดา: พรจากศาลเก่ารักษาได้จริง แต่แผลที่มันทิ้งไว้ก็จริงเหมือนกัน',
  'shrine:offer': 'มิมี่: แร่ที่ถวายศาลไว้ได้เศษกลางกลับมา ข้าจดลงบัญชีแล้ว',
  'bandits:fight': 'พีโน่: ข่าวว่าเราตีด่านโจรแตก ลูกค้าเริ่มถามหาแล้ว',
  'bandits:sneak': 'คาเอล: ด่านโจรยังตั้งอยู่ที่เดิม คราวหน้าอาจต้องเจอกันตรง ๆ',
  'rift:fight': 'ครูฮัลดา: รอยแยกที่ปิดไปเงียบลงหนึ่งแห่ง',
  'merchant:buy': 'พีโน่: พ่อค้าเร่ฝากบอกว่าจะแวะเส้นทางเดิมอีก',
  'abandoned:shelter': 'ลุงบอร์ก: ค่ายร้างยังพอให้พักได้ แต่กองไฟของมันเรียกอะไรมาด้วย',
  'abandoned:search': 'มิมี่: ฝุ่นดาวจากค่ายร้าง ข้าเก็บเข้าคลังแล้ว',
  'abandoned:pass': 'คาเอล: ค่ายร้างยังรออยู่ที่เดิม ไม่มีใครแตะ',
  'trapped:free': 'แบรนน์: คนงานที่ท่านขุดออกมาฝากขอบคุณ เขาบอกว่าจะกลับไปเล่าให้ครอบครัวฟัง',
  'cart:rummage': 'มิมี่: ของจากรถแร่เก่ายังใช้ได้ ข้าจดเข้าบัญชีแล้ว',
  'vein:dig': 'ลุงบอร์ก: แร่จากสายสดเนื้อดีจริง แต่ข้าได้ยินว่าเสียงค้อนปลุกอะไรในอุโมงค์ด้วย',
  'ore-merchant:sell-ore': 'พีโน่: พ่อค้าแร่ให้ราคาไม่เลว ทองเข้าคลังแล้ว',
  'ore-merchant:buy': 'พีโน่: พ่อค้าแร่ฝากบอกว่ายังตั้งตาชั่งรออยู่ที่ปากเหมือง',
};
// Short camp lines for the latest return: the story quest that paid, then each event chosen at (at most three).
export function campLines(profile: Pick<Profile, 'last' | 'choices'>, events: readonly MapEventDefinition[]): string[] {
  const out: string[] = []; const last = profile.last; if (!last) return out;
  if (last.story && storyQuestText[last.story]) out.push(storyQuestText[last.story]!.done);
  for (const id of last.events ?? []) {
    const kind = events.find(e => e.id === id)?.kind; const choice = profile.choices?.[id]; if (!kind || !choice) continue;
    const line = campLineText[`${kind}:${choice.startsWith('buy-') ? 'buy' : choice}`]; if (line && !out.includes(line)) out.push(line);
  }
  return out.slice(0, 3);
}
// ---- Map events (3A): live Thai text for each event and choice; numbers come from the rules. ----
// Map 4 (save v68): the camp journal's pages (lost notes and gazed memories), keyed by note id. Draft text from the approved
// chapter-1 lore (docs/LORE_CHAPTER1_TH.md, act 2): the lake shows the commander's past; the other child is Vargoth.
export const journalText: Record<string, { title: string; body: string }> = {
  'mine-dig-order': { title: 'คำสั่งขุดของวาร์กอธ', body: '“ส่งผลึกทั้งหมดไปคลังอาวุธ เพิ่มกะขุดทั้งคืน” ด้านล่างมีรายชื่อคนงานที่ถูกย้ายลงไปในอุโมงค์ลึก' },
  'mine-child-drawing': { title: 'ภาพวาดเด็กคนงาน', body: 'เด็กวาดคนงานจับมือกันเดินตามตะเกียงห้าดวงกลับขึ้นลาน ที่มุมกระดาษมีรอยมือเล็กข้างรอยมือใหญ่' },
  'note-weaver-book': { title: 'สมุดทอด้ายของเด็กชาย', body: 'ลายมือเด็กเขียนว่า “วันนี้ทอด้ายสีเงินได้ยาวกว่าเพื่อน เขาบอกว่าวันหนึ่งจะทอสะพานข้ามทะเลสาบให้ได้” หน้าสุดท้ายมีด้ายสองเส้นผูกติดกันไว้ เส้นหนึ่งขาดครึ่ง' },
  'note-keeper-letter': { title: 'จดหมายถึงผู้ดูแลทะเลสาบ', body: '“ท่านผู้ดูแล เด็กสองคนนั้นมานั่งริมน้ำทุกคืนจันทร์เต็มดวง ขอท่านช่วยดูแลพวกเขาด้วย” ลายเซ็นเลือนจนอ่านไม่ออก มีคราบน้ำตาหยดลงกลางกระดาษ' },
  'memory:shore-reflection': { title: 'ความทรงจำ · ริมท่าเรือ', body: 'ในน้ำท่านเห็นเด็กสองคนนั่งทอด้ายใต้แสงจันทร์ คนหนึ่งคือตัวท่านเอง อีกคนหันมายิ้ม ดวงตาสีเดียวกับวาร์กอธ' },
  'memory:east-reflection': { title: 'ความทรงจำ · ฝั่งตะวันออก', body: 'เด็กคนนั้นยื่นด้ายเส้นหนึ่งให้ท่าน “ถ้าวันหนึ่งเราแยกทางกัน ด้ายนี้จะพาข้ากลับมาหาเจ้า” แล้วผิวน้ำก็สั่นจนภาพหายไป' },
};
export const eventText: Record<MapEventKind, { name: string; scene: string; icon: IconName }> = {
  bandits: { name: 'ด่านโจร', scene: 'กลุ่มโจรตั้งด่านขวางทาง พวกมันเฝ้าของที่ปล้นมา', icon: 'danger' },
  shrine: { name: 'ศาลเก่า', scene: 'ศาลหินเรืองแสงจาง ๆ พลังของมันรักษาได้แต่ต้องแลกกับบางอย่าง', icon: 'star' },
  merchant: { name: 'พ่อค้าเร่', scene: 'พ่อค้าเร่แวะพักริมทาง ขายยาแลกแร่ดาว', icon: 'pack' },
  traveller: { name: 'นักเดินทางบาดเจ็บ', scene: 'นักเดินทางคนหนึ่งบาดเจ็บนั่งพิงต้นไม้ ขอยาสักขวด', icon: 'talk' },
  rift: { name: 'รอยแยกเล็ก', scene: 'รอยแยกเล็ก ๆ กำลังสั่น มีบางอย่างกำลังจะคลานออกมา', icon: 'boss' },
  abandoned: { name: 'ค่ายร้าง', scene: 'ค่ายพักที่ใครสักคนทิ้งไว้ กองไฟยังอุ่น ของบางอย่างยังวางอยู่', icon: 'camp' },
  reflection: { name: 'ภาพสะท้อน', scene: 'ผิวน้ำนิ่งสนิท เงาในน้ำไม่ใช่เงาของท่าน แต่เป็นภาพจากวันที่จำไม่ได้', icon: 'star' },
  trapped: { name: 'คนงานติดอยู่', scene: 'หินถล่มทับทางแคบ เสียงคนงานเคาะเรียกอยู่หลังกองหิน ต้องช่วยกันขุดนานพอสมควร', icon: 'talk' },
  cart: { name: 'รถแร่ทิ้งไว้', scene: 'รถแร่คันหนึ่งค้างอยู่บนรางเก่า ผ้าใบคลุมของใช้ที่คนงานไม่ได้ขนออกไป', icon: 'pack' },
  vein: { name: 'สายแร่สด', scene: 'ผนังอุโมงค์แตกเผยสายแร่ที่ยังเรืองแสง ขุดได้ แต่เสียงค้อนจะดังไปทั่วอุโมงค์', icon: 'ore' },
  'ore-merchant': { name: 'พ่อค้าแร่', scene: 'พ่อค้าแร่ตั้งตาชั่งไว้ที่ปากเหมือง รับซื้อแร่เป็นทองและมียาขายด้วย', icon: 'pack' },
};
export function choiceText(choice: EventChoice, r: EventRules): { label: string; help: string } {
  switch (choice) {
    case 'fight': return { label: 'สู้', help: '' };
    case 'sneak': return { label: 'ลอบผ่าน', help: 'ไม่ต้องสู้ แต่ศัตรูในโซนจะตื่นตัวเต็มที่' };
    case 'pray': return { label: 'สวดขอพร', help: `คนที่ยืนอยู่ฟื้นเลือด ${r.prayHeal}% แต่เลือดสูงสุดทุกคนลด ${r.prayWound}% ตลอดรอบนี้` };
    case 'offer': return { label: 'ถวายแร่', help: `จ่ายแร่ดาว ${r.offerOre} ได้เศษกลาง ${r.offerShard}` };
    case 'buy-salve': return { label: `ซื้อยาฟื้นแผล · ${r.merchant.salve} แร่`, help: '' };
    case 'buy-tonic': return { label: `ซื้อยาฟื้นหมู่ · ${r.merchant.tonic} แร่`, help: '' };
    case 'buy-repel': return { label: `ซื้อยาไล่อสูร · ${r.merchant.repel} แร่`, help: '' };
    case 'help': return { label: 'ให้ยาฟื้นแผล', help: `ใช้ยาฟื้นแผล 1 ขวด ได้แร่ดาว ${r.traveller.ore} และเศษกลาง ${r.traveller.shard}` };
    case 'guide': return { label: 'ชี้ทางให้', help: `ไม่เสียยา ได้แร่ดาว ${r.travellerGuide.ore} เป็นค่าน้ำใจ` };
    case 'shelter': return { label: 'พักที่นี่', help: `คนที่ยืนอยู่ฟื้นเลือด ${r.abandoned.healPercent}% แต่ศัตรูในโซนจะตื่นตัวเต็มที่` };
    case 'search': return { label: 'ค้นของ', help: `ได้ฝุ่นดาว ${r.abandoned.searchDust} แต่มีโอกาส ${r.abandoned.searchFightPercent}% ที่ต้องสู้ก่อน (ไม่มีอุปกรณ์ดรอป)` };
    case 'pass': return { label: 'เดินผ่าน', help: 'ไม่ได้อะไร ไม่เสียอะไร' };
    case 'gaze': return { label: 'มองต่อ', help: `ได้บันทึกความทรงจำลงสมุดค่าย แต่ทุกคนที่พามาเหนื่อย +${r.reflection.fatigue}` };
    case 'away': return { label: 'เบือนหน้า', help: 'ไม่ได้อะไร ไม่เสียอะไร' };
    case 'free': return { label: 'ช่วยขุดออก', help: `ได้แร่ดาว ${r.trapped.ore} และเศษกลาง ${r.trapped.shard} แต่ทุกคนที่พามาเหนื่อย +${r.trapped.fatigue}` };
    case 'rummage': return { label: 'ค้นรถแร่', help: `ได้ยาสุ่ม 1 ขวดที่ยังพกได้ (ฟื้นแผล ฟื้นหมู่ หรือไล่อสูร) ถ้าพกเต็มทุกชนิดได้แร่ดาว ${r.cart.ore} แทน` };
    case 'dig': return { label: 'ขุดแร่', help: `ได้แร่ดาว ${r.vein.ore} แต่ภัยคุกคามในโซนเพิ่ม ${r.vein.pressure}%` };
    case 'sell-ore': return { label: `ขายแร่ ${r.oreTrade.ore} · ได้ทอง ${r.oreTrade.gold}`, help: `ขายได้ ${r.oreTrade.limit} ครั้งต่อการเดินทาง` };
  }
}
export const eventChoices: Record<MapEventKind, readonly EventChoice[]> = {
  bandits: ['fight', 'sneak'], shrine: ['pray', 'offer'], merchant: ['buy-salve', 'buy-tonic', 'buy-repel'], traveller: ['help', 'guide'], rift: ['fight'],
  abandoned: ['shelter', 'search', 'pass'], reflection: ['gaze', 'away'],
  trapped: ['free', 'pass'], cart: ['rummage', 'pass'], vein: ['dig', 'pass'], 'ore-merchant': ['sell-ore', 'buy-salve', 'buy-tonic', 'buy-repel'],
};
export const eventReasonText: Record<string, string> = { sold: 'ขายครบแล้ว', ore: 'แร่ดาวไม่พอ', salve: 'ไม่มียาฟื้นแผล', carry: 'พกเต็มแล้ว', busy: 'ทำตอนนี้ไม่ได้', choice: 'ทำไม่ได้' };
// ---- Camp side quests (3D): each NPC's request and its reward, in Thai. ----
// Map 4: a camp job counted on one map only (`SideQuestDefinition.map`) has its own name and ask.
export const mapQuestText: Record<string, { name: string; ask: (n: number) => string }> = {
  'smith-mine-crystals': { name: 'ผลึกจากอีลิทเหมือง', ask: n => `ชนะอีลิทในเหมืองผลึกร้าง ${n} ครั้ง (หัวหน้าคุมเหมืองหรือตัวกินผลึก) แล้วนำผลึกกลับมาให้ลุงบอร์ก นับเฉพาะรอบที่ไปเหมือง` },
  'scout-lake': { name: 'ปริศนาแห่งทะเลสาบ', ask: n => `ไขปริศนาในทะเลสาบเงาจันทร์ให้ครบ ${n} อย่าง (หินรูนเงาสะท้อน ประตูน้ำ ก้อนหินลงน้ำ) นับเฉพาะรอบที่ไปทะเลสาบ` },
};
export const sideQuestText: Record<SideQuestKind, { name: string; ask: (n: number) => string }> = {
  rareChests: { name: 'แร่จากกล่องหายาก', ask: n => `เปิดกล่องสมบัติหายาก ${n} กล่อง แล้วเล่าให้ข้าฟังว่าข้างในมีอะไร` },
  wins: { name: 'ผลงานให้ลูกค้าดู', ask: n => `ชนะการต่อสู้ให้ได้ ${n} ครั้ง ข้าจะเอาไปโฆษณาให้ทหารรับจ้างอยากมาร่วม` },
  elites: { name: 'บททดสอบของครู', ask: n => `ปราบศัตรูหัวหน้าให้ได้ ${n} ตัว พิสูจน์ว่าทีมพร้อมรับมือของแข็ง` },
  secrets: { name: 'ห้องลับในกำแพง', ask: n => `หาทางลับในกำแพงร้าวให้เจอ ${n} แห่ง ของที่ซ่อนไว้ต้องมาอยู่ในคลังนะคะ` },
  herbs: { name: 'สมุนไพรเรืองแสง', ask: n => `เก็บสมุนไพรเรืองแสง ${n} ต้นจากในแผนที่ แล้วกลับมาถึงแคมป์อย่างปลอดภัยนะ` },
  puzzles: { name: 'ไขกลไกโบราณ', ask: n => `ไขกลไกโบราณ (หินรูน ก้อนหิน คันโยก) ให้ได้ ${n} อย่าง` },
};
// P05-05: what one sweep pays (small tomes go to the deployed party's line) and why a sweep is not possible now.
export function sweepText(r: SweepReward, line: TomeLine): string {
  return [`แร่ดาว ${r.ore}`, `เหรียญทอง ${r.gold}`, ...r.dust ? [`ฝุ่นดาว ${r.dust}`] : [], ...r.shard ? [`เศษกลาง ${r.shard}`] : [], ...r.tomes ? [`ตำรา${tomeLineText[line]}${tomeSizeText.small} ${r.tomes}`] : [], ...r.tickets ? [`ตั๋วสุ่มฟรี ${r.tickets}`] : []].join(' ');
}
// P05-06 quest board: what each counted thing is called, the six contracts and why a claim is closed.
export const boardKindText: Record<BoardKind, (n: number) => string> = {
  wins: n => `ชนะศึก ${n} ครั้ง`, completes: n => `ผ่านแผนที่จนถึงทางออก ${n} ครั้ง`, chests: n => `เปิดหีบสมบัติ ${n} ใบ`,
  herbs: n => `เก็บสมุนไพรกลับค่าย ${n} ต้น`, elites: n => `ปราบศัตรูหัวหน้า ${n} ตัว`, events: n => `จัดการเหตุการณ์บนแผนที่ ${n} ครั้ง`,
  finds: n => `ไขกลไกหรือหาทางลับ ${n} แห่ง`, sweeps: n => `กวาดล้าง ${n} ครั้ง`, contracts: n => `ทำสัญญาจ้างสำเร็จ ${n} ครั้ง`,
};
export const boardTaskName: Record<string, string> = {
  'd-patrol': 'ลาดตระเวนประจำวัน', 'd-gather': 'เก็บเสบียงข้างทาง', 'd-job': 'งานจ้างวันนี้',
  'w-return': 'เที่ยวกลับค่ายของสัปดาห์', 'w-battles': 'ผลงานในสนามรบ', 'w-elites': 'ล่าหัวหน้า', 'w-stories': 'เรื่องเล่าระหว่างทาง', 'w-jobs': 'สัญญาจ้างของสัปดาห์',
};
export const contractText: Record<ContractKind, { name: string; ask: string }> = {
  swift: { name: 'เบาเท้า', ask: 'ผ่านแผนที่ภายในจำนวนก้าวที่กำหนด' },
  explorer: { name: 'นักสำรวจ', ask: 'เปิดหีบและหาทางลับทั้งหมดของแผนที่ในเที่ยวเดียว แล้วผ่านแผนที่' },
  bloodless: { name: 'ไม่นองเลือด', ask: 'จัดการเหตุการณ์ทุกจุดที่มีทางสงบด้วยทางที่ไม่สู้ (ย่อง ช่วย อธิษฐาน เดินผ่าน) แล้วผ่านแผนที่' },
  small: { name: 'ทีมเล็ก', ask: 'ผ่านแผนที่โหมดปกติโดยพาสมาชิกไม่เกิน 3 คน (ลงสนามรวมสำรอง)' },
  unharmed: { name: 'ไม่ล้มสักคน', ask: 'ผ่านแผนที่โดยไม่มีสมาชิกล้มเลย' },
  herbs: { name: 'ส่งสมุนไพรถึงมือ', ask: 'เก็บสมุนไพรทุกต้นของแผนที่แล้วผ่านแผนที่' },
};
export const boardReasonText: Record<string, string> = {
  progress: 'ยังไม่ครบ · สะสมจากการเดินทาง', full: 'รางวัลเกินเพดานคลัง · ใช้ทรัพยากรก่อน', claimed: 'รับรางวัลแล้ว', expired: 'หมดเขตรับรางวัล',
};
export const sweepReasonText: Record<string, string> = {
  quota: 'วันนี้กวาดล้างแผนที่นี้ครบแล้ว · พรุ่งนี้กวาดล้างได้อีก', supply: 'เสบียงหมด · ได้เสบียงเพิ่มทุกวัน',
  full: 'คลังเต็ม · ใช้ทรัพยากรก่อนแล้วค่อยกวาดล้าง', uncleared: 'ผ่านแผนที่นี้ก่อน', hard: 'ผ่านโหมดยากของแผนที่นี้ก่อน',
};
export function rewardText(r: SideQuestDefinition['reward']): string {
  const parts: string[] = [];
  if (r.gold) parts.push(`เหรียญทอง ${r.gold}`); if (r.ore) parts.push(`แร่ดาว ${r.ore}`);
  if (r.shard) parts.push(`เศษกลาง ${r.shard}`); if (r.dust) parts.push(`ฝุ่นดาว ${r.dust}`);
  for (const [id, n] of Object.entries(r.potions ?? {}) as [PotionId, number][]) if (n) parts.push(`${potionText[id].name} ${n} ขวด`);
  return parts.join(' · ');
}
// ---- Camp market (4A): goods sold by the broker for gold coins. ----
export const shopText: Record<ShopItemId, { name: string; help: string }> = {
  shard: { name: 'ห่อเศษกลาง', help: 'เศษกลาง 10 ชิ้น ใช้แทนเศษของใครก็ได้ตอนอัปดาว' },
  // P05-02 (owner OD-38): shown as a summons so it never reads as a contract job; the internal id stays `contract`.
  contract: { name: 'ใบเรียกตัวซ้ำ', help: 'เพิ่มเศษ 10 ชิ้นให้สมาชิกที่เลือก ไว้อัปดาว' },
  gearbox: { name: 'หีบอุปกรณ์', help: 'อุปกรณ์ระดับหายากขึ้นไป เลเวลเท่าสมาชิกที่เลเวลสูงสุด' },
  repel: { name: 'ยาไล่อสูร', help: 'เก็บไว้ในคลังยา พกไปได้ตอนออกเดินทาง' },
};

// A member's battle stats in one line (stats design 2026-10-17); defence and leech appear only when worn.
export function heroStatLine(h: HeroDefinition, hp?: number): string {
  return [`เลือด ${hp !== undefined ? `${hp}/` : ''}${h.maxHp}`, `พลังโจมตี ${h.attack}`, `พลังเวท +${h.skillBonus ?? 0}%`, `SPD ${h.speed}`,
    ...(h.armour ? [`เกราะ ${h.armour}%`] : []), ...(h.resist ? [`ต้านพลังงาน ${h.resist}%`] : []), ...(h.leech ? [`ดูดเลือด ${h.leech}%`] : [])].join(' · ');
}

export const mineActionText: Record<MineAction, { label: string; help: string; done: string }> = {
  'light-lantern': { label: 'จุดไฟ', help: 'จุดตะเกียงติดผนัง', done: 'จุดตะเกียงแล้ว' },
  'charge-crystal': { label: 'เติมแสง', help: 'เติมแสงจากผลึกเรืองแสง', done: 'ได้แสงพกพา 12 ก้าว' },
  'invite-worker': { label: 'ช่วย', help: 'ชวนคนงานกลับแคมป์ลานคนงาน', done: 'คนงานเดินตามแล้ว · พากลับแคมป์ที่ลานคนงาน' },
  'switch-track': { label: 'สับราง', help: 'สับคันโยกระหว่างรางหลักกับรางข้าง', done: 'สับคันโยกแล้ว' },
  'push-cart': { label: 'ผลักรถ', help: 'ผลักรถแร่ไปตามรางที่ตั้งไว้', done: 'ผลักรถแร่แล้ว' },
  'turn-crystal': { label: 'หมุนผลึก', help: 'หมุนผลึกเพื่อส่งแสงถึงประตู', done: 'หมุนผลึกแล้ว' },
};

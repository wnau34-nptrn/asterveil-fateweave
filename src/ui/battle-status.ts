import {bossNames,bossDescription} from './boss-equipment';
import { lastLightOf, LAST_LIGHT_P4, VENOM_TICK, VENOM_BURST, SLAM_GRUDGE, SLAM_GRUDGE_MAX, slamGrudge, ARCANE_MAX, DISPEL_PER_CHARGE, CHALLENGE_GRUDGE_MAX, ROUSE_CUT, SANCTUARY_HEAL, CHARGE_EXPOSED, CHI_MAX, HEX_MAX, foeRow, hexTickPower, capAmount, corrodeBonus, bigMove, cycleIndex, enemyIntent, guardReductionOf, hasCap, nextIntentOf, phaseMoves, skillPower, rallyReductionOf, songPower, tauntReductionOf } from '../core/battle/engine';
import type { ActionId, BattleState, EncounterDefinition } from '../core/battle/types';
import { actorName, aimNoteThai, intentName, phaseThai } from './th';

export interface UnitStatus {
  id: string; kind: 'buff' | 'debuff'; icon: ActionId;
  name: string; detail: string; duration: string;
}

// Presentation only. Read the displayed turn snapshot; never infer status from VFX or logs.
export function unitStatuses(s: BattleState, d: EncounterDefinition, id: string): UnitStatus[] {
  const hero = s.heroes.find(h => h.id === id), enemy = s.enemies.find(e => e.id === id);
  if ((!hero && !enemy) || (hero ?? enemy)!.hp <= 0 || s.outcome !== 'active') return [];
  const rows: UnitStatus[] = [];
  const add = (key: string, icon: ActionId, name: string, detail: string, duration: string, kind: UnitStatus['kind'] = 'buff') => rows.push({ id: key, icon, name, detail, duration, kind });
  const name = (actor: string) => actorName(actor, d);
  const alive = (actor: string) => s.heroes.some(h => h.id === actor && h.hp > 0);
  const untilTurn = (actor: string) => `จนถึงเทิร์นถัดไปของ${name(actor)} หรือผู้ร่ายล้ม`;
  const rounds = (until: number) => `เหลือ ${until - s.round} รอบ รวมรอบนี้ · หมดเมื่อเริ่มรอบ ${until}`;
  if (hero) {
    const boss=d.heroes.find(h=>h.id===id)?.gear?.boss;
    if(boss)add('boss',boss.power==='focus'?'mark':boss.power==='aegis'?'ward':'heal',bossNames[boss.power],bossDescription(boss.power,boss.amount),hero.bossUsedRound===s.round?'ใช้สิทธิ์รอบนี้แล้ว · พร้อมใหม่รอบถัดไป':'สิทธิ์รอบนี้พร้อม · ต้องตรงเงื่อนไข');
    if ((hero.chi ?? 0) > 0) add('chi', 'gatherfist', 'ปราณ', `สะสมไว้ ${hero.chi}/${CHI_MAX} แต้ม ใช้จ่ายท่าปิด${hero.chiLocked ? ' · คำสั่งถัดไปไม่สะสมปราณ' : ''}`, 'จนกว่าจะจ่ายหรือจบศึก');
    else if (hero.chiLocked) add('chi', 'perfectfist', 'สงบหลังหมัด', 'คำสั่งถัดไปไม่สะสมปราณ', 'ถึงคำสั่งถัดไปของตน');
    if (hero.barrier > 0) add('barrier', 'ward', 'โล่เวท', `ดูดซับความเสียหายได้อีก ${hero.barrier} ก่อนหัก HP`, 'อยู่จนโล่ถูกใช้หมด');
    if (hero.barrier > 0 && hero.reflect && alive(hero.reflect.heroId)) add('reflect', 'ward', 'โล่สะท้อน', `สวนกลับ ${hero.reflect.amount} เมื่อโล่ดูดซับการโจมตี · จาก${name(hero.reflect.heroId)}`, 'ใช้ได้ 1 ครั้ง หรือจนโล่หมด');
    if (hero.evading) add('evade', 'evade', 'ก้าวเงา', `หลบการโจมตีศัตรูได้อีก ${1 + (hero.evadeExtra ?? 0)} ครั้ง`, `ใช้ครบจำนวนครั้ง หรือถึงเทิร์นถัดไปของ${name(hero.evadeBy ?? id)}`);
    if (hero.hastedRound !== undefined && hero.hastedRound >= s.round) add('haste', 'haste', 'เร่งจังหวะ', `ได้ลำดับลงมือก่อนกลุ่มปกติในรอบ ${hero.hastedRound} (ถ้ามีหลายคน เรียง SPD)`, `มีผลในรอบ ${hero.hastedRound} เท่านั้น`);
    if (hero.coated && hero.hp > 0) add('coated', 'knives', 'เคลือบพิษ', `อีก ${hero.coated} การโดนติดพิษ 1 ชั้นต่อครั้ง`, 'จนใช้ครบ');
    if (hero.bruise && hero.hp > 0 && d.heroes.find(h => h.id === id)?.actions.includes('slam')) add('bruise', 'slam', 'แค้นสะสม', `ทุบค้อนรูนครั้งถัดไปแรงขึ้น +${slamGrudge(hero.bruise)} (${SLAM_GRUDGE}% ของดาเมจที่รับ สูงสุด +${SLAM_GRUDGE_MAX})`, 'หมดเมื่อลงมือครั้งถัดไป');
    if (hero.arcane && hero.hp > 0) add('arcane', 'dispel', 'ประจุเวท', `ประจุ ${hero.arcane}/${ARCANE_MAX} · ปลดพลังเวทแรงขึ้น +${hero.arcane * DISPEL_PER_CHARGE}`, 'อยู่จนใช้ปลดพลังเวท');
    if (hero.shard && hero.barrier > 0 && hero.hp > 0) add('shard', 'aegis', 'เกราะผลึก', `ถ้าโล่แตกหมด ศัตรูที่ตีแตกโดนสะท้อน ${hero.shard.amount} · จาก${name(hero.shard.heroId)}`, 'จนโล่แตก');
    if (hero.grudge && hero.hp > 0) add('grudge', 'challenge', 'แค้นสะสม', `การโจมตีครั้งแรกในเทิร์นถัดไปแรงขึ้น +${Math.min(CHALLENGE_GRUDGE_MAX, hero.grudge.amount)} (ดาเมจที่${name(hero.grudge.enemyId)}ทำกับตน สูงสุด +${CHALLENGE_GRUDGE_MAX})`, 'หมดเมื่อลงมือครั้งถัดไป');
    if (hero.baton && hero.hp > 0) add('baton', 'haste', 'ส่งไม้', `การลงมือครั้งถัดไปแรงขึ้น ${hero.baton}% (ดาเมจ รักษา และโล่)`, 'หมดเมื่อลงมือครั้งถัดไป');
    if (s.guard && alive(s.guard.heroId) && (s.guard.all || s.enemies.some(e => e.id === s.guard!.sourceId && e.hp > 0))) {
      const g = s.guard;
      if (g.targetId === id || g.heroId === id) add('guard', 'guard', g.targetId === id ? 'ได้รับการคุ้มกัน' : 'กำลังคุ้มกัน', `${g.all ? "ทุกท่าเป้าเดี่ยวที่โจมตี" : `หาก${name(g.sourceId)}โจมตี`}${name(g.targetId)} ${name(g.heroId)}จะรับแทน ลดความเสียหาย ${Math.round(guardReductionOf(d, g.heroId) * 100)}%${g.rouse ? ` แล้วเบาลงอีก ${ROUSE_CUT}%` : ''}`, `หมดเมื่อ${name(g.sourceId)}ลงมือ/ถูกกำจัด หรือถึงเทิร์นถัดไปของ${name(g.heroId)}`);
    }
    const brace = s.counter;
    if (brace && alive(brace.heroId) && d.heroes.find(h => h.id === id)?.lane === 'front') {
      const reduction = hasCap(d, brace.heroId, 'frontwall') ? ` ลดความเสียหายกายภาพ ${capAmount(d, brace.heroId, 'frontwall')}%` : '';
      add('counter', brace.wall ? 'spearwall' : 'brace', brace.wall ? 'กำแพงทวน' : 'ตั้งทวน', `${name(brace.heroId)}สวนกลับเมื่อแนวหน้าถูกโจมตีกายภาพ${reduction}`, brace.wall ? untilTurn(brace.heroId) : `สวนกลับ 1 ครั้ง หรือ${untilTurn(brace.heroId)}`);
    }
    if (s.taunt?.heroId === id) add('taunt', 'taunt', 'ยั่วยุ', `ดึงเป้าหมายการโจมตีศัตรูมาที่ตนเอง ลดความเสียหาย ${Math.round(tauntReductionOf(d, id) * 100)}%`, untilTurn(id));
    if (s.song && alive(s.song.heroId)) {
      const song = s.song, power = songPower(d, song.heroId, song.action);
      const chorus = song.action === 'valor' && hasCap(d, song.heroId, 'chorus') ? ` และลดความเสียหายที่ได้รับ ${capAmount(d, song.heroId, 'chorus')}` : '';
      add('song', song.action, d.skills[song.action].name, `${song.action === 'valor' ? `การโจมตีแต่ละครั้งแรงขึ้น ${power}${chorus}` : song.action === 'dread' ? `ทุกการโจมตีของศัตรูเบาลง ${power}%` : `ฟื้น HP ${power} เมื่อเริ่มรอบใหม่`} · จาก${name(song.heroId)} · มีผลกับเพื่อนที่ยังยืนอยู่ทุกคน`, 'จนกวีเปลี่ยนเพลง ใช้บทส่งท้าย ล้ม หรือจบศึก');
    }
    if (s.rally?.ids.includes(id) && alive(s.rally.heroId)) add('rally', 'rally', d.skills.rally.name, `ลดความเสียหายจากการโจมตีศัตรูครั้งแรก ${Math.round(rallyReductionOf(d, s.rally.heroId) * 100)}% · จาก${name(s.rally.heroId)}`, `รับการโจมตีอีก ${s.rally.ids.filter(x => x === id).length} ครั้ง หรือ${untilTurn(s.rally.heroId)}`);
    const light = hero.hp > 0 ? lastLightOf(s, hero) : undefined;
    if (light) add('lastlight', 'lastlight', 'แสงคุ้ม', `ครั้งแรกที่จะล้ม เหลือเลือด${hasCap(d, light.heroId, 'metta4') ? ` ${LAST_LIGHT_P4}% ของเลือดสูงสุด` : ' 1'} · จาก${name(light.heroId)}`, untilTurn(light.heroId));
    if (hero.sanctum && hero.hp > 0) add('sanctuary', 'sanctuary', d.skills.sanctuary.name, `ครั้งแรกที่จะล้ม เหลือเลือด 1 แล้วรักษา ${SANCTUARY_HEAL} · จาก${name(hero.sanctum.heroId)}`, 'อยู่ทั้งศึก จนกว่าจะช่วยไว้ 1 ครั้ง');
    // Recruit trees: fury tonic, solo, guardian stone and decoy.
    if ((hero.exposed?.round ?? 0) >= s.round) add('fury', 'fury', d.skills.fury.name, `โจมตีแรงขึ้น ${hero.empowered?.percent ?? 0}% แต่รับความเสียหายเพิ่ม ${hero.exposed!.percent}%`, `ถึงจบรอบ ${hero.exposed!.round}`);
    if ((hero.solo?.round ?? 0) >= s.round && alive(hero.solo!.heroId)) add('solo', 'solo', d.skills.solo.name, `ได้ผลเพลงที่บรรเลงอยู่ ×3 · จาก${name(hero.solo!.heroId)}`, `ถึงจบรอบ ${hero.solo!.round}`);
    if (s.stone?.ids.includes(id) && alive(s.stone.heroId)) add('stone', 'guardstone', d.skills.guardstone.name, `ท่าเป้าเดี่ยวแรกเปลี่ยนไปที่${name(s.stone.heroId)} และเบาลง ${s.stone.percent}%`, untilTurn(s.stone.heroId));
    if (hero.renew && alive(hero.renew.heroId)) add('renew', 'bless', d.skills.bless.name, `ฟื้น ${hero.renew.amount} ตอนเริ่มรอบ`, `ถึงเริ่มรอบ ${hero.renew.until} หรือผู้ใช้ล้ม`);
    if (s.bulwark && alive(s.bulwark.heroId) && d.heroes.find(h => h.id === id)?.lane === 'front') add('bulwark', 'bulwark', d.skills.bulwark.name, `รับความเสียหายลด ${skillPower(d, s.bulwark.heroId, 'bulwark')}%`, untilTurn(s.bulwark.heroId));
    for (const m of s.meteors ?? []) if (m.heroId === id && alive(id)) add('meteor', 'doubledial', d.skills.doubledial.name, `ดาวตกลงศัตรูทุกตัว ${m.power} ตอนจบรอบ ${m.round} · ถ้าล้มก่อน ท่าหาย`, `จบรอบ ${m.round}`);
    if (s.charge?.heroId === id && alive(id)) add('charge', 'warcry', d.skills.warcry.name, `รับความเสียหายเพิ่ม ${CHARGE_EXPOSED}%`, untilTurn(id));
    if (s.solace?.targetId === id && alive(s.solace.heroId)) add('solace', 'heal', 'แสงปลอบประโลม', `ลดความเสียหาย ${capAmount(d, s.solace.heroId, 'solace')}% · จาก${name(s.solace.heroId)}`, untilTurn(s.solace.heroId));
  }
  if (enemy) {
    if (enemy.crystalArmor) add('crystal-armor', 'ward', 'เกราะสะท้อนเวท', `ทุบอีก ${enemy.crystalArmor.hits} ครั้ง หรือใช้ท่าทุบหนัก`, `หมดหลังเทิร์นบอสรอบ ${enemy.crystalArmor.until}`);
    // Hard-mode traits (A9): always on for this foe.
    const t = d.rules.traits; const traits = d.enemies.find(e => e.id === id)?.traits ?? [];
    if (t && traits.includes('thorns')) add('thorns', 'pierce', 'หนาม', `ตีโดนแล้วผู้ตีเสียเลือด ${t.thornsPercent}% ของความเสียหาย (ไม่ต่ำกว่า 1)`, 'ตลอดศึก');
    if (t && traits.includes('veilguard')) add('veilguard', 'ward', 'เกราะพลังงาน', `รับความเสียหายลดลง ${t.veilguardPercent}% เว้นแต่ติดตราหรือกัดกร่อน`, 'ตลอดศึก');
    if (t && traits.includes('enrage')) add('enrage', 'slam', 'เดือดดาล', `เลือดต่ำกว่า ${t.enrageBelow}% ท่าแรงขึ้น ${t.enragePercent}%`, 'ตลอดศึก');
    if (d.enemies.find(e => e.id === id)?.boss && (enemy.steadyRound ?? 0) >= s.round) add('steadfast', 'guard', 'ไม่หวั่นไหว', 'เพิ่งถูกขัดจังหวะ · กระแทกโล่และตรึงเวทยกเลิกท่าของรอบนี้ไม่ได้ (ยังสร้างความเสียหาย)', `ถึงท้ายรอบ ${enemy.steadyRound}`);
    if (enemy.markedUntil > s.round) {
      const users = d.heroes.filter(h => h.empoweredByStatuses).map(h => name(h.id)).join(' / ') || 'ผู้มีท่าใช้ตรา';
      add('mark', 'mark', 'ติดตรา', `${users}ใช้โจมตีปกติหรือ${d.skills.execute.name} สร้างความเสียหายเพิ่ม ${d.rules.markedBonus} และใช้ตราหมด`, `${rounds(enemy.markedUntil)} หรือถูกใช้ตราโจมตี`, 'debuff');
    }
    if (enemy.venom && enemy.venom.until >= s.round && enemy.hp > 0) add('venom', 'knives', 'พิษ', `${enemy.venom.stacks} ชั้น กิน ${enemy.venom.stacks * VENOM_TICK} ตอนจบรอบ · ระเบิดพิษได้ชั้นละ ${VENOM_BURST} · จาก${name(enemy.venom.heroId)}`, `ถึงจบรอบ ${enemy.venom.until}`, 'debuff');
    if ((enemy.corrodedUntil ?? 0) > s.round) add('corrode', 'acid', 'กัดกร่อน', `การโจมตีของฝ่ายเราใส่ตัวนี้สร้างความเสียหายเพิ่ม ${corrodeBonus(s, d, id)}`, rounds(enemy.corrodedUntil!), 'debuff');
    if (Math.max(enemy.delayedRound ?? 0, enemy.delayedAlso ?? 0) >= s.round) add('delay', 'hinder', 'ชะลอจังหวะ', `ได้ลำดับลงมือหลังกลุ่มปกติในรอบ ${[enemy.delayedRound, enemy.delayedAlso].filter((n): n is number => n !== undefined && n >= s.round).join(", ")} (ถ้ามีหลายตัว เรียง SPD)`, `มีผลในรอบ ${[enemy.delayedRound, enemy.delayedAlso].filter((n): n is number => n !== undefined && n >= s.round).join(", ")} เท่านั้น`, 'debuff');
    if (enemy.interruptedRound !== undefined && enemy.interruptedRound >= s.round) {
      const energy = enemyIntent(s, d, id, enemy.interruptedRound)?.kind === 'energy';
      add('interrupt', energy ? 'sigil' : 'bash', energy ? 'ผนึกพลัง' : 'ขัดจังหวะ', `ยกเลิกท่า${energy ? 'พลังงาน' : 'กายภาพ'}ในเทิร์นที่กำหนด`, `ใช้เมื่อถึงเทิร์นของตัวนี้ในรอบ ${enemy.interruptedRound}`, 'debuff');
    }
    if (enemy.drawnBy && alive(enemy.drawnBy.heroId)) add('drawn', 'tremor', 'ถูกดึงเป้า', `ท่าถัดไปเล็ง${name(enemy.drawnBy.heroId)}`, `รอบ ${enemy.drawnBy.round}`, 'debuff');
    for (const h of enemy.hexes ?? []) if (alive(h.heroId)) add(`hex-${h.heroId}`, 'threadhex', 'สาป', `${h.stacks}/${HEX_MAX} ชั้น เสียเลือด ${hexTickPower(d, h.heroId, h.stacks)} ทุกจบรอบ · จาก${name(h.heroId)}`, `ถึงจบรอบ ${h.until}`, 'debuff');
    if (enemy.postpone && enemy.postpone.until >= s.round && enemy.hp > 0) add('postpone', 'turncycle', 'ท่าใหญ่ถูกเลื่อน', `รอบ ${enemy.postpone.round} ใช้ท่าถัดไปในวงแทน ท่าใหญ่มารอบ ${enemy.postpone.round + 1}${enemy.postpone.until > enemy.postpone.round + 1 ? ` (ท่าแรงที่ตามมารอบ ${enemy.postpone.until})` : ''} · เลื่อนซ้ำไม่ได้จนท่านั้นออก · จาก${name(enemy.postpone.heroId)}`, `ถึงรอบ ${enemy.postpone.until}`, 'debuff');
    if (enemy.deflect && enemy.deflect.until >= s.round) add('deflect', 'deflectfate', 'ชะตาถูกเบน', `ท่าเป้าเดี่ยวถัดไปลงที่${name(enemy.deflect.recipientId)} · จาก${name(enemy.deflect.heroId)}`, `ถึงจบรอบ ${enemy.deflect.until}`, 'debuff');
    if (enemy.weaken) add('weaken', 'smoke', 'ท่าเบาลง', `ท่าถัดไปเบาลง ${enemy.weaken}%`, 'หมดเมื่อตัวนี้ลงมือ', 'debuff');
    // Spear shove (save v50): the swap lasts until the shoved foe's own next turn ends.
    if (enemy.shoved) add('shove', 'halt', 'ถูกผลัก', 'อยู่แถวหลังชั่วคราว', 'จบเทิร์นถัดไปของตัวนี้', 'debuff');
    const shover = s.enemies.find(e => e.hp > 0 && e.shoved?.partnerId === id);
    if (shover) add('shove', 'halt', 'ถูกดึงมาแถวหน้า', 'ฮีโร่แนวหน้าตีถึงได้', `จบเทิร์นถัดไปของ${name(shover.id)}`, 'debuff');
    if (s.taunt && alive(s.taunt.heroId)) add('taunted', 'taunt', 'ถูกยั่วยุ', `หากลงมือก่อนเทิร์นถัดไปของ${name(s.taunt.heroId)} จะเล็งไปที่ผู้นั้น`, untilTurn(s.taunt.heroId), 'debuff');
  }
  return rows;
}

// A foe's sheet for the status panel (owner 2026-10-22): its stats, whether the front row shields it, and its moves in
// the order it uses them (they cycle by round), the next one marked. Presentation only, read from the encounter data.
export interface FoeMoveRow { name: string; kind: 'physical' | 'energy'; damage: number; target: string; next: boolean; unstoppable: boolean; big: boolean }
export interface FoeProfile { stats: { label: string; value: string }[]; position: string; moves: FoeMoveRow[] }
export function foeProfile(s: BattleState, d: EncounterDefinition, id: string): FoeProfile | undefined {
  const def = d.enemies.find(e => e.id === id), foe = s.enemies.find(e => e.id === id);
  if (!def || !foe || foe.absent) return undefined;
  const standing = (row: 'front' | 'back') => s.enemies.some(e => e.id !== id && e.hp > 0 && foeRow(s, d, e.id) === row);
  const row = foeRow(s, d, id), moved = row !== def.row;
  const stats = [
    ...(d.level ? [{ label: 'เลเวล', value: `Lv${d.level}` }] : []),
    { label: 'HP', value: `${Math.max(0, foe.hp)} / ${def.maxHp}` },
    { label: 'SPD', value: String(def.speed) },
    { label: 'ตำแหน่ง', value: `${row === 'front' ? 'แถวหน้า' : 'แถวหลัง'}${moved ? ' (ถูกผลักชั่วคราว)' : ''}${def.boss ? ' · บอส' : def.large ? ' · ตัวใหญ่' : ''}` },
    ...(foe.crystalArmor && def.crystalArmor ? [{ label: 'เกราะผลึก', value: `สะท้อนเวท ${def.crystalArmor.reflect}% · ทุบอีก ${foe.crystalArmor.hits} ครั้งหรือรอเทิร์นบอสรอบ ${foe.crystalArmor.until}` }] : []),
    ...(def.boss ? [{ label: 'ทนการควบคุม', value: 'ถูกขัดแล้ว 2 รอบถัดไปขัดซ้ำไม่ได้' }] : []),
    // Boss phases: the next threshold and what it brings; after the last one, the current phase.
    ...(() => {
      const phases = d.phases?.filter(p => p.sourceId === id) ?? []; if (!phases.length) return [];
      const done = foe.phase ?? 0, next = phases[done];
      const brings = (p: typeof next) => p!.summon?.length ? `เรียกลูกน้อง ${p!.summon.length} ตัว` : 'เปลี่ยนชุดท่า';
      return [{ label: 'ช่วงการต่อสู้', value: next ? `ช่วง ${done + 1}/${phases.length + 1} · เลือดต่ำกว่า ${next.below}% → ${phaseThai(next.name)} (${brings(next)})` : `ช่วงสุดท้าย ${done + 1}/${phases.length + 1}` }];
    })(),
  ];
  const position = foe.hp <= 0 ? 'ล้มแล้ว' : row === 'back'
    ? standing('front') ? 'ถูกแถวหน้าบัง · ฮีโร่แนวหน้าตีไม่ถึง ยกเว้นสกิลตีทะลุ (แทงทะลวง ติดตรา แทงข้างหลัง ท้าดวล) · ฮีโร่แนวหลังตีได้' : 'แถวหน้าล้มหมดแล้ว · ทุกคนตีถึง'
    : standing('back') ? 'บังศัตรูแถวหลังอยู่ · ล้มตัวนี้ก่อนฮีโร่แนวหน้าจึงตีแถวหลังได้' : 'ทุกคนตีถึง';
  const cycle = phaseMoves(s, d, id);
  const next = foe.hp > 0 && s.outcome === 'active' ? nextIntentOf(s, d, id) : null;
  const nextIndex = next && !next.special ? cycleIndex(s, d, id, next.round) : -1;
  const moves = cycle.map((m, i) => {
    const hero = d.heroes[m.targetSlot];
    const slot = `${hero ? actorName(hero.id, d) : `ช่อง ${m.targetSlot + 1}`}${m.kind === 'physical' ? ' (กายภาพ: แนวหน้าก่อนถ้ายังยืน)' : ''}`;
    const target = m.aim ? `${aimNoteThai[m.aim]} · สำรอง: ${slot}` : slot;
    return { name: intentName({ ...m, targetId: hero?.id ?? '', beat: 0, round: 0 }), kind: m.kind, damage: m.damage, target: m.charge ? 'ไม่โจมตี · ท่าถัดไปแรงมาก' : m.all ? 'ทั้งทีม' : target, next: i === nextIndex, unstoppable: !!m.unstoppable, big: bigMove(s, d, id, m) };
  });
  return { stats, position, moves };
}

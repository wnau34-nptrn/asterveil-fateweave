import { mkdirSync, writeFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { captured, playExpedition, playMapBattle, setCapture, simulateCampaign, type CampaignReport } from './sim/balance-sim';
import { MAPS } from '../src/content/world/maps';
import { lakeMap } from '../src/content/world/chapter-lake';
import { mineMap } from '../src/content/world/chapter-mine';
import { encounterById as lookup } from '../src/content/encounters/catalog';
import { autoCommand } from '../src/core/battle/auto';
import { replay, resolveCommand } from '../src/core/battle/engine';
import type { BattleState } from '../src/core/battle/types';
import { battleData, battleState } from '../src/core/world/world';
import type { ExpeditionState, MapDefinition, PetKind } from '../src/core/world/types';

// PET-4 (OD-63, docs/design/PET_SYSTEM_ANALYSIS_TH.md §6 "sim"): battle ablation of the pet's round-end assist.
// Companies play maps 1 → 4 in story order (no pets: the sim never hatches one, so the campaign gates cannot move),
// then a lake replay and the first mine try with no pet, keeping every battle they meet (random, event, elite, boss).
// Each kept battle is fought again from the same start with no pet and with each pet at Lv1 and Lv10: the advisor plays
// every battle, auto battle also plays the random ones (as in the game). Only the assist differs between rows: the map
// blessing never runs here. `npm run sim` writes docs/validation/pets/PET4_SIM.md; the normal run is a smoke check.
const full = process.env.SIM_REPORT === '1';
const seeds = full ? [1001, 1038, 1075, 1112, 1149, 1186] : [1001];
const tries = full ? 3 : 1;
const companies: CampaignReport[] = seeds.map(seed => simulateCampaign(seed, 'rush', 'advisor', 0, 0, 12, undefined, MAPS.filter(m => m.chapter <= lakeMap.chapter)));
setCapture(true, true);
const fights: { map: MapDefinition; label: string; state: ExpeditionState }[] = [];
for (const c of companies) for (let t = 0; t < tries; t++) for (const m of [lakeMap, mineMap]) {
  captured.length = 0; playExpedition(c.profile, m, false, 'explorer', 'advisor', (c.seed * 31 + t * 7919) >>> 0, 1);
  fights.push(...captured.filter(x => !x.hard && x.state.battle?.kind !== 'tutorial').map(x => ({ map: m, label: x.label, state: x.state })));
}
setCapture(false);

const variants: { label: string; kind?: PetKind; level: number }[] = [{ label: 'none', level: 1 },
  ...lakeMap.pets.kinds.flatMap(k => [1, 10].map(level => ({ label: `${k.id} (${k.assist.kind}) Lv${level}`, kind: k.id, level })))]
  .filter(v => full || ['none', 'fort_gargoyle_pup (shield) Lv10', 'meadow_fox (markStrike) Lv1'].includes(v.label));
interface Row { fought: number; won: number; hp: number; rounds: number; assists: number }
const blank = (): Row => ({ fought: 0, won: 0, hp: 0, rounds: 0, assists: 0 });
const group = (label: string) => label === 'boss' ? 'boss' : label.startsWith('elite') || label === 'mini' ? 'elite' : 'other';
const GROUPS = ['all', 'boss', 'elite', 'other', 'auto', 'casual'] as const;
// Casual player (follows the advice on ~70% of turns) on boss and elite fights, several turn-roll streams each: the
// advisor wins these nearly always, so the casual column is where a pet can change the win rate.
const CASUAL_SALTS = full ? 5 : 1;
const rows = new Map(variants.map(v => [v.label, Object.fromEntries(GROUPS.map(g => [g, blank()])) as Record<typeof GROUPS[number], Row>]));
const hpLeft = (bs: BattleState, s: ExpeditionState, m: MapDefinition) => {
  const d = battleData(s, m, lookup)!; return bs.heroes.reduce((a, h) => a + h.hp, 0) / d.heroes.reduce((a, h) => a + h.maxHp, 0) * 100;
};
let replays = 0;
const add = (row: Row, bs: BattleState, s: ExpeditionState, m: MapDefinition) => {
  row.fought++; row.rounds += bs.round; row.assists += Math.floor((bs.outcome === 'active' ? bs.round - 1 : bs.round - 1) / m.pets.assistEvery);
  if (bs.outcome === 'victory') { row.won++; row.hp += hpLeft(bs, s, m); }
};
for (const f of fights) for (const v of variants) {
  const s = structuredClone(f.state); if (v.kind) s.pet = { kind: v.kind, level: v.level }; else delete s.pet;
  const r = rows.get(v.label)!; const bs = playMapBattle(f.map, s, 'advisor');
  add(r.all, bs, s, f.map); add(r[group(f.label) as 'boss' | 'elite' | 'other'], bs, s, f.map);
  if (group(f.label) !== 'other') for (let k = 0; k < CASUAL_SALTS; k++) {
    const c = structuredClone(s); c.seed = (c.seed ^ Math.imul(k + 1, 0x9e3779b1)) >>> 0;
    add(r.casual, playMapBattle(f.map, c, 'casual'), c, f.map);
  }
  if (f.label === 'random') {
    const d = battleData(s, f.map, lookup)!; let a = battleState(s, f.map, lookup)!;
    for (let i = 0; a.outcome === 'active' && i < 400; i++) { const c = autoCommand(a, d); if (!c) break; a = resolveCommand(a, d, c).state; }
    add(r.auto, a, s, f.map);
    // Auto battle with a pet is replayed from its commands to the same state (first few of each variant).
    if (replays < 40) { expect(replay(d, a.commands, { hp: s.battle!.entry })).toEqual(a); replays++; }
  }
}

const rate = (r: Row) => r.fought ? r.won / r.fought * 100 : 0;
const hpAvg = (r: Row) => r.won ? r.hp / r.won : 0;
it('every pet variant fights the same battles and none makes them easier to lose', () => {
  expect(fights.length).toBeGreaterThan(0);
  const none = rows.get('none')!;
  for (const [label, r] of rows) { expect(r.all.fought, label).toBe(fights.length); expect(rate(r.all), label).toBeGreaterThanOrEqual(rate(none.all) - (full ? 1 : 100)); }
});
if (full) it('writes the PET-4 battle ablation report', () => {
  const none = rows.get('none')!; const sign = (x: number) => `${x >= 0 ? '+' : ''}${x.toFixed(1)}`;
  const cell = (r: Row, base: Row) => r.fought ? `${rate(r).toFixed(1)}% (${sign(rate(r) - rate(base))}) · HP ${hpAvg(r).toFixed(1)}% (${sign(hpAvg(r) - hpAvg(base))}) · ${(r.rounds / r.fought).toFixed(1)} rnd` : '–';
  const lines = [...rows].map(([label, g]) => `| ${label} | ${GROUPS.map(k => cell(g[k], none[k])).join(' | ')} |`);
  const help = [...rows].filter(([l]) => l !== 'none').map(([label, g]) => ({ label, win: rate(g.casual) - rate(none.casual), hp: hpAvg(g.boss) - hpAvg(none.boss), boss: rate(g.boss) - rate(none.boss) }));
  const spread = (k: 'win' | 'hp' | 'boss', lv: string) => { const xs = help.filter(h => h.label.endsWith(lv)).map(h => h[k]); return (Math.max(...xs) - Math.min(...xs)).toFixed(1); };
  const count = (pred: (f: typeof fights[number]) => boolean) => fights.filter(pred).length;
  mkdirSync('docs/validation/pets', { recursive: true });
  writeFileSync('docs/validation/pets/PET4_SIM.md', `# PET-4 battle assist — ablation simulation

Generated by \`npm run sim\` (tests/pet-battle-sim.test.ts). ${companies.length} companies (advisor, rush) play maps 1 → 4 in story order with no pet, then ${tries} lake replays and ${tries} first mine tries each with no pet. Every battle met there is kept (${fights.length}: ${count(f => f.label === 'boss')} boss, ${count(f => group(f.label) === 'elite')} elite, ${count(f => group(f.label) === 'other')} random/event) and fought again from the same start once per row. The advisor plays every battle; the **casual** column replays boss and elite fights ${CASUAL_SALTS}× with the casual player (follows the advice ~70% of turns, different turn rolls each time); the **auto** column is auto battle on the random ones. Only the battle assist differs between rows (the map blessing does not run). Cells: win rate (vs none) · HP left after a win (vs none) · rounds.

The assist acts as rounds ${lakeMap.pets.assistEvery}, ${lakeMap.pets.assistEvery * 2}, … end with the Lv1 / Lv10 values in \`gameRules.pets\` (Lv5/Lv10 special steps are not in PET-4).

| Pet | All | Boss | Elite | Random/event | Auto (random) | Casual (boss + elite) |
|---|---|---|---|---|---|---|
${lines.join('\n')}

Help vs none — casual win rate: ${help.map(h => `${h.label} ${sign(h.win)}`).join(', ')}.\n\nSpread (best − worst pet): casual win rate Lv1 ${spread('win', 'Lv1')} / Lv10 ${spread('win', 'Lv10')} points; advisor boss win rate Lv1 ${spread('boss', 'Lv1')} / Lv10 ${spread('boss', 'Lv10')}; boss HP left Lv1 ${spread('hp', 'Lv1')} / Lv10 ${spread('hp', 'Lv10')}.

Campaign gates: the campaign simulation never hatches a pet (no \`run.pet\`), so every \`npm run sim\` campaign row is unchanged by PET-4; pets only open after map 4.
`);
});

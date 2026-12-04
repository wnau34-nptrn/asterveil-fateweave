import { mkdirSync, writeFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { currentHeroId, resolveCommand, targetOptions } from '../src/core/battle/engine';
import type { BattleState, Command, EncounterDefinition } from '../src/core/battle/types';
import { encounterById as lookup } from '../src/content/encounters/catalog';
import { MAPS } from '../src/content/world/maps';
import { towerRules } from '../src/content/world/tower';
import { towerBattle, towerBook, towerEncounter, towerRestart, towerStart, towerState } from '../src/core/world/tower';
import type { Profile } from '../src/core/world/types';
import { PARTY_SLOTS } from '../src/core/world/types';
import { levelOf, memberDef, rollPercent } from '../src/core/world/world';
import { battleLesson } from '../src/ui/tutorial';
import { simulateCampaign } from './sim/balance-sim';

// TOWER-1 (OD-65): can a company that has just cleared map 4 with story characters (the prologue's starter pair, the
// story recruits, duplicates of its own team only: the campaign sim's lobby) climb floors 1–10? The campaign runs maps
// 1–4 in order with no replays; then the camp climbs with its field team, swapping a downed hero for the healthiest
// benched one between floors (the tower's only care: no potions, no fatigue, no auto), and starting the segment over
// when nobody can stand. Styles: `advisor` (the battle coach every turn), `casual` (the coach 70% of turns, else a basic
// attack), `attack` (basic attacks only, first target). Rows count battles until floor 10 falls (cap 40).
const full = process.env.SIM_REPORT === '1';
const seeds = full ? Number(process.env.TOWER_SIM_SEEDS ?? 2) : 1;
const pairs = [['lio', 'brann'], ['lio', 'sefa'], ['toma', 'brann'], ['toma', 'sefa']];
type Style = 'advisor' | 'casual' | 'attack';
const CAP = 40;
const home = MAPS[0]!;

function next(s: BattleState, data: EncounterDefinition, style: Style, salt: number): Command {
  const follow = style === 'advisor' || (style === 'casual' && rollPercent(salt >>> 0, s.commands.length * 997 + s.round) < 70);
  const l = follow ? battleLesson(s, data) : undefined;
  if (l) return { beat: s.beat, heroId: l.heroId, action: l.action, targetId: l.targetId, ...(l.recipientId ? { recipientId: l.recipientId } : {}),
    ...(l.cooldownAction ? { cooldownAction: l.cooldownAction } : {}), ...(l.cooldownTargetId ? { cooldownTargetId: l.cooldownTargetId } : {}) };
  const hero = currentHeroId(s, data)!; const t = targetOptions(s, data, hero, 'attack').find(o => o.valid)!;
  return { beat: s.beat, heroId: hero, action: 'attack', targetId: t.id };
}
function play(p: Profile, style: Style, salt: number): { commands: Command[]; low: number } {
  const data = towerEncounter(p, home, lookup, towerBook(p).floor)!; let s = towerState(p, home, lookup)!;
  const max = data.heroes.reduce((n, h) => n + h.maxHp, 0); const now = () => s.heroes.reduce((n, h) => n + Math.max(0, h.hp), 0) * 100 / max; let low = now();
  for (let n = 0; s.outcome === 'active' && n < 395; n++) { s = resolveCommand(s, data, next(s, data, style, salt)).state; low = Math.min(low, now()); }
  return { commands: s.commands, low };
}
// Between floors: a downed fielded hero steps out for the healthiest benched one (carried HP, missing = full).
function arrange(p: Profile): Profile {
  const hp = towerBook(p).hp ?? {}; const alive = (id: string) => (hp[id] ?? 1) > 0;
  const share = (id: string) => { const max = memberDef(lookup, home, p, id)!.maxHp; return Math.min(max, hp[id] ?? max) / max; };
  const bench = p.company.filter(id => !p.party.deployed.includes(id) && alive(id)).sort((a, b) => share(b) - share(a) || p.members[b]!.stars - p.members[a]!.stars);
  const deployed = p.party.deployed.map(id => alive(id) ? id : bench.shift()).filter((id): id is string => !!id);
  while (deployed.length < PARTY_SLOTS && bench.length) deployed.push(bench.shift()!);
  return { ...p, party: { ...p.party, deployed, reserve: p.party.reserve.filter(id => !deployed.includes(id)) } };
}
interface Climb { battles: number; best: number; losses: number[]; firstTry: number; low: number[]; rounds: number[]; restarts: number }
function climb(start: Profile, style: Style, salt: number): Climb {
  let p = structuredClone(start); const out: Climb = { battles: 0, best: 0, losses: towerRules.floors.map(() => 0), firstTry: 0, low: [], rounds: [], restarts: 0 };
  while (towerBook(p).best < towerRules.floors.length && out.battles < CAP) {
    p = arrange(p);
    const floor = towerBook(p).floor; const r = towerStart(p, MAPS, lookup, floor);
    if (r.event.type === 'blocked') {
      if (r.event.reason !== 'downed' && r.event.reason !== 'team') throw new Error(`tower start: ${r.event.reason}`);
      p = towerRestart(p, MAPS).profile; out.restarts++; continue;
    }
    out.battles++;
    const fought = play(r.profile, style, salt + out.battles * 7919);
    const done = towerBattle(r.profile, MAPS, lookup, fought.commands);
    if (done.event.type === 'towerCleared') {
      if (done.event.first && out.losses[floor - 1] === 0) out.firstTry++;
      out.low[floor - 1] = Math.min(out.low[floor - 1] ?? 100, fought.low); out.rounds[floor - 1] = done.event.rounds;
    } else if (done.event.type === 'towerLost') out.losses[floor - 1]!++;
    else throw new Error(`tower battle: ${done.event.type}`);
    p = done.profile; out.best = towerBook(p).best;
  }
  return out;
}

it('a story company that cleared map 4 climbs the Tower of Fate floors 1–10', () => {
  const rows: string[] = []; const floorRows: string[] = []; const lows: number[][] = towerRules.floors.map(() => []);
  const styles: Style[] = full ? ['advisor', 'casual', 'attack'] : ['advisor'];
  for (const pair of pairs.slice(0, full ? pairs.length : 1)) for (let i = 0; i < seeds; i++) for (const replays of full ? [0, 2] : [0]) {
    const seed = 2001 + 37 * i;
    const campaign = simulateCampaign(seed, 'rush', 'advisor', replays, 0, 16, pair, MAPS.filter(m => m.chapter <= 4));
    const p = campaign.profile;
    if (!p.cleared.includes(MAPS.find(m => m.chapter === 4)!.id)) { rows.push(`| ${pair.join(' + ')} | ${seed} | ${replays} | map 4 not cleared | | | | | |`); continue; }
    const team = p.party.deployed.map(id => `${id}★${p.members[id]!.stars}`).join(', ');
    for (const style of styles) {
      const c = climb(p, style, seed);
      rows.push(`| ${pair.join(' + ')} | ${seed} | ${replays} | Lv${levelOf(home, p)} ${team} | ${style} | ${c.best}/10 | ${c.battles} | ${c.firstTry}/10 | ${c.restarts} |`);
      if (style === 'advisor') c.low.forEach((l, f) => lows[f]!.push(Math.round(l)));
      if (style !== 'attack') floorRows.push(`| ${pair.join(' + ')} ${seed} r${replays} ${style} | ${c.losses.join(' ')} | ${c.rounds.map(r => r ?? '–').join(' ')} |`);
      if (!full && style === 'advisor') expect(c.best).toBe(10);
    }
  }
  if (full) {
    mkdirSync('docs/validation/tower', { recursive: true });
    writeFileSync('docs/validation/tower/SIM.md', [
      '# Tower of Fate floors 1–10 simulation (TOWER-1, OD-65)', '',
      `The campaign sim plays maps 1–4 in order (rush route, battle coach) with each OD-59 starter pair and ${seeds} seed(s), straight after the first map-4 clear (0 replays) and after two more map-4 runs (2 replays), so the company holds only story characters and duplicates of its own team. It then climbs the tower with its field team: carried HP per hero through floors 1–5 and 6–10, a downed hero swapped for the healthiest benched one between floors, the segment started over when nobody can stand, no potions, fatigue or auto. A loss sends the climb back to the segment's first floor. Cap ${CAP} battles. Regenerate with \`SIM_REPORT=1 npx vitest run tests/tower-sim.test.ts\`.`, '',
      '| Starter pair | Seed | Map-4 replays | Team after map 4 | Style | Best floor | Battles | First-try clears | Segment restarts |',
      '|---|---:|---:|---|---|---:|---:|---:|---:|', ...rows, '',
      '## Coached climbs per floor', '',
      'Losses on each floor 1→10, then the winning battle\'s rounds (r = map-4 replays before the climb).', '',
      '| Climb | Losses per floor | Rounds per floor |', '|---|---|---|', ...floorRows, '',
      '## Lowest team HP % during the winning battle (advisor, median over climbs)', '',
      '| Floor | ' + towerRules.floors.map((_, i) => i + 1).join(' | ') + ' |', '|---|' + towerRules.floors.map(() => '---:').join('|') + '|',
      '| Lowest HP % | ' + lows.map(l => { const s = [...l].sort((a, b) => a - b); return s.length ? String(s[Math.floor(s.length / 2)]) : '–'; }).join(' | ') + ' |', '',
    ].join('\n'));
  }
}, full ? 3_600_000 : 600_000);

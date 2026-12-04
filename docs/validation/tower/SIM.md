# Tower of Fate floors 1–10 simulation (TOWER-1, OD-65)

The campaign sim plays maps 1–4 in order (rush route, battle coach, no replays) with each OD-59 starter pair and 2 seed(s), straight after the first map-4 clear (0 replays) and after two more map-4 runs (2 replays), so the company holds only story characters and duplicates of its own team. It then climbs the tower with its field team: carried HP per hero through floors 1–5 and 6–10, a downed hero swapped for the healthiest benched one between floors, the segment started over when nobody can stand, no potions, fatigue or auto. A loss sends the climb back to the segment's first floor. Cap 40 battles. Regenerate with `SIM_REPORT=1 npx vitest run tests/tower-sim.test.ts`.

| Starter pair | Seed | Map-4 replays | Team after map 4 | Style | Best floor | Battles | First-try clears | Segment restarts |
|---|---:|---:|---|---|---:|---:|---:|---:|
| lio + brann | 2001 | 0 | Lv13 guardian★3, tracer★2, lio★2, healer★2, weaver★1 | advisor | 10/10 | 10 | 10/10 | 0 |
| lio + brann | 2001 | 0 | Lv13 guardian★3, tracer★2, lio★2, healer★2, weaver★1 | casual | 10/10 | 10 | 10/10 | 0 |
| lio + brann | 2001 | 0 | Lv13 guardian★3, tracer★2, lio★2, healer★2, weaver★1 | attack | 3/10 | 40 | 3/10 | 0 |
| lio + brann | 2001 | 2 | Lv16 guardian★3, tracer★3, lio★3, healer★2, weaver★2 | advisor | 10/10 | 10 | 10/10 | 0 |
| lio + brann | 2001 | 2 | Lv16 guardian★3, tracer★3, lio★3, healer★2, weaver★2 | casual | 10/10 | 10 | 10/10 | 0 |
| lio + brann | 2001 | 2 | Lv16 guardian★3, tracer★3, lio★3, healer★2, weaver★2 | attack | 9/10 | 40 | 9/10 | 0 |
| lio + brann | 2038 | 0 | Lv13 guardian★3, tracer★3, lio★2, healer★2, weaver★1 | advisor | 10/10 | 10 | 10/10 | 0 |
| lio + brann | 2038 | 0 | Lv13 guardian★3, tracer★3, lio★2, healer★2, weaver★1 | casual | 10/10 | 10 | 10/10 | 0 |
| lio + brann | 2038 | 0 | Lv13 guardian★3, tracer★3, lio★2, healer★2, weaver★1 | attack | 3/10 | 40 | 3/10 | 0 |
| lio + brann | 2038 | 2 | Lv16 guardian★3, tracer★4, lio★3, healer★3, weaver★1 | advisor | 10/10 | 10 | 10/10 | 0 |
| lio + brann | 2038 | 2 | Lv16 guardian★3, tracer★4, lio★3, healer★3, weaver★1 | casual | 10/10 | 10 | 10/10 | 0 |
| lio + brann | 2038 | 2 | Lv16 guardian★3, tracer★4, lio★3, healer★3, weaver★1 | attack | 4/10 | 40 | 4/10 | 0 |
| lio + sefa | 2001 | 0 | Lv13 guardian★3, tracer★2, lio★2, healer★2, weaver★1 | advisor | 10/10 | 10 | 10/10 | 0 |
| lio + sefa | 2001 | 0 | Lv13 guardian★3, tracer★2, lio★2, healer★2, weaver★1 | casual | 10/10 | 10 | 10/10 | 0 |
| lio + sefa | 2001 | 0 | Lv13 guardian★3, tracer★2, lio★2, healer★2, weaver★1 | attack | 3/10 | 40 | 3/10 | 0 |
| lio + sefa | 2001 | 2 | Lv16 guardian★3, tracer★3, lio★3, healer★2, weaver★2 | advisor | 10/10 | 10 | 10/10 | 0 |
| lio + sefa | 2001 | 2 | Lv16 guardian★3, tracer★3, lio★3, healer★2, weaver★2 | casual | 10/10 | 10 | 10/10 | 0 |
| lio + sefa | 2001 | 2 | Lv16 guardian★3, tracer★3, lio★3, healer★2, weaver★2 | attack | 10/10 | 15 | 9/10 | 0 |
| lio + sefa | 2038 | 0 | Lv13 guardian★3, tracer★3, lio★2, healer★2, weaver★1 | advisor | 10/10 | 10 | 10/10 | 0 |
| lio + sefa | 2038 | 0 | Lv13 guardian★3, tracer★3, lio★2, healer★2, weaver★1 | casual | 10/10 | 10 | 10/10 | 0 |
| lio + sefa | 2038 | 0 | Lv13 guardian★3, tracer★3, lio★2, healer★2, weaver★1 | attack | 3/10 | 40 | 3/10 | 0 |
| lio + sefa | 2038 | 2 | Lv16 guardian★3, tracer★4, lio★3, healer★3, weaver★1 | advisor | 10/10 | 10 | 10/10 | 0 |
| lio + sefa | 2038 | 2 | Lv16 guardian★3, tracer★4, lio★3, healer★3, weaver★1 | casual | 10/10 | 10 | 10/10 | 0 |
| lio + sefa | 2038 | 2 | Lv16 guardian★3, tracer★4, lio★3, healer★3, weaver★1 | attack | 4/10 | 40 | 4/10 | 0 |
| toma + brann | 2001 | 0 | Lv13 guardian★3, tracer★2, healer★2, brann★2, weaver★1 | advisor | 10/10 | 10 | 10/10 | 0 |
| toma + brann | 2001 | 0 | Lv13 guardian★3, tracer★2, healer★2, brann★2, weaver★1 | casual | 9/10 | 40 | 7/10 | 0 |
| toma + brann | 2001 | 0 | Lv13 guardian★3, tracer★2, healer★2, brann★2, weaver★1 | attack | 3/10 | 40 | 2/10 | 0 |
| toma + brann | 2001 | 2 | Lv16 guardian★3, tracer★3, healer★3, brann★3, weaver★2 | advisor | 10/10 | 10 | 10/10 | 0 |
| toma + brann | 2001 | 2 | Lv16 guardian★3, tracer★3, healer★3, brann★3, weaver★2 | casual | 10/10 | 10 | 10/10 | 0 |
| toma + brann | 2001 | 2 | Lv16 guardian★3, tracer★3, healer★3, brann★3, weaver★2 | attack | 4/10 | 40 | 4/10 | 0 |
| toma + brann | 2038 | 0 | Lv13 guardian★3, tracer★3, healer★1, brann★2, weaver★2 | advisor | 10/10 | 10 | 10/10 | 0 |
| toma + brann | 2038 | 0 | Lv13 guardian★3, tracer★3, healer★1, brann★2, weaver★2 | casual | 4/10 | 40 | 4/10 | 0 |
| toma + brann | 2038 | 0 | Lv13 guardian★3, tracer★3, healer★1, brann★2, weaver★2 | attack | 3/10 | 40 | 2/10 | 0 |
| toma + brann | 2038 | 2 | Lv16 guardian★4, tracer★3, healer★3, brann★2, weaver★2 | advisor | 10/10 | 10 | 10/10 | 0 |
| toma + brann | 2038 | 2 | Lv16 guardian★4, tracer★3, healer★3, brann★2, weaver★2 | casual | 10/10 | 10 | 10/10 | 0 |
| toma + brann | 2038 | 2 | Lv16 guardian★4, tracer★3, healer★3, brann★2, weaver★2 | attack | 3/10 | 40 | 3/10 | 0 |
| toma + sefa | 2001 | 0 | Lv13 guardian★3, tracer★2, healer★2, sefa★1, weaver★1 | advisor | 10/10 | 25 | 9/10 | 0 |
| toma + sefa | 2001 | 0 | Lv13 guardian★3, tracer★2, healer★2, sefa★1, weaver★1 | casual | 7/10 | 40 | 6/10 | 0 |
| toma + sefa | 2001 | 0 | Lv13 guardian★3, tracer★2, healer★2, sefa★1, weaver★1 | attack | 3/10 | 40 | 2/10 | 0 |
| toma + sefa | 2001 | 2 | Lv16 guardian★3, tracer★3, healer★3, sefa★1, weaver★1 | advisor | 10/10 | 10 | 10/10 | 0 |
| toma + sefa | 2001 | 2 | Lv16 guardian★3, tracer★3, healer★3, sefa★1, weaver★1 | casual | 10/10 | 10 | 10/10 | 0 |
| toma + sefa | 2001 | 2 | Lv16 guardian★3, tracer★3, healer★3, sefa★1, weaver★1 | attack | 4/10 | 40 | 4/10 | 0 |
| toma + sefa | 2038 | 0 | Lv13 guardian★3, tracer★3, healer★1, sefa★2, weaver★1 | advisor | 9/10 | 40 | 9/10 | 0 |
| toma + sefa | 2038 | 0 | Lv13 guardian★3, tracer★3, healer★1, sefa★2, weaver★1 | casual | 8/10 | 40 | 6/10 | 0 |
| toma + sefa | 2038 | 0 | Lv13 guardian★3, tracer★3, healer★1, sefa★2, weaver★1 | attack | 3/10 | 40 | 2/10 | 0 |
| toma + sefa | 2038 | 2 | Lv16 guardian★4, tracer★4, healer★2, sefa★2, weaver★2 | advisor | 10/10 | 10 | 10/10 | 0 |
| toma + sefa | 2038 | 2 | Lv16 guardian★4, tracer★4, healer★2, sefa★2, weaver★2 | casual | 10/10 | 10 | 10/10 | 0 |
| toma + sefa | 2038 | 2 | Lv16 guardian★4, tracer★4, healer★2, sefa★2, weaver★2 | attack | 4/10 | 40 | 4/10 | 0 |

## Coached climbs per floor

Losses on each floor 1→10, then the winning battle's rounds (r = map-4 replays before the climb).

| Climb | Losses per floor | Rounds per floor |
|---|---|---|
| lio + brann 2001 r0 advisor | 0 0 0 0 0 0 0 0 0 0 | 4 6 6 8 10 5 6 7 6 13 |
| lio + brann 2001 r0 casual | 0 0 0 0 0 0 0 0 0 0 | 6 4 6 8 10 5 9 10 8 16 |
| lio + brann 2001 r2 advisor | 0 0 0 0 0 0 0 0 0 0 | 4 4 5 7 8 4 6 6 5 14 |
| lio + brann 2001 r2 casual | 0 0 0 0 0 0 0 0 0 0 | 5 4 6 7 8 4 6 7 4 12 |
| lio + brann 2038 r0 advisor | 0 0 0 0 0 0 0 0 0 0 | 4 6 6 8 11 5 7 8 7 16 |
| lio + brann 2038 r0 casual | 0 0 0 0 0 0 0 0 0 0 | 4 6 6 8 12 5 8 9 6 15 |
| lio + brann 2038 r2 advisor | 0 0 0 0 0 0 0 0 0 0 | 4 4 5 6 8 4 6 6 4 14 |
| lio + brann 2038 r2 casual | 0 0 0 0 0 0 0 0 0 0 | 4 4 5 6 9 3 6 8 4 13 |
| lio + sefa 2001 r0 advisor | 0 0 0 0 0 0 0 0 0 0 | 4 6 6 8 10 5 6 7 6 14 |
| lio + sefa 2001 r0 casual | 0 0 0 0 0 0 0 0 0 0 | 6 4 6 8 10 5 9 10 8 16 |
| lio + sefa 2001 r2 advisor | 0 0 0 0 0 0 0 0 0 0 | 4 4 5 7 8 4 6 6 5 14 |
| lio + sefa 2001 r2 casual | 0 0 0 0 0 0 0 0 0 0 | 5 4 6 7 8 4 6 7 4 12 |
| lio + sefa 2038 r0 advisor | 0 0 0 0 0 0 0 0 0 0 | 4 6 6 8 11 5 7 8 7 16 |
| lio + sefa 2038 r0 casual | 0 0 0 0 0 0 0 0 0 0 | 4 6 6 8 12 5 8 9 6 15 |
| lio + sefa 2038 r2 advisor | 0 0 0 0 0 0 0 0 0 0 | 4 4 5 6 8 4 6 6 4 14 |
| lio + sefa 2038 r2 casual | 0 0 0 0 0 0 0 0 0 0 | 4 4 5 6 9 3 6 8 4 13 |
| toma + brann 2001 r0 advisor | 0 0 0 0 0 0 0 0 0 0 | 4 6 6 9 11 5 7 8 5 15 |
| toma + brann 2001 r0 casual | 0 0 0 0 2 0 0 5 1 1 | 5 5 5 8 18 3 8 7 7 |
| toma + brann 2001 r2 advisor | 0 0 0 0 0 0 0 0 0 0 | 3 4 5 7 8 4 6 6 5 12 |
| toma + brann 2001 r2 casual | 0 0 0 0 0 0 0 0 0 0 | 5 4 6 6 9 4 5 7 5 12 |
| toma + brann 2038 r0 advisor | 0 0 0 0 0 0 0 0 0 0 | 4 6 6 9 11 5 6 8 5 16 |
| toma + brann 2038 r0 casual | 0 0 0 3 5 0 0 0 0 0 | 5 6 8 7 |
| toma + brann 2038 r2 advisor | 0 0 0 0 0 0 0 0 0 0 | 3 4 5 6 8 4 6 5 4 12 |
| toma + brann 2038 r2 casual | 0 0 0 0 0 0 0 0 0 0 | 3 4 5 6 10 3 6 8 4 12 |
| toma + sefa 2001 r0 advisor | 0 0 0 0 0 0 0 0 0 3 | 4 4 6 7 10 5 8 8 7 13 |
| toma + sefa 2001 r0 casual | 0 0 0 0 3 0 3 4 0 0 | 6 6 6 14 13 4 9 |
| toma + sefa 2001 r2 advisor | 0 0 0 0 0 0 0 0 0 0 | 3 4 5 6 8 4 5 5 5 11 |
| toma + sefa 2001 r2 casual | 0 0 0 0 0 0 0 0 0 0 | 4 4 5 6 7 3 8 7 3 12 |
| toma + sefa 2038 r0 advisor | 0 0 0 0 0 0 10 0 1 2 | 4 6 6 8 10 5 5 8 5 |
| toma + sefa 2038 r0 casual | 0 0 1 2 2 0 1 2 1 0 | 5 7 6 9 15 5 9 9 |
| toma + sefa 2038 r2 advisor | 0 0 0 0 0 0 0 0 0 0 | 3 3 5 5 6 4 5 5 4 10 |
| toma + sefa 2038 r2 casual | 0 0 0 0 0 0 0 0 0 0 | 4 4 4 7 7 3 6 6 5 12 |

## Lowest team HP % during the winning battle (advisor, median over climbs)

| Floor | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Lowest HP % | 97 | 90 | 92 | 85 | 84 | 94 | 91 | 87 | 88 | 88 |

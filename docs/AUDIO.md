# Background music

**Source.** The owner supplied six tracks from Asterveil: Rise Beyond on 2026-10-16 ("ให้นำเพลงจากเกม Asterveil-rise-beyond มาใช้ได้เลย") by uploading them to the session. They were not copied from that repository.

**Encoding.** Each track was re-encoded for the web with ffmpeg:
- loudness normalised (loudnorm I −18 LUFS, TP −1.5);
- 44.1 kHz stereo MP3 at 96 kbps;
- metadata stripped.

Each file is about 2.1 MB, 13 MB in total. A track is fetched only when it first plays (`preload = none`).

| File | Original | Used for |
|---|---|---|
| `bgm_camp.mp3` | music_camp_01 | Title screen and the prologue (owner) |
| `bgm_archway.mp3` | Sunlight_Through_the_Archway | Commander creation and Vargoth's retreat at dawn (Claude's choice: calm and close to the camp theme) |
| `bgm_ruins.mp3` | music_ruins_01 | Lobby (owner) |
| `bgm_meadow.mp3` | music_meadow_01 | Exploration map (owner) |
| `bgm_battle.mp3` | music_battle_normal_01 | Battles (owner) |
| `bgm_boss.mp3` | Drakes_Hollow | The boss and the mini-boss (owner: boss) |

**Player.** `src/platform/music.ts`:
- Tracks loop and crossfade over 0.7 s.
- Playback starts on the first pointer or key press, as browsers require.
- Music pauses while the page is hidden and resumes when it returns.
- Mute and volume are stored in `asterveil.fateweave.audio.v1`.
- **Controls (2026-10-19):** music/effects toggles, percentage readouts and separate volume sliders in the ตั้งค่า tab of map/battle information, plus a music toggle in the lobby header. Home has no audio panel.

**Testing.** Chromium checks the track choice (`data-music`), the controls, the stored preference and that every file is served. Whether sound is actually heard, and iOS Safari behaviour, need a real device.

# Sound effects

**Engine.** `src/platform/sfx.ts` plays recorded CC0 clips for every battle cue, the button click, the forge clang and coin/claim/door/potion, through one Web Audio output (2026-12-02: the owner asked to replace the small synth chirps with real game sounds). Each recorded cue keeps its synth recipe while its clip is loading or if loading fails. Still synthesized: the bard/dancer `rhythmLead`/`rhythmHit` notes, the `victory`/`defeat` jingles and the map/lobby cues not listed below (no CC0 match yet).
- Sounds start after the first gesture, are skipped while the page is hidden, and the same sound within 40 ms is dropped.
- Recovery (2026-10-18): every later pointer/key gesture can resume a suspended or interrupted Web Audio context; returning to the page or enabling effects retries too. Closed contexts are recreated. Safari's optional Audio Session API is set to `playback` to match music; unsupported/rejected API access falls back to gesture recovery. Mute/volume preferences are preserved, and missed effects are never replayed in a burst.
- Mute and volume are stored in `asterveil.fateweave.sfx.v1`, separate from the music.
- Map and battle information separate คำแนะนำ and ตั้งค่า; battle also has บันทึก. Audio preferences synchronize between map and battle. Controls never spend a turn or change the game save; dialog-closing touch protection is retained.
- No sound-test button is exposed (owner request, 2026-10-19). The underlying preview/recovery helpers remain covered by unit tests; physical iPhone output is still unverified.

| Where | Sounds |
|---|---|
| Buttons | `click` on every enabled button (the D-pad steps instead) |
| Map | `step`, `bump` (wall/stone/pit/seal), `encounter`, `chest`/`chestRare`, `rest`, `heal` (revive), `potion`, `rune`/`runeReset`/`door`, `lever` (+`door` when solved), `push`, `secret`, `herb`, `open` (event tile), `victory` (goal) |
| Battle (per actor turn, from its events) | `bladeSwing` (blade windup), `bladeHit` (blade HP damage), `steelBlock` (fully absorbed physical hit), `hit` (other physical attacks), `zap` (energy), `heavyHit` (execute/finisher/backstab HP damage; synth `crit` fallback), `miss` (dodge/evade), `guard`, `barrier`, `heal`, `buff`, `debuff`, `cancel`, `down`, then `victory`/`defeat` |
| Lobby | `coin` (hire, market, refresh), `upgrade`, `anvil` (forge, salvage, smelt), `potion` (brew), `claim`, `buff` (talent), `equip` (wearing gear, camp and map bag) |

**Testing.** `tests/browser/fixtures/sample-probe.ts` ties every started Web Audio buffer to the WAV it was decoded from; the map, battle-outcome, bard and camp tests use it to prove the recorded file started (and that nothing starts while effects are muted). `<html data-sfx>` reports the last cue family, including `swing`, `hit` and `crit` for the blade samples. The Chromium battle test checks that the native audio context resumes and starts the recorded blade impact and the recorded Arcane Bolt `zap`; a presentation test checks that Execute starts the 420 ms heavy WAV and not the normal impact. Audible output and iOS Safari behaviour still need a real device.

## Recorded blade cues

The [Fantasy Ambient Pack review](FANTASY_AMBIENT_REVIEW_TH.md) records the owner's CC0 confirmation. The source files below come from `MAGIC WEPONES/Weapons/` in the first ZIP. Runtime clips in `src/platform/blade-samples/` are 32 kHz mono PCM with trimmed tails, fades and reduced gain.

| Cue | Source WAV | Runtime length |
| --- | --- | ---: |
| `bladeSwing` | `0009_combat_sword_swing_d.wav` | 140 ms |
| `bladeHit` | `0009_combat_sword_hit_flesh_c.wav` | 260 ms |
| `steelBlock` | `0009_combat_block_shield_c.wav` | 300 ms |
| `heavyHit` | `0009_combat_sword_hit_flesh_a.wav` (high-passed at 90 Hz) layered with `0009_combat_punch_hit_e.wav` (low-passed at 420 Hz) | 420 ms |

`heavyHit` (2026-12-02) gives Execute, Finisher and Backstab a heavier contact than an ordinary blade hit: about 6 dB louder (−20 dB mean, −6.9 dBFS peak vs −25.9/−10.5 for `bladeHit`) with a low thump the normal impact lacks. It plays once at the same contact time the synth `crit` used, only when the attacker's hit takes HP; dodges, full blocks and cancels keep their own cues. Owner comparison clips (390 px, default 70% effects, with and without the battle BGM at the default 60%) are outside the repository in `blade-clip-preview/Asterveil-Recorded-SFX-*.mp4`; their audio is tapped from the game's Web Audio output on the audio thread (AudioWorklet), because MediaRecorder dropped stretches of sound in earlier captures.

## Recorded cues (2026-12-02)

Runtime clips in `src/platform/sfx-samples/` (32 kHz mono, trimmed so the attack starts at the cue time, faded, peak-levelled; impacts sit near the blade impact's −25 dB mean). Sources: `incoming/SFX-INTAKE-001/` (CC0, see its README) and the owner-confirmed CC0 Fantasy Ambient Pack (`Weapons/` = `MAGIC WEPONES/Weapons/`).

| Cue | Source | Cut |
| --- | --- | --- |
| `click` | intake `ui/click.wav` | 0–120 ms |
| `swing` (foe/non-blade windup) | intake `battle/swing.wav` | 0–140 ms |
| `charge` (cast/support windup) | intake `magic/spell-cast.wav` | 100–500 ms |
| `orbRelease` | `Weapons/0009_combat_staff_swing_e.wav` | 0–180 ms |
| `arrowRelease` | `Weapons/0009_combat_bow_fire_d.wav` | 0–300 ms |
| `flaskRelease` | SFX-INTAKE-002 `battle/flask-release.wav` (stick whoosh + bottle clink) | see below |
| `hit` (unlisted foes and other physical hits) | `Weapons/Impacto generico_001.wav` | 0–300 ms |
| `bluntHit` | `Weapons/0009_combat_punch_hit_d.wav` | 0–220 ms |
| `zap` | SFX-INTAKE-002 `battle/zap.wav` (spell impact + vortex swirl) | see below |
| `guard` | `Weapons/0009_combat_block_sword_d.wav` | 0–260 ms |
| `barrier` | intake `magic/barrier.wav` | 0–700 ms |
| `heal` | intake `magic/heal-impact.wav` | 0–850 ms |
| `buff` | intake `magic/blessing.wav` | 550–1250 ms |
| `debuff` | intake `magic/dark-curse.wav` | 1100–1850 ms |
| `miss` | `Weapons/0009_combat_dagger_swing_c.wav` | 0–280 ms |
| `down` | `Battle/Body Fall Heavy 5.wav` | 620–1400 ms |
| `cancel` | intake `magic/teleport-out.wav` | 0–400 ms |
| `clang` | intake `battle/clang.wav` | 0–500 ms |
| `coin` / `claim` / `door` / `potion` | intake `ui/coin`, `ui/claim`, `world/door`, `world/potion` | 280 / 840 / 700 / 300 ms |

## Foe voices and hits (2026-12-02)

The owner asked for enemy sounds too ("เสียงของศัตรูด้วยนะ"). `foeFamily()` in `combat-effects.ts` sorts each foe by artwork into five families. On a foe turn the family voice plays from the stage start and is not cut at contact; it rings into the hit (a stage cancel or skip still stops it). The family hit plays only when that foe's own attack takes HP. Full blocks, dodges, guards and cancels keep their outcome cues, and foes outside the list keep the generic `swing`/`hit`/`charge`/`zap`. Clips are in `src/platform/sfx-samples/foe/`, sourced from the Fantasy Ambient Pack `monsters_creatures_sfx_1_wav/` and `Weapons/` folders (CC0, owner-confirmed). Voices sit about 4 dB under the hits.

| Family | Foes (art) | Voice source (cut) | Hit source (cut) |
| --- | --- | --- | --- |
| soldier | raider, hunter, matriarch, valdrakk, morvane, vargoth_guard | `Orc/0014_monster_orc_vocal_a` (0–400 ms) | `Weapons/0009_combat_sword_hit_flesh_b` (0–280 ms) |
| brute | brute, captain, kragmor, juggernaut, mine_overseer, possessed_worker | `Minotaur/0014_monster_minotaur_vocal_a` (0–450 ms) | `Minotaur/0014_monster_minotaur_punch` (100–420 ms) |
| stone | golem, ore_golem, sentinel, crystal_giant, crystal_fragment, shard_crawler | `Earth Elemental/0014_monster_elemental_earth_vocal_a` (0–450 ms) | `Giant/0014_monster_giant_attack_a` (100–520 ms) |
| beast | tusker, stalker, ruin_bat, crystal_bat, thorn_beetle, stone_crab, crystal_eater, shadow_serpent, dew_slime | `Troll/0014_monster_troll_vocal_b` (0–450 ms) | `Ghoul/0014_monster_ghoul_claw` (50–310 ms) |
| spirit | sprite, mycon, riftweaver, rift_channeler, rift_wisp, mist_wisp, spore_puff, ember_slime, tide_slime, water_spirit, weeping_siren, mirror_shade | `Ghost/0014_monster_ghost_vocal_a` (0–500 ms) | `Ghost/0014_monster_ghost_attack_a` (80–520 ms) |

### Boss voices and hits

The owner asked for boss sounds as well ("ทำเสียงบอสด้วยเลย"). A foe with `boss: true` keeps its family, but roars by body type and hits with its family hit layered with a low boss thump (`Demon/Enemy_WormBoss_Generic_Damage`, 120–620 ms, low-passed at 260 Hz). The boss hits are about as loud as Execute's `heavyHit` (mean ≈ −21 dB), and the roars sit about 3 dB above the normal foe voices. Bosses today: soldier Matriarch, Valdrakk, Morvane; brute Captain, Kragmor; stone Sentinel, Veil Golem, Crystal Giant; beast Shadow Serpent; spirit Water Spirit.

| Boss roar | Used by | Source (cut) |
| --- | --- | --- |
| `bossVoiceDemon` | soldier, brute, beast bosses | `Demon/0014_monster_demon_vocal_a` (0–620 ms) |
| `bossVoiceStone` | stone bosses | `Giant/Enemy_Walker_Rock_Grunts_01` (0–650 ms) |
| `bossVoiceSpirit` | spirit bosses | `Ghost/0014_monster_ghost_vocal_b` (0–520 ms, lowered to 0.8× speed) |

## SFX-INTAKE-002 cues (2026-12-02)

The last synth cues now play CC0 clips from [SFX-INTAKE-002](../incoming/SFX-INTAKE-002/README.md) (sources, CC0 evidence and cuts are in that README; files are copied bit-for-bit as 32 kHz mono PCM, metadata stripped). Each keeps its synth recipe as the loading/failure fallback and as its `data-sfx` name. Levels are the intake's: battle and camp −25 dB mean, map −30 dB mean, `equip` −28 dB.

| Cue | Runtime file | Chosen | Why |
| --- | --- | --- | --- |
| `rhythmLead` / `rhythmHit` | `rhythm-lead.wav` / `rhythm-hit.wav` | main | a lyre pluck fits Lio better than the jingle pizzicato; the drum hit is the cleaner of two cuts |
| `victory` / `defeat` | `victory.wav` / `defeat.wav` | main | rising / falling plucked phrases |
| `flaskRelease` | `flask-release.wav` | main (replaces the punch whoosh) | the bottle clink says “flask” where the old whoosh did not |
| `zap` | `zap.wav` | main (replaces lightning) | an arcane impact with a magic swirl, as asked; lightning read as electricity |
| `cancel`, `buff`, `debuff` | unchanged | existing | the new options (spell vanish, healing impact, a curse from the same family) were not clearer; `buff` would blur with `heal` |
| `step`, `bump`, `encounter`, `chest`, `chestRare`, `rest`, `rune`, `lever`, `push`, `secret`, `herb`, `open`, `close` | `world/*.wav` | main | each main clip is the literal event (grass step, mining knock, wooden chest, stone slide, leaves, book open/close) |
| `runeReset` | `world/rune-reset.wav` | **alt** | a latch plus a vanish reads as “the mechanism resets”; the main portal-close alone sounded like success |
| `upgrade`, `anvil` | `camp/*.wav` | main | plucked rise; a single hammer on steel |
| `equip` (new) | `camp/equip.wav` | main | cloth and belt buckle; equipping no longer borrows the battle `guard` clang (its own synth fallback too) |

`step-stone` is not used: maps only carry zone names (`meadow`, `sanctum`, `mine-tunnels`…), not a surface type, so guessing stone floors from names would not be reliable. Every step plays the grass `step`. Choices were made from the README descriptions, cut ranges and measured levels, not from listening; the owner's listen decides. Clip for the owner (390 px, music at the default 60% mixed from the game's own logged track positions and fades, effects at 70%): `blade-clip-preview/Asterveil-SFX-Intake2-BGM60.mp4` (map step/chest/wall/secret, rare chest, Lio's strum, a won battle with Arcane Bolt, camp equip and salvage).

## คลังเสียงที่ตรวจรับ

[ชุด SFX-INTAKE-001](../incoming/SFX-INTAKE-001/README.md) มีเสียง CC0 21 ไฟล์ พร้อมแหล่งที่มาและชื่อเหตุการณ์สำหรับทดลองผูกในเกม

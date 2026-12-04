import { PET_IDS, type PetBlessing, type PetKind } from '../core/world/types';

// PET-3: ART-PET-002 (owner approved the six identities 2026-11-28). `pets.webp` is a lossless 4×6 atlas (rows in
// `PET_IDS` order; columns idle_a, idle_b, assist, happy; 256 px frames, feet at y=240); `pet_portraits.webp` a 3×2
// sheet of painted busts. Both are drawn as CSS sprites (the HUD stays DOM-native). The sheets load when a pet is shown.
export type PetPose = 'idle' | 'assist' | 'happy';
const COLUMN = { idle: 0, assist: 2, happy: 3 } as const;
export const PET_SHEET_URL = `${import.meta.env.BASE_URL}assets/pets/pets.webp?v=f45edee8`;
export const PET_PORTRAIT_URL = `${import.meta.env.BASE_URL}assets/pets/pet_portraits.webp?v=1ef6336d`;

export const petRow = (kind: PetKind): number => PET_IDS.indexOf(kind);
// One pet sprite. `idle` blinks between idle_a and idle_b (CSS, still under reduced motion); the size comes from `--pet-size`.
export const petSprite = (kind: PetKind, pose: PetPose = 'idle', cls = ''): string =>
  `<span class="pet-sprite${cls ? ` ${cls}` : ''}" data-pet="${kind}" data-pose="${pose}" style="--r:${petRow(kind)};--c:${COLUMN[pose]};--sheet:url(${PET_SHEET_URL})" aria-hidden="true"></span>`;
export const petPortrait = (kind: PetKind, cls = ''): string => {
  const i = petRow(kind);
  return `<span class="pet-portrait${cls ? ` ${cls}` : ''}" data-pet="${kind}" style="--pc:${i % 3};--pr:${Math.floor(i / 3)};--sheet:url(${PET_PORTRAIT_URL})" aria-hidden="true"></span>`;
};

// PET-3c: ART-PET-003 (owner chose the R1 gold egg 2026-11-28). `pets_walk.webp` 4×6 (same rows; walk_a…d loops), `egg.webp`
// 1792×512 (row 1: idle, wobble_l, wobble_r, crack_1–3, open; row 2: six 128 px shards then three 256 px flash beats),
// `pet_den.webp` 512×256 (empty, egg waiting) and `pet_blessing_icons.webp` 768×128 (blessing order below).
const asset = (name: string, v: string): string => `${import.meta.env.BASE_URL}assets/pets/${name}.webp?v=${v}`;
export const PET_WALK_URL = asset('pets_walk', 'fe816f87'), PET_EGG_URL = asset('egg', '834254bb'), PET_DEN_URL = asset('pet_den', '353b08ef'), PET_ICON_URL = asset('pet_blessing_icons', 'a0c7dcac');
export const BLESSING_ORDER: readonly PetBlessing[] = ['luck', 'forage', 'farsight', 'ward', 'lantern', 'renewal'];
// The follower on the map: the still idle pose plus the walk loop, which `.walking` shows while the leader is stepping.
export const petFollowerSprite = (kind: PetKind): string =>
  `${petSprite(kind, 'idle', 'follow-idle')}<span class="pet-sprite follow-walk" data-pet="${kind}" style="--r:${petRow(kind)};--wsheet:url(${PET_WALK_URL})" aria-hidden="true"></span>`;
export const blessingIcon = (kind: PetBlessing, cls = ''): string =>
  `<span class="blessing-icon${cls ? ` ${cls}` : ''}" data-blessing="${kind}" style="--bi:${BLESSING_ORDER.indexOf(kind)};--isheet:url(${PET_ICON_URL})" aria-hidden="true"></span>`;

// PET-HOME H2: ART-PET-HOME-001 (owner 2026-12-03 “รับทั้งชุด แล้วนำเข้าเกมแทนห้องที่วาดด้วย CSS เลย”). Lossless WebP from
// incoming/ART-PET-HOME-001: the 780×1688 room plate (2× of 390×844) and starter props (centre/bottom anchors). They load
// only when the home opens.
const home = (name: string, v: string): string => `${import.meta.env.BASE_URL}assets/pets/home/${name}.webp?v=${v}`;
export const HOME_ART = {
  room: home('room_bg', 'a503b846'), nestEmpty: home('nest_empty', 'f564962f'), nestEgg: home('nest_egg', '32f21edf'),
  table: home('table_fruit', 'd047ca78'), bench: home('bench', '37276b64'), rugA: home('rug_a', '3a612d7e'), rugB: home('rug_b', 'b9872e11'),
} as const;
// ART-PET-HOME-003 (owner 2026-12-04): ten more shop pieces (canvas w cells × 128 px, bottom-centre anchor) and the HUD icons
// (128 × 128), lossless WebP.
export const HOME_FURNITURE_003 = {
  bookshelf_low: home('bookshelf_low', 'a4fb8e87'), lamp_floor: home('lamp_floor', '1f86f820'), plant_pot: home('plant_pot', 'ec34dd49'),
  tree_big: home('tree_big', '355d026b'), chest: home('chest', '3ecec4e7'), toy_box: home('toy_box', 'c2d752d2'),
  climbing_post: home('climbing_post', 'e3e62487'), fireplace: home('fireplace', 'ee9f4b61'), rug_moon: home('rug_moon', 'f4d0562a'),
  cushion_round: home('cushion_round', '5198d10b'),
} as const;
export const HOME_ICONS = {
  egg: home('hud_egg', '8b8b28ed'), bowl: home('hud_bowl', 'f379a23c'), status: home('hud_status', '127d268c'), play: home('hud_play', '97b1913b'),
  chair: home('hud_chair', 'd0693537'), shop: home('icon_shop', '42a0f0dd'),
} as const;
// ART-PET-HOME-004 (dusk/mint/rose repaints of the wooden room) and 005 (five themed rooms), owner 2026-12-04 “นำเข้าเกมเลย”:
// one 780×1688 lossless plate per backdrop, loaded only when that backdrop is shown, plus a 128 px swatch of its wall for the list.
const plate = (id: string, room: string, swatch: string) => [id, { room: home(`room_${id}`, room), swatch: home(`swatch_${id}`, swatch) }] as const;
export const HOME_BACKDROP_ART: Readonly<Record<string, { room: string; swatch: string }>> = Object.fromEntries([
  ['warm', { room: HOME_ART.room, swatch: home('swatch_warm', '034c5fa0') }],
  plate('dusk', '1e78352f', '2fdb5fe3'), plate('mint', '463bc1b7', '85a31727'), plate('rose', 'ca12f3ca', 'f25dcd8c'),
  plate('tent', '3306aa1d', '736f1757'), plate('crystal', '7645159e', '478b5a65'), plate('treehouse', '7dc94602', 'e047d2cd'),
  plate('moonlake', '00bd6622', '3caa5afa'), plate('starlight', '2d455acb', 'b01ef5fb'),
]);

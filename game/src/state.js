// state.js — seeded RNG and the whole run state in one plain object.

import { starterDeck } from './cards.js';
import { generateMap } from './map-gen.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function newRun(seed) {
  const rng = mulberry32(seed);
  return {
    seed, rng,
    screen: 'title', // title | map | combat | reward | shop | rest | event | end
    overlay: null,   // null | deck | pause | help
    hp: 72, maxHp: 72, gold: 99,
    deck: starterDeck(),
    relics: [], potions: ['brine'],
    map: generateMap(rng),
    floor: 0, nodeIndex: 0, path: [{ f: 0, i: 0 }],
    combat: null, reward: null, shop: null, event: null, restMode: null,
    selectedTarget: 0, banner: '', bannerKey: 0,
    floaters: [], log: [],
    stats: { floors: 0, cardsPlayed: 0, damageDealt: 0, damageTaken: 0, goldEarned: 0, kills: 0, turns: 0 },
    muted: false, won: false, message: '',
  };
}

export function hasRelic(S, id) { return S.relics.includes(id); }

export function gainGold(S, n) {
  if (hasRelic(S, 'gilded_ledger')) n = Math.round(n * 1.25);
  S.gold += n; S.stats.goldEarned += n;
  return n;
}

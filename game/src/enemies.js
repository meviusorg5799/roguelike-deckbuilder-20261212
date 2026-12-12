// enemies.js — twelve harbor automata with readable intent patterns, two
// elites, and the two-phase boss. Intents cycle in order so planning matters.

export const ENEMIES = {
  rivet_crab:   { name: 'Rivet Crab', hp: 34, icon: '🦀', shape: 'crab', hue: '#ff6b57', pattern: [{ k: 'atk', v: 7 }, { k: 'def', v: 8 }, { k: 'atk', v: 10 }] },
  bilge_rat:    { name: 'Bilge Rat', hp: 26, icon: '🐀', shape: 'rat', hue: '#9db38a', pattern: [{ k: 'atk', v: 5, hits: 2 }, { k: 'atk', v: 8 }, { k: 'buff', v: 2 }] },
  lantern_eel:  { name: 'Lantern Eel', hp: 38, icon: '🐍', shape: 'eel', hue: '#5fd0c5', pattern: [{ k: 'atk', v: 9 }, { k: 'debuff', v: 1 }, { k: 'atk', v: 12 }] },
  toll_golem:   { name: 'Toll Golem', hp: 52, icon: '🗿', shape: 'golem', hue: '#c9a86a', pattern: [{ k: 'def', v: 12 }, { k: 'atk', v: 14 }, { k: 'atk', v: 8 }] },
  ink_squid:    { name: 'Ink Squid', hp: 36, icon: '🦑', shape: 'squid', hue: '#7a5fd0', pattern: [{ k: 'debuff', v: 1 }, { k: 'atk', v: 8 }, { k: 'atk', v: 6, hits: 2 }] },
  crane_wraith: { name: 'Crane Wraith', hp: 44, icon: '🦢', shape: 'crane', hue: '#d8e6ee', pattern: [{ k: 'atk', v: 11 }, { k: 'buff', v: 3 }, { k: 'atk', v: 13 }] },
  boiler_imp:   { name: 'Boiler Imp', hp: 30, icon: '👹', shape: 'imp', hue: '#ff8c42', pattern: [{ k: 'atk', v: 6, hits: 2 }, { k: 'atk', v: 9 }, { k: 'def', v: 6 }] },
  barnacle_hulk:{ name: 'Barnacle Hulk', hp: 62, icon: '🐚', shape: 'hulk', hue: '#7fae9c', pattern: [{ k: 'atk', v: 12 }, { k: 'def', v: 14 }, { k: 'atk', v: 16 }] },
  signal_ghost: { name: 'Signal Ghost', hp: 40, icon: '👻', shape: 'ghost', hue: '#a8d8ea', pattern: [{ k: 'debuff', v: 2 }, { k: 'atk', v: 10 }, { k: 'summon' }] },
  dredge_hound: { name: 'Dredge Hound', hp: 46, icon: '🐺', shape: 'hound', hue: '#8a7f72', pattern: [{ k: 'atk', v: 8, hits: 2 }, { k: 'atk', v: 13 }, { k: 'buff', v: 2 }] },
  // elites
  admiral:      { name: '★ Brass Admiral', hp: 96, icon: '🎖', shape: 'admiral', hue: '#ffb454', elite: true, pattern: [{ k: 'atk', v: 15 }, { k: 'summon' }, { k: 'def', v: 16 }, { k: 'atk', v: 9, hits: 2 }] },
  tide_witch:   { name: '★ Tide Witch', hp: 84, icon: '🧙', shape: 'witch', hue: '#5fd0c5', elite: true, pattern: [{ k: 'debuff', v: 2 }, { k: 'atk', v: 14 }, { k: 'buff', v: 4 }, { k: 'atk', v: 18 }] },
  // boss (phase 2 below half HP: pattern2)
  harbour_heart:{ name: 'THE HARBOUR HEART', hp: 150, icon: '⚙', shape: 'boss', hue: '#ff4757', boss: true,
    pattern: [{ k: 'atk', v: 16 }, { k: 'def', v: 20 }, { k: 'summon' }, { k: 'atk', v: 11, hits: 2 }],
    pattern2: [{ k: 'atk', v: 22 }, { k: 'buff', v: 4 }, { k: 'atk', v: 13, hits: 2 }, { k: 'debuff', v: 2 }] },
};

export const INTENT_LABEL = {
  atk: (i) => `⚔ Attack ${i.v}${i.hits ? '×' + i.hits : ''}`,
  def: (i) => `🛡 Defend ${i.v}`,
  buff: (i) => `⬆ Strength +${i.v}`,
  debuff: (i) => `☠ Weaken ${i.v}`,
  summon: () => '✚ Summon',
};

const POOL_EARLY = ['rivet_crab', 'bilge_rat', 'lantern_eel', 'ink_squid', 'boiler_imp'];
const POOL_LATE = ['toll_golem', 'crane_wraith', 'barnacle_hulk', 'signal_ghost', 'dredge_hound', 'lantern_eel'];

/** Pick an encounter for a floor (1-12). rng: () => [0,1). */
export function encounterFor(floor, kind, rng) {
  if (kind === 'boss') return ['harbour_heart', 'rivet_crab'];
  if (kind === 'elite') return [floor <= 6 ? 'admiral' : 'tide_witch', 'bilge_rat'];
  const pool = floor <= 5 ? POOL_EARLY : POOL_LATE;
  const n = floor <= 2 ? 2 : (rng() < 0.55 ? 3 : 2);
  const out = [];
  for (let i = 0; i < n; i++) out.push(pool[Math.floor(rng() * pool.length)]);
  return out;
}

export function spawnEnemy(id, floor, rng) {
  const d = ENEMIES[id];
  const scale = 1 + Math.max(0, floor - 1) * 0.045;
  const hp = Math.round(d.hp * scale * (0.92 + rng() * 0.16));
  return {
    id, name: d.name, icon: d.icon, shape: d.shape, hue: d.hue,
    hp, maxHp: hp, block: 0, ink: 0, rust: 0, weak: 0, vuln: 0, strength: 0,
    pattern: d.pattern, pattern2: d.pattern2 || null, turn: Math.floor(rng() * d.pattern.length),
    elite: !!d.elite, boss: !!d.boss, phase2: false, intent: null,
  };
}

export function rollIntent(e) {
  const pat = (e.phase2 && e.pattern2) ? e.pattern2 : e.pattern;
  e.intent = pat[e.turn % pat.length];
  e.turn++;
  return e.intent;
}

// cards.js — the Tideledger card pool: 28 distinct ledger-cards with rarities,
// upgrade scaling, and the three synergy families (Ink marks, Ballast block,
// Undertow draw/discard) plus the rising Tide meter.

export const RARITY_COLORS = { starter: '#8fb8c9', common: '#f2e3c2', uncommon: '#5fd0c5', rare: '#ffb454' };

// Effect fields are interpreted by combat.js. `up` is merged in when upgraded.
export const CARDS = {
  // ---- starters ----
  strike:    { name: 'Ledger Strike', cost: 1, type: 'Attack', rarity: 'starter', icon: '✒', hue: '#ff6b57', dmg: 7, text: 'Deal 7 damage.', up: { dmg: 10, text: 'Deal 10 damage.' } },
  guard:     { name: 'Harbor Guard', cost: 1, type: 'Skill', rarity: 'starter', icon: '⚓', hue: '#4aa3c7', block: 6, text: 'Gain 6 Block.', up: { block: 9, text: 'Gain 9 Block.' } },
  // ---- common ----
  ink_dab:   { name: 'Ink Dab', cost: 0, type: 'Attack', rarity: 'common', icon: '●', hue: '#7a5fd0', dmg: 3, ink: 2, text: 'Deal 3. Apply 2 Ink.', up: { dmg: 5, ink: 3, text: 'Deal 5. Apply 3 Ink.' } },
  ballast:   { name: 'Ballast', cost: 1, type: 'Skill', rarity: 'common', icon: '▣', hue: '#4aa3c7', block: 8, text: 'Gain 8 Block.', up: { block: 12, text: 'Gain 12 Block.' } },
  undertow:  { name: 'Undertow', cost: 1, type: 'Skill', rarity: 'common', icon: '≈', hue: '#2fbfae', draw: 2, discard: 1, text: 'Draw 2. Discard 1.', up: { draw: 3, text: 'Draw 3. Discard 1.' } },
  brass_key: { name: 'Brass Key', cost: 1, type: 'Attack', rarity: 'common', icon: '⚷', hue: '#ffb454', dmg: 6, draw: 1, text: 'Deal 6. Draw 1.', up: { dmg: 9, text: 'Deal 9. Draw 1.' } },
  rust_nail: { name: 'Rust Nail', cost: 1, type: 'Attack', rarity: 'common', icon: '†', hue: '#c96f3f', dmg: 4, rust: 3, text: 'Deal 4. Apply 3 Rust.', up: { dmg: 6, rust: 5, text: 'Deal 6. Apply 5 Rust.' } },
  tide_slap: { name: 'Tide Slap', cost: 1, type: 'Attack', rarity: 'common', icon: '∿', hue: '#2fbfae', dmg: 5, tideDmg: 1, text: 'Deal 5 + Tide level.', up: { dmg: 8, text: 'Deal 8 + Tide level.' } },
  sandbag:   { name: 'Sandbag Wall', cost: 2, type: 'Skill', rarity: 'common', icon: '▦', hue: '#4aa3c7', block: 14, text: 'Gain 14 Block.', up: { block: 19, text: 'Gain 19 Block.' } },
  double_entry: { name: 'Double Entry', cost: 1, type: 'Attack', rarity: 'common', icon: '✎✎', hue: '#ff6b57', dmg: 4, hits: 2, text: 'Deal 4 damage twice.', up: { dmg: 6, text: 'Deal 6 damage twice.' } },
  salt_ward: { name: 'Salt Ward', cost: 1, type: 'Skill', rarity: 'common', icon: '✦', hue: '#5fd0c5', block: 5, weak: 1, text: 'Gain 5 Block. Apply 1 Weak.', up: { block: 8, weak: 2, text: 'Gain 8 Block. Apply 2 Weak.' } },
  salvage:   { name: 'Salvage Hook', cost: 0, type: 'Skill', rarity: 'common', icon: '⚓', hue: '#ffb454', gold: 6, draw: 1, exhaust: true, text: 'Gain 6 gold. Draw 1. Exhaust.', up: { gold: 12, text: 'Gain 12 gold. Draw 1. Exhaust.' } },
  // ---- uncommon ----
  ink_flood: { name: 'Ink Flood', cost: 1, type: 'Skill', rarity: 'uncommon', icon: '◉', hue: '#7a5fd0', inkAll: 3, text: 'Apply 3 Ink to ALL enemies.', up: { inkAll: 5, text: 'Apply 5 Ink to ALL enemies.' } },
  audit:     { name: 'The Audit', cost: 2, type: 'Attack', rarity: 'uncommon', icon: '§', hue: '#7a5fd0', inkBurst: 4, text: 'Deal 4 damage per Ink on target. Remove its Ink.', up: { inkBurst: 6, text: 'Deal 6 damage per Ink on target. Remove its Ink.' } },
  drop_anchor: { name: 'Drop Anchor', cost: 2, type: 'Attack', rarity: 'uncommon', icon: '⚓', hue: '#4aa3c7', blockToDmg: 1, text: 'Deal damage equal to your Block.', up: { cost: 1, text: 'Deal damage equal to your Block.' } },
  rip_current: { name: 'Rip Current', cost: 1, type: 'Skill', rarity: 'uncommon', icon: '≋', hue: '#2fbfae', draw: 3, discard: 2, energy: 1, text: 'Draw 3, discard 2, gain 1 Energy.', up: { draw: 4, text: 'Draw 4, discard 2, gain 1 Energy.' } },
  corrosion: { name: 'Corrosion', cost: 1, type: 'Skill', rarity: 'uncommon', icon: '☣', hue: '#c96f3f', rustAll: 4, text: 'Apply 4 Rust to ALL enemies.', up: { rustAll: 6, text: 'Apply 6 Rust to ALL enemies.' } },
  expose:    { name: 'Expose the Books', cost: 1, type: 'Skill', rarity: 'uncommon', icon: '☰', hue: '#ff6b57', vuln: 2, draw: 1, text: 'Apply 2 Vulnerable. Draw 1.', up: { vuln: 3, text: 'Apply 3 Vulnerable. Draw 1.' } },
  storm_lantern: { name: 'Storm Lantern', cost: 1, type: 'Power', rarity: 'uncommon', icon: '☀', hue: '#ffb454', strength: 2, exhaust: true, text: 'Gain 2 Strength. Exhaust.', up: { strength: 3, text: 'Gain 3 Strength. Exhaust.' } },
  high_water: { name: 'High Water', cost: 1, type: 'Skill', rarity: 'uncommon', icon: '▲', hue: '#2fbfae', tideGain: 2, block: 4, text: 'Raise Tide by 2. Gain 4 Block.', up: { tideGain: 3, block: 6, text: 'Raise Tide by 3. Gain 6 Block.' } },
  keelhaul:  { name: 'Keelhaul', cost: 2, type: 'Attack', rarity: 'uncommon', icon: '⚙', hue: '#ff6b57', dmg: 13, ink: 2, text: 'Deal 13. Apply 2 Ink.', up: { dmg: 18, ink: 3, text: 'Deal 18. Apply 3 Ink.' } },
  second_wind: { name: 'Second Wind', cost: 1, type: 'Skill', rarity: 'uncommon', icon: '♨', hue: '#5fd0c5', heal: 6, exhaust: true, text: 'Heal 6 HP. Exhaust.', up: { heal: 10, text: 'Heal 10 HP. Exhaust.' } },
  // ---- rare ----
  floodgate: { name: 'Open the Floodgate', cost: 3, type: 'Attack', rarity: 'rare', icon: '≣', hue: '#2fbfae', dmgAll: 12, tideDmgAll: 2, text: 'Deal 12 + 2×Tide to ALL enemies.', up: { dmgAll: 17, text: 'Deal 17 + 2×Tide to ALL enemies.' } },
  final_ledger: { name: 'Final Ledger', cost: 2, type: 'Attack', rarity: 'rare', icon: '𝄜', hue: '#7a5fd0', inkBurstAll: 3, text: 'ALL enemies take 3 per Ink on them.', up: { inkBurstAll: 5, text: 'ALL enemies take 5 per Ink on them.' } },
  iron_tide: { name: 'Iron Tide', cost: 2, type: 'Power', rarity: 'rare', icon: '♜', hue: '#4aa3c7', retainBlock: true, strength: 1, exhaust: true, text: 'Block no longer expires. +1 Strength. Exhaust.', up: { strength: 2, text: 'Block no longer expires. +2 Strength. Exhaust.' } },
  moon_pull: { name: 'Moon Pull', cost: 0, type: 'Skill', rarity: 'rare', icon: '☾', hue: '#ffb454', energy: 2, draw: 2, exhaust: true, text: 'Gain 2 Energy. Draw 2. Exhaust.', up: { draw: 3, text: 'Gain 2 Energy. Draw 3. Exhaust.' } },
  drowned_bell: { name: 'Drowned Bell', cost: 2, type: 'Attack', rarity: 'rare', icon: '♪', hue: '#ff6b57', dmg: 9, hits: 3, text: 'Deal 9 damage 3 times.', up: { dmg: 12, text: 'Deal 12 damage 3 times.' } },
  harbourmaster: { name: 'Harbour Seal', cost: 1, type: 'Skill', rarity: 'rare', icon: '⬢', hue: '#ffb454', block: 10, draw: 2, text: 'Gain 10 Block. Draw 2.', up: { block: 14, draw: 3, text: 'Gain 14 Block. Draw 3.' } },
};

export const REWARD_POOL = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');

export function starterDeck() {
  return ['strike', 'strike', 'strike', 'strike', 'guard', 'guard', 'guard', 'guard', 'ink_dab', 'undertow']
    .map((id) => ({ id, up: false }));
}

/** Resolve a deck instance {id, up} into display/effect fields. */
export function cardDef(inst) {
  const base = CARDS[inst.id];
  if (!inst.up) return { ...base, id: inst.id, up: false };
  return { ...base, ...base.up, id: inst.id, up: true, name: base.name + '+' };
}

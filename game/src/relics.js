// relics.js — ten passive harbour relics and four one-shot potions.

export const RELICS = {
  brass_compass: { name: 'Brass Compass', icon: '🧭', text: 'Draw 1 extra card on turn 1.' },
  inkwell:       { name: 'Bottomless Inkwell', icon: '🖋', text: 'First Ink card each turn applies +2 Ink.' },
  anchor_charm:  { name: 'Anchor Charm', icon: '⚓', text: 'Start each combat with 8 Block.' },
  tide_clock:    { name: 'Tide Clock', icon: '🕰', text: 'Tide rises twice as fast.' },
  gilded_ledger: { name: 'Gilded Ledger', icon: '📒', text: 'Gain 25% more gold.' },
  coral_heart:   { name: 'Coral Heart', icon: '🪸', text: '+12 Max HP. Heal 12 now.' },
  storm_bottle:  { name: 'Storm Bottle', icon: '🍾', text: 'Gain 1 Energy on turn 1.' },
  rusty_crown:   { name: 'Rusty Crown', icon: '👑', text: 'Enemies start with 3 Rust.' },
  sailcloth:     { name: 'Sailcloth Cloak', icon: '⛵', text: 'Take 1 less damage from every hit.' },
  moon_coin:     { name: 'Moon Coin', icon: '🌙', text: 'Rest sites also grant 30 gold.' },
};

export const POTIONS = {
  ember:  { name: 'Ember Draught', icon: '🔥', text: 'Deal 15 damage to a random enemy.' },
  brine:  { name: 'Brine Tonic', icon: '🧪', text: 'Gain 15 Block.' },
  surge:  { name: 'Surge Flask', icon: '⚡', text: 'Gain 2 Energy.' },
  mending:{ name: 'Mending Salve', icon: '💚', text: 'Heal 12 HP.' },
};

export function randomRelic(rng, owned) {
  const pool = Object.keys(RELICS).filter((id) => !owned.includes(id));
  return pool.length ? pool[Math.floor(rng() * pool.length)] : null;
}
export function randomPotion(rng) {
  const ids = Object.keys(POTIONS);
  return ids[Math.floor(rng() * ids.length)];
}

// main.js — TIDELEDGER run flow: title → harbour chart → combat → reward /
// shop / rest / event → boss. Wires state, combat, rendering and input, and
// stages deterministic demo scenes for screenshots (?shot=cover|map|reward|boss).

import { newRun, gainGold, hasRelic } from './state.js';
import { REWARD_POOL, cardDef } from './cards.js';
import { startCombat, playCard, endTurn, usePotion, aliveEnemies, float } from './combat.js';
import { RELICS, randomRelic, randomPotion } from './relics.js';
import { render } from './render.js';
import { bindInput } from './input.js';
import { sfx, setMuted } from './audio.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261212;
let S = newRun(seed);
const root = document.getElementById('app');

function draw() { root.innerHTML = render(S); }

function pickCards(n, rareBoost = 0) {
  const out = [];
  const pool = [...REWARD_POOL];
  while (out.length < n && pool.length) {
    // weight rares up on elite/boss rewards
    let idx = Math.floor(S.rng() * pool.length);
    if (rareBoost && S.rng() < rareBoost) {
      const rares = pool.map((id, i) => [id, i]).filter(([id]) => cardDef({ id }).rarity === 'rare');
      if (rares.length) idx = rares[Math.floor(S.rng() * rares.length)][1];
    }
    out.push({ id: pool.splice(idx, 1)[0], up: false });
  }
  return out;
}

function ensureReward() {
  const R = S.reward;
  if (!R || R.choices) return;
  R.choices = pickCards(3, R.kind === 'battle' ? 0 : 0.5);
  if (R.kind !== 'battle') R.relic = randomRelic(S.rng, S.relics);
  else if (S.rng() < 0.35) R.potion = randomPotion(S.rng);
  if (R.relic && !S.relics.includes(R.relic)) {
    S.relics.push(R.relic);
    if (R.relic === 'coral_heart') { S.maxHp += 12; S.hp += 12; }
  }
  if (R.potion && S.potions.length < 3) S.potions.push(R.potion);
}

function makeShop() {
  const relicId = randomRelic(S.rng, S.relics);
  S.shop = {
    cards: pickCards(4, 0.25).map((inst) => ({
      inst, sold: false,
      price: { common: 45, uncommon: 75, rare: 130 }[cardDef(inst).rarity] + Math.floor(S.rng() * 15),
    })),
    relic: relicId ? { id: relicId, price: 150, sold: false } : null,
    potion: { id: randomPotion(S.rng), price: 40, sold: false },
    removed: false,
  };
}

const EVENTS = [
  { icon: '🛟', title: 'THE DROWNED POST OFFICE', text: 'Letters float in a brass sorting cage, each addressed to someone the tide took. One envelope bears your name, in your own handwriting.',
    choices: [
      { label: 'Open your letter', hint: 'gain a random relic, lose 6 HP', run: () => { S.hp = Math.max(1, S.hp - 6); const r = randomRelic(S.rng, S.relics); if (r) { S.relics.push(r); return `Inside: a map to the ${RELICS[r].name}. It is yours now.`; } return 'Inside: a blank page. The tide keeps its secrets.'; } },
      { label: 'Burn the cage', hint: 'heal 10 HP', run: () => { S.hp = Math.min(S.maxHp, S.hp + 10); return 'Warmth, and the smell of other people\'s news. You feel lighter.'; } },
      { label: 'Walk away', hint: 'gain 40 gold', run: () => { gainGold(S, 40); return 'You sell the brass cage for scrap. Practical, clerk.'; } },
    ] },
  { icon: '🎰', title: 'THE TIDE GAMBLER', text: 'A one-armed automaton shuffles a deck of waterlogged cards. “Double or drown, clerk?”',
    choices: [
      { label: 'Bet 50 gold', hint: '50%: win 120 gold', run: () => { if (S.gold < 50) return 'You cannot cover the bet.'; S.gold -= 50; if (S.rng() < 0.5) { gainGold(S, 120); return 'The automaton bows and pays out in bright coins.'; } return 'It rakes in your coins with a sound like rain.'; } },
      { label: 'Trade a card', hint: 'lose a random card, gain a rare', run: () => { const i = Math.floor(S.rng() * S.deck.length); const gone = S.deck.splice(i, 1)[0]; const rare = pickCards(1, 1)[0]; S.deck.push(rare); return `It takes your ${cardDef(gone).name} and deals you ${cardDef(rare).name}.`; } },
      { label: 'Decline politely', hint: 'heal 6 HP', run: () => { S.hp = Math.min(S.maxHp, S.hp + 6); return 'You keep your gold and your dignity.'; } },
    ] },
  { icon: '🔔', title: 'THE SUNKEN BELL', text: 'A chapel bell rests in the canal, green with age. Something glints inside it — and something else is breathing.',
    choices: [
      { label: 'Ring it', hint: 'gain a potion + 35 gold', run: () => { gainGold(S, 35); if (S.potions.length < 3) S.potions.push(randomPotion(S.rng)); return 'The note rolls over the water. A bottle and coins wash to your feet.'; } },
      { label: 'Dive for the glint', hint: 'lose 8 HP, upgrade a random card', run: () => { S.hp = Math.max(1, S.hp - 8); const c = S.deck.find((x) => !x.up); if (c) { c.up = true; return `You surface clutching brass inlay: ${cardDef(c).name} gleams.`; } return 'Only cold water and older cold.'; } },
      { label: 'Leave it sleeping', hint: 'nothing happens', run: () => 'Some bells are alarms. You walk on.' },
    ] },
  { icon: '🧾', title: 'THE FORGOTTEN DEBT', text: 'A ledger page, signed by the Harbour Heart itself, promises payment to whoever presents it. The ink is still wet.',
    choices: [
      { label: 'Present it at the bank', hint: 'gain 90 gold', run: () => { gainGold(S, 90); return 'The teller automaton pays without blinking. It has no eyelids.'; } },
      { label: 'Study the signature', hint: 'add The Audit to your deck', run: () => { S.deck.push({ id: 'audit', up: false }); return 'You learn how the Heart writes. That knowledge cuts.'; } },
      { label: 'Tear it up', hint: 'heal 14 HP', run: () => { S.hp = Math.min(S.maxHp, S.hp + 14); return 'A debt forgiven is a weight lifted.'; } },
    ] },
];

function enterNode(i) {
  const node = S.map[S.floor + 1][i];
  S.floor++; S.nodeIndex = i;
  S.path.push({ f: S.floor, i });
  S.stats.floors = S.floor;
  S.message = ''; S.restMode = null;
  if (node.kind === 'battle' || node.kind === 'elite' || node.kind === 'boss') startCombat(S, node.kind);
  else if (node.kind === 'shop') { makeShop(); S.screen = 'shop'; }
  else if (node.kind === 'rest') S.screen = 'rest';
  else { S.event = EVENTS[Math.floor(S.rng() * EVENTS.length)]; S.screen = 'event'; }
}

function dispatch(action, arg) {
  const n = Number(arg);
  if (action === 'start') { S.screen = 'map'; sfx.bell(); }
  else if (action === 'restart') { const muted = S.muted; S = newRun((Math.random() * 1e9) | 0); S.muted = muted; setMuted(muted); S.screen = 'map'; }
  else if (action === 'node') { sfx.click(); enterNode(n); }
  else if (action === 'play') { if (S.screen === 'combat' && !S.overlay) playCard(S, n); }
  else if (action === 'endturn') { if (S.screen === 'combat' && !S.overlay) endTurn(S); }
  else if (action === 'target') { S.selectedTarget = n; sfx.click(); }
  else if (action === 'cycle-target') { const f = S.combat ? aliveEnemies(S).length : 0; if (f) S.selectedTarget = (S.selectedTarget + 1) % f; }
  else if (action === 'potion') { if (S.screen === 'combat') usePotion(S, n); else S.message = 'Potions are for battle.'; }
  else if (action === 'reward') {
    if (!S.reward.picked) { S.deck.push(S.reward.choices[n]); S.reward.picked = true; S.reward.pickedIndex = n; sfx.card(); }
  }
  else if (action === 'reward-skip') { S.reward.picked = true; S.reward.pickedIndex = -1; }
  else if (action === 'reward-continue') {
    if (S.reward.kind === 'boss') { S.won = true; S.screen = 'end'; }
    else S.screen = 'map';
    S.reward = null; S.combat = null;
  }
  else if (action === 'buy-card') {
    const c = S.shop.cards[n];
    if (c && !c.sold && S.gold >= c.price) { S.gold -= c.price; c.sold = true; S.deck.push(c.inst); sfx.coin(); S.message = `${cardDef(c.inst).name} added to your deck.`; }
  }
  else if (action === 'buy-relic') {
    const r = S.shop.relic;
    if (r && !r.sold && S.gold >= r.price) { S.gold -= r.price; r.sold = true; S.relics.push(r.id); if (r.id === 'coral_heart') { S.maxHp += 12; S.hp += 12; } sfx.bell(); S.message = `${RELICS[r.id].name} is yours.`; }
  }
  else if (action === 'buy-potion') {
    const p = S.shop.potion;
    if (p && !p.sold && S.gold >= p.price && S.potions.length < 3) { S.gold -= p.price; p.sold = true; S.potions.push(p.id); sfx.coin(); }
  }
  else if (action === 'buy-remove') { if (S.gold >= 60 && !S.shop.removed) S.overlay = 'shop-remove'; }
  else if (action === 'shop-remove-card') {
    if (S.gold >= 60 && !S.shop.removed) { S.gold -= 60; S.shop.removed = true; const [gone] = S.deck.splice(n, 1); S.overlay = null; S.message = `${cardDef(gone).name} removed from your deck.`; }
  }
  else if (action === 'leave') { S.screen = 'map'; S.shop = null; }
  else if (action === 'rest-heal') {
    S.hp = Math.min(S.maxHp, S.hp + Math.round(S.maxHp * 0.3));
    if (hasRelic(S, 'moon_coin')) gainGold(S, 30);
    S.screen = 'map'; sfx.bell();
  }
  else if (action === 'rest-mode') S.restMode = arg;
  else if (action === 'rest-back') S.restMode = null;
  else if (action === 'rest-upgrade') { S.deck[n].up = true; S.restMode = null; S.screen = 'map'; sfx.bell(); }
  else if (action === 'rest-remove') { S.deck.splice(n, 1); S.restMode = null; S.screen = 'map'; }
  else if (action === 'event') {
    const ev = S.event;
    S.message = ev.choices[n].run();
    S.event = { ...ev, choices: [{ label: 'Continue to the chart', hint: '', run: () => '' }], title: ev.title, text: S.message };
    S.message = '';
    if (n === 99) S.screen = 'map';
    // second click (the Continue choice) leaves:
    if (ev.choices.length === 1) S.screen = 'map';
  }
  else if (action === 'deck') S.overlay = S.overlay === 'deck' ? null : 'deck';
  else if (action === 'help') S.overlay = 'help';
  else if (action === 'pause') S.overlay = 'pause';
  else if (action === 'close-overlay') S.overlay = null;
  else if (action === 'escape') S.overlay = S.overlay ? null : 'pause';
  else if (action === 'mute') { S.muted = !S.muted; setMuted(S.muted); }
  ensureReward();
  draw();
}

// ---- deterministic demo staging for screenshots ----
function stageDemo(kind) {
  S.relics = ['brass_compass', 'inkwell', 'anchor_charm'];
  S.potions = ['ember', 'brine'];
  S.gold = 143; S.hp = 58;
  S.deck.push({ id: 'audit', up: true }, { id: 'floodgate', up: false }, { id: 'drop_anchor', up: false }, { id: 'ink_flood', up: false }, { id: 'keelhaul', up: false });
  if (kind === 'map') {
    // walk a plausible path to floor 6
    let idx = 0;
    for (let f = 1; f <= 6; f++) { idx = S.map[f - 1][idx].next[0]; S.path.push({ f, i: idx }); }
    S.floor = 6; S.nodeIndex = idx; S.stats.floors = 6;
    S.screen = 'map';
    return;
  }
  if (kind === 'reward') {
    S.floor = 5;
    S.reward = { gold: 68, kind: 'elite', picked: false, relic: 'tide_clock', potion: 'surge',
      choices: [{ id: 'floodgate', up: false }, { id: 'audit', up: false }, { id: 'harbourmaster', up: false }] };
    S.screen = 'reward';
    return;
  }
  S.floor = kind === 'boss' ? 12 : 5;
  startCombat(S, kind === 'boss' ? 'boss' : 'battle');
  const C = S.combat;
  if (kind === 'boss') {
    const boss = C.enemies[0];
    boss.hp = 84; boss.phase2 = true; boss.ink = 4; boss.rust = 3; boss.intent = { k: 'atk', v: 22 };
    C.enemies[1].intent = { k: 'atk', v: 7 };
    C.hand = [{ id: 'floodgate', up: false }, { id: 'audit', up: true }, { id: 'harbourmaster', up: false }, { id: 'moon_pull', up: false }, { id: 'drop_anchor', up: false }];
    C.tide = 6; C.block = 14; C.turn = 7;
    S.banner = '⚙ PHASE II — THE HEART CRACKS OPEN';
  } else {
    // three automata with clear, different intents
    while (C.enemies.length < 3) C.enemies.push({ ...C.enemies[0] });
    C.enemies = C.enemies.slice(0, 3);
    const setup = [
      { name: 'Rivet Crab', icon: '🦀', hp: 21, maxHp: 34, ink: 3, intent: { k: 'atk', v: 10 } },
      { name: 'Ink Squid', icon: '🦑', hp: 36, maxHp: 36, rust: 4, intent: { k: 'debuff', v: 1 } },
      { name: 'Toll Golem', icon: '🗿', hp: 44, maxHp: 52, block: 8, intent: { k: 'def', v: 12 } },
    ];
    setup.forEach((cfg, i) => Object.assign(C.enemies[i], { dead: false, weak: 0, vuln: 0, strength: 0, block: 0, ink: 0, rust: 0 }, cfg));
    C.hand = [{ id: 'audit', up: true }, { id: 'ink_flood', up: false }, { id: 'drop_anchor', up: false }, { id: 'undertow', up: false }, { id: 'keelhaul', up: false }];
    C.tide = 3; C.block = 9; C.turn = 3;
    S.banner = '⚔ TURN 3 · READ THE INTENTS, CLERK';
  }
  C.energy = 3;
  C.drawPile = S.deck.slice(0, 7).map((c) => ({ ...c }));
  C.discardPile = S.deck.slice(0, 4).map((c) => ({ ...c }));
  C.exhaustPile = [{ id: 'salvage', up: false }];
  float(S, '-13', 'dmg', C.enemies[0].name);
  float(S, 'INK 3', 'ink', C.enemies[0].name);
}

const shot = params.get('shot');
if (shot) stageDemo(shot);
bindInput(root, dispatch);
draw();
window.__tideledger = { get state() { return S; }, dispatch };

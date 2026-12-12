// combat.js — turn engine: energy, hand/draw/discard/exhaust piles, Ink /
// Ballast / Undertow synergies, the Tide meter, statuses, enemy intents.

import { cardDef } from './cards.js';
import { encounterFor, spawnEnemy, rollIntent } from './enemies.js';
import { shuffle, hasRelic, gainGold } from './state.js';
import { sfx } from './audio.js';

let floaterId = 0;
export function float(S, text, kind, target) {
  S.floaters.push({ id: ++floaterId, text, kind, target, born: Date.now() });
  if (S.floaters.length > 14) S.floaters.shift();
}

export function startCombat(S, kind) {
  const ids = encounterFor(S.floor, kind, S.rng);
  const enemies = ids.map((id) => spawnEnemy(id, S.floor, S.rng));
  enemies.forEach((e) => { rollIntent(e); if (hasRelic(S, 'rusty_crown')) e.rust += 3; });
  S.combat = {
    kind, enemies, turn: 0, energy: 3, maxEnergy: 3, tide: 0,
    block: hasRelic(S, 'anchor_charm') ? 8 : 0,
    strength: 0, weak: 0, retainBlock: false, inkUsedThisTurn: false,
    drawPile: shuffle(S.deck.map((c) => ({ ...c })), S.rng),
    hand: [], discardPile: [], exhaustPile: [], over: false,
  };
  S.selectedTarget = 0;
  S.screen = 'combat';
  startTurn(S, true);
}

export function drawCards(S, n) {
  const C = S.combat;
  for (let i = 0; i < n; i++) {
    if (!C.drawPile.length) {
      if (!C.discardPile.length) return;
      C.drawPile = shuffle(C.discardPile, S.rng);
      C.discardPile = [];
    }
    if (C.hand.length >= 10) return;
    C.hand.push(C.drawPile.pop());
  }
}

function startTurn(S, first = false) {
  const C = S.combat;
  C.turn++; S.stats.turns++;
  if (!C.retainBlock) C.block = first ? C.block : 0;
  C.energy = C.maxEnergy + (first && hasRelic(S, 'storm_bottle') ? 1 : 0);
  C.inkUsedThisTurn = false;
  if (!first) C.tide = Math.min(9, C.tide + (hasRelic(S, 'tide_clock') ? 2 : 1));
  drawCards(S, 5 + (first && hasRelic(S, 'brass_compass') ? 1 : 0));
  S.banner = first ? (C.kind === 'boss' ? '⚙ THE HARBOUR HEART AWAKENS' : C.kind === 'elite' ? '★ ELITE ENCOUNTER' : '⚔ BATTLE') : `— TURN ${C.turn} · TIDE ${C.tide} —`;
  S.bannerKey++;
  if (!first) sfx.turn();
}

function damageEnemy(S, e, raw, ignoreBlock = false) {
  const C = S.combat;
  let dmg = raw;
  if (e.vuln > 0) dmg = Math.round(dmg * 1.5);
  dmg += e.ink; // Ink marks amplify every hit
  let dealt = dmg;
  if (!ignoreBlock && e.block > 0) {
    const absorbed = Math.min(e.block, dmg);
    e.block -= absorbed; dealt = dmg - absorbed;
  }
  e.hp -= dealt;
  S.stats.damageDealt += dealt;
  float(S, dealt > 0 ? `-${dealt}` : 'BLOCKED', dealt >= 15 ? 'big' : 'dmg', e.name);
  if (e.hp <= 0 && !e.dead) { e.dead = true; S.stats.kills++; float(S, 'SUNK!', 'kill', e.name); }
  if (e.boss && !e.phase2 && e.hp > 0 && e.hp <= e.maxHp / 2) {
    e.phase2 = true; e.turn = 0; rollIntent(e);
    S.banner = '⚙ THE HEART CRACKS — PHASE II'; S.bannerKey++; sfx.bell();
  }
  return dealt;
}

export function aliveEnemies(S) { return S.combat.enemies.filter((e) => !e.dead); }

export function playCard(S, handIndex) {
  const C = S.combat;
  if (!C || C.over) return false;
  const inst = C.hand[handIndex];
  if (!inst) return false;
  const d = cardDef(inst);
  if (d.cost > C.energy) { float(S, 'NOT ENOUGH ENERGY', 'warn', 'player'); return false; }
  const foes = aliveEnemies(S);
  if (!foes.length) return false;
  const target = foes[Math.min(S.selectedTarget, foes.length - 1)];
  C.energy -= d.cost;
  C.hand.splice(handIndex, 1);
  S.stats.cardsPlayed++;
  sfx.card();

  const inkBonus = (d.ink || d.inkAll) && !C.inkUsedThisTurn && hasRelic(S, 'inkwell') ? 2 : 0;
  if (d.ink || d.inkAll) C.inkUsedThisTurn = true;

  if (d.block) { C.block += d.block; float(S, `+${d.block} 🛡`, 'block', 'player'); sfx.block(); }
  if (d.strength) { C.strength += d.strength; float(S, `+${d.strength} STR`, 'buff', 'player'); }
  if (d.retainBlock) C.retainBlock = true;
  if (d.tideGain) { C.tide = Math.min(9, C.tide + d.tideGain); float(S, `TIDE ${C.tide}`, 'buff', 'player'); }
  if (d.heal) { S.hp = Math.min(S.maxHp, S.hp + d.heal); float(S, `+${d.heal} HP`, 'heal', 'player'); }
  if (d.gold) { const g = gainGold(S, d.gold); float(S, `+${g} gold`, 'gold', 'player'); sfx.coin(); }
  if (d.energy) C.energy += d.energy;

  const hit = (e, base) => damageEnemy(S, e, Math.max(0, base + C.strength - (C.weak > 0 ? 2 : 0)));
  if (d.dmg) { const hits = d.hits || 1; for (let i = 0; i < hits && !target.dead; i++) hit(target, d.dmg + (d.tideDmg ? C.tide * d.tideDmg : 0)); }
  if (d.dmgAll) aliveEnemies(S).forEach((e) => hit(e, d.dmgAll + (d.tideDmgAll ? C.tide * d.tideDmgAll : 0)));
  if (d.blockToDmg) hit(target, C.block);
  if (d.inkBurst) { const n = target.ink; target.ink = 0; if (n) damageEnemy(S, target, n * d.inkBurst, true); else float(S, 'NO INK!', 'warn', target.name); }
  if (d.inkBurstAll) aliveEnemies(S).forEach((e) => { if (e.ink) damageEnemy(S, e, e.ink * d.inkBurstAll, true); });
  if (d.ink && !target.dead) { target.ink += d.ink + inkBonus; float(S, `INK ${target.ink}`, 'ink', target.name); }
  if (d.inkAll) aliveEnemies(S).forEach((e) => { e.ink += d.inkAll + inkBonus; });
  if (d.rust && !target.dead) target.rust += d.rust;
  if (d.rustAll) aliveEnemies(S).forEach((e) => { e.rust += d.rustAll; });
  if (d.weak && !target.dead) target.weak += d.weak;
  if (d.vuln && !target.dead) target.vuln += d.vuln;
  if (d.dmg || d.dmgAll || d.blockToDmg) sfx.hit();

  if (d.draw) { drawCards(S, d.draw); sfx.draw(); }
  if (d.discard) {
    for (let i = 0; i < d.discard && C.hand.length; i++) {
      // discard the least useful card: highest cost, prefer non-attack
      let worst = 0;
      C.hand.forEach((c, j) => { if (cardDef(c).cost >= cardDef(C.hand[worst]).cost) worst = j; });
      C.discardPile.push(C.hand.splice(worst, 1)[0]);
    }
  }
  (d.exhaust ? C.exhaustPile : C.discardPile).push(inst);
  S.selectedTarget = Math.min(S.selectedTarget, Math.max(0, aliveEnemies(S).length - 1));
  checkCombatEnd(S);
  return true;
}

export function usePotion(S, i) {
  const C = S.combat;
  const id = S.potions[i];
  if (!id || !C || C.over) return;
  S.potions.splice(i, 1);
  if (id === 'ember') { const f = aliveEnemies(S); if (f.length) damageEnemy(S, f[Math.floor(S.rng() * f.length)], 15); sfx.bigHit(); }
  if (id === 'brine') { C.block += 15; float(S, '+15 🛡', 'block', 'player'); }
  if (id === 'surge') C.energy += 2;
  if (id === 'mending') { S.hp = Math.min(S.maxHp, S.hp + 12); float(S, '+12 HP', 'heal', 'player'); }
  checkCombatEnd(S);
}

function hurtPlayer(S, raw) {
  const C = S.combat;
  let dmg = Math.max(0, raw - (hasRelic(S, 'sailcloth') ? 1 : 0));
  const absorbed = Math.min(C.block, dmg);
  C.block -= absorbed; dmg -= absorbed;
  S.hp -= dmg; S.stats.damageTaken += dmg;
  float(S, dmg > 0 ? `-${dmg}` : 'BLOCKED', dmg >= 12 ? 'big' : 'hurt', 'player');
  if (dmg > 0) sfx.hurt(); else sfx.block();
}

export function endTurn(S) {
  const C = S.combat;
  if (!C || C.over) return;
  C.discardPile.push(...C.hand); C.hand = [];
  // Rust ticks at the start of the enemy phase
  for (const e of aliveEnemies(S)) {
    if (e.rust > 0) { e.hp -= e.rust; float(S, `RUST -${e.rust}`, 'rust', e.name); S.stats.damageDealt += e.rust; e.rust = Math.max(0, e.rust - 1); if (e.hp <= 0) { e.dead = true; S.stats.kills++; } }
  }
  if (checkCombatEnd(S)) return;
  for (const e of aliveEnemies(S)) {
    const it = e.intent;
    if (it.k === 'atk') {
      const hits = it.hits || 1;
      for (let i = 0; i < hits; i++) hurtPlayer(S, Math.max(0, it.v + e.strength - (e.weak > 0 ? 3 : 0)));
      if (S.hp <= 0) break;
    } else if (it.k === 'def') { e.block += it.v; float(S, `+${it.v} 🛡`, 'block', e.name); }
    else if (it.k === 'buff') { e.strength += it.v; float(S, `STR +${it.v}`, 'buff', e.name); }
    else if (it.k === 'debuff') { C.weak += it.v; float(S, `WEAK ${C.weak}`, 'warn', 'player'); }
    else if (it.k === 'summon' && aliveEnemies(S).length < 4) {
      const minion = spawnEnemy(S.rng() < 0.5 ? 'rivet_crab' : 'bilge_rat', S.floor, S.rng);
      rollIntent(minion); C.enemies.push(minion);
      float(S, 'SUMMONED!', 'warn', minion.name); sfx.bell();
    }
    if (e.weak > 0) e.weak--;
    if (e.vuln > 0) e.vuln--;
    rollIntent(e);
  }
  if (S.hp <= 0) { S.hp = 0; C.over = true; S.won = false; S.screen = 'end'; sfx.lose(); return; }
  if (C.weak > 0) C.weak--;
  startTurn(S);
}

export function checkCombatEnd(S) {
  const C = S.combat;
  if (!C || C.over) return true;
  if (aliveEnemies(S).length === 0) {
    C.over = true;
    const base = C.kind === 'boss' ? 150 : C.kind === 'elite' ? 70 : 24 + Math.floor(S.rng() * 16);
    const gold = gainGold(S, base);
    S.reward = { gold, kind: C.kind, choices: null, relic: null, potion: null, picked: false };
    S.screen = 'reward';
    sfx.win(); sfx.coin();
    return true;
  }
  return false;
}

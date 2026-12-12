// render.js — every screen as HTML: title, harbour map, combat arena with
// fanned hand, reward / shop / rest / event panels, deck viewer, end stats.

import { cardDef, RARITY_COLORS } from './cards.js';
import { INTENT_LABEL } from './enemies.js';
import { NODE_META, ACT_NAMES } from './map-gen.js';
import { RELICS, POTIONS } from './relics.js';
import { aliveEnemies } from './combat.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function cardHTML(inst, opts = {}) {
  const d = cardDef(inst);
  const cls = ['card', opts.big ? 'big' : '', opts.disabled ? 'disabled' : '', opts.selected ? 'selected' : ''].join(' ');
  const style = `--hue:${d.hue};--rar:${RARITY_COLORS[d.rarity]};${opts.style || ''}`;
  return `<button class="${cls}" style="${style}" ${opts.action ? `data-action="${opts.action}" data-arg="${opts.arg ?? ''}"` : ''} title="${esc(d.name)} — ${esc(d.text)}">
    <span class="cost">${d.cost}</span>
    <span class="cname">${esc(d.name)}</span>
    <span class="cart"><span class="cicon">${d.icon}</span></span>
    <span class="ctype">${d.type} · ${d.rarity}${d.exhaust ? ' · Exhaust' : ''}</span>
    <span class="ctext">${esc(d.text)}</span>
    ${opts.key ? `<span class="ckey">${opts.key}</span>` : ''}
    ${opts.price ? `<span class="cprice">🪙 ${opts.price}</span>` : ''}
  </button>`;
}

function topbar(S) {
  const relics = S.relics.map((id) => `<span class="relic" title="${RELICS[id].name}: ${RELICS[id].text}">${RELICS[id].icon}</span>`).join('');
  const potions = S.potions.map((id, i) => `<button class="potion" data-action="potion" data-arg="${i}" title="${POTIONS[id].name}: ${POTIONS[id].text}">${POTIONS[id].icon}</button>`).join('');
  return `<header id="topbar">
    <div class="brand">⚓ TIDELEDGER</div>
    <div class="stat hp">❤ ${S.hp}/${S.maxHp}</div>
    <div class="stat gold">🪙 ${S.gold}</div>
    <div class="stat">🂠 Deck ${S.deck.length}</div>
    <div class="stat">Floor ${Math.max(1, S.floor)}/12</div>
    <div class="relics">${relics || '<span class="dim">no relics yet</span>'}</div>
    <div class="potions">${potions}</div>
    <div class="spacer"></div>
    <div class="stat dim">seed ${S.seed}</div>
    <button class="tbtn" data-action="deck">Deck</button>
    <button class="tbtn" data-action="help">?</button>
    <button class="tbtn" data-action="mute">${S.muted ? '🔇' : '🔊'}</button>
    <button class="tbtn" data-action="pause">❚❚</button>
  </header>`;
}

function floatersHTML(S) {
  const foes = S.combat ? aliveEnemies(S) : [];
  return S.floaters.slice(-8).map((f, i) => {
    let left = 16, top = 30;
    if (f.target !== 'player') {
      const idx = Math.max(0, foes.findIndex((e) => e.name === f.target));
      left = 52 + idx * 16; top = 22 + (i % 3) * 9;
    } else { top = 24 + (i % 3) * 10; }
    return `<div class="floater ${f.kind}" style="left:${left}%;top:${top}%">${esc(f.text)}</div>`;
  }).join('');
}

function enemyHTML(S, e, idx) {
  const pct = Math.max(0, Math.round((e.hp / e.maxHp) * 100));
  const chips = [
    e.block ? `<span class="chip block">🛡 ${e.block}</span>` : '',
    e.ink ? `<span class="chip ink">● Ink ${e.ink}</span>` : '',
    e.rust ? `<span class="chip rust">☣ Rust ${e.rust}</span>` : '',
    e.weak ? `<span class="chip">Weak ${e.weak}</span>` : '',
    e.vuln ? `<span class="chip vuln">Vuln ${e.vuln}</span>` : '',
    e.strength ? `<span class="chip buff">STR +${e.strength}</span>` : '',
  ].join('');
  return `<div class="enemy ${e.boss ? 'boss' : ''} ${S.selectedTarget === idx ? 'targeted' : ''}" data-action="target" data-arg="${idx}" title="Click to target">
    <div class="intent ${e.intent.k}">${INTENT_LABEL[e.intent.k](e.intent)}</div>
    <div class="efigure" style="--hue:${e.hue}"><span class="eicon">${e.icon}</span><span class="ering"></span></div>
    <div class="ename">${esc(e.name)}${e.phase2 ? ' · II' : ''}</div>
    <div class="hpbar"><div class="hpfill" style="width:${pct}%"></div><span>${Math.max(0, e.hp)} / ${e.maxHp}</span></div>
    <div class="chips">${chips}</div>
  </div>`;
}

function combatHTML(S) {
  const C = S.combat;
  const foes = aliveEnemies(S);
  const hand = C.hand.map((inst, i) => {
    const d = cardDef(inst);
    const rot = (i - (C.hand.length - 1) / 2) * 4;
    const lift = Math.abs(i - (C.hand.length - 1) / 2) * 7;
    return cardHTML(inst, {
      action: 'play', arg: i, key: i + 1, disabled: d.cost > C.energy,
      style: `transform:rotate(${rot}deg) translateY(${lift}px);z-index:${i + 1}`,
    });
  }).join('');
  const tidePips = Array.from({ length: 9 }, (_, i) => `<span class="pip ${i < C.tide ? 'on' : ''}"></span>`).join('');
  return `<section id="arena">
    <div class="banner" key="${S.bannerKey}">${esc(S.banner)}</div>
    ${floatersHTML(S)}
    <div class="player">
      <div class="pfigure"><span class="phat">🎩</span><span class="pface">🧑‍✈️</span><span class="pcoat">⚓</span></div>
      <div class="pname">THE TIDE-CLERK</div>
      <div class="hpbar big"><div class="hpfill player" style="width:${Math.round(S.hp / S.maxHp * 100)}%"></div><span>❤ ${S.hp} / ${S.maxHp}</span></div>
      <div class="chips">
        ${C.block ? `<span class="chip block big">🛡 Block ${C.block}</span>` : '<span class="chip dim">no block</span>'}
        ${C.strength ? `<span class="chip buff">STR +${C.strength}</span>` : ''}
        ${C.weak ? `<span class="chip vuln">Weak ${C.weak}</span>` : ''}
        ${C.retainBlock ? '<span class="chip buff">Iron Tide</span>' : ''}
      </div>
      <div class="tidebox"><div class="tidelabel">🌊 TIDE ${C.tide}</div><div class="pips">${tidePips}</div><div class="tidenote">rises each turn · powers Tide cards</div></div>
    </div>
    <div class="versus">⚔<span>turn ${C.turn}</span></div>
    <div class="enemies">${foes.map((e, i) => enemyHTML(S, e, i)).join('')}</div>
  </section>
  <section id="handrow">
    <div class="piles">
      <div class="pile draw">🂠<b>${C.drawPile.length}</b><span>draw</span></div>
      <div class="pile discard">♻<b>${C.discardPile.length}</b><span>discard</span></div>
      <div class="pile exhaust">✦<b>${C.exhaustPile.length}</b><span>exhaust</span></div>
      <div class="targetnote">target: <b>${foes[S.selectedTarget] ? esc(foes[S.selectedTarget].name) : '—'}</b><br>click enemy / Tab</div>
    </div>
    <div class="hand">${hand || '<div class="emptyhand">hand empty — end the turn</div>'}</div>
    <div class="turnbox">
      <div class="energy"><span>${C.energy}</span><small>/ ${C.maxEnergy} ENERGY</small></div>
      <button id="endturn" data-action="endturn">END TURN ⏎</button>
      <div class="keys">keys 1–5 play · E end turn</div>
    </div>
  </section>`;
}

function mapHTML(S) {
  const W = 1220, H = 500;
  const x = (f) => 46 + f * ((W - 92) / 12);
  const y = (f, i) => {
    const n = S.map[f].length;
    return n === 1 ? H / 2 : 62 + i * ((H - 124) / (n - 1));
  };
  const onPath = (f, i) => S.path.some((p) => p.f === f && p.i === i);
  const available = (f, i) => f === S.floor + 1 && S.map[S.floor][S.nodeIndex].next.includes(i);
  let lines = '', nodes = '';
  S.map.forEach((row, f) => row.forEach((node, i) => {
    node.next.forEach((j) => {
      const hot = onPath(f, i) && onPath(f + 1, j);
      const avail = f === S.floor && i === S.nodeIndex;
      lines += `<line x1="${x(f)}" y1="${y(f, i)}" x2="${x(f + 1)}" y2="${y(f + 1, j)}" class="${hot ? 'hot' : avail ? 'avail' : ''}"/>`;
    });
  }));
  S.map.forEach((row, f) => row.forEach((node, i) => {
    const m = NODE_META[node.kind];
    const cls = ['node', node.kind, onPath(f, i) ? 'done' : '', f === S.floor && i === S.nodeIndex ? 'here' : '', available(f, i) ? 'avail' : ''].join(' ');
    nodes += `<button class="${cls}" style="left:${x(f)}px;top:${y(f, i)}px;--nc:${m.color}" ${available(f, i) ? `data-action="node" data-arg="${i}"` : 'disabled'}>
      <span class="nicon">${m.icon}</span><span class="nlabel">${f === 12 ? 'BOSS' : m.label}</span></button>`;
  }));
  const acts = ACT_NAMES.map((a, i) => `<div class="actband" style="left:${x(i * 4 + (i ? 0.5 : 0))}px;width:${x(4) - x(0)}px">${a}</div>`).join('');
  return `<section class="panel mapwrap">
    <h2>🗺 THE HARBOUR CHART</h2>
    <p class="sub">Choose your next room. The chart ends at <b class="bossred">⚙ THE HARBOUR HEART</b> — sink it to win the run. Floor ${S.floor}/12 · ❤ ${S.hp}/${S.maxHp} · 🪙 ${S.gold} · deck ${S.deck.length}</p>
    <div class="mapbox" style="width:${W}px;height:${H}px">${acts}<svg width="${W}" height="${H}">${lines}</svg>${nodes}</div>
    <div class="legend">${Object.values(NODE_META).map((m) => `<span style="color:${m.color}">${m.icon} ${m.label}</span>`).join('')}</div>
  </section>`;
}

function rewardHTML(S) {
  const R = S.reward;
  const cards = (R.choices || []).map((inst, i) =>
    `<div class="rewardslot">${cardHTML(inst, { big: true, action: R.picked ? '' : 'reward', arg: i, selected: R.pickedIndex === i })}<div class="raritytag">${cardDef(inst).rarity}</div></div>`).join('');
  return `<section class="panel center">
    <h2>${R.kind === 'boss' ? '⚙ THE HEART IS SUNK!' : R.kind === 'elite' ? '★ ELITE SUNK!' : '⚔ VICTORY!'}</h2>
    <p class="sub">Salvage: <b class="gold">🪙 +${R.gold} gold</b>${R.relic ? ` · Relic: <b>${RELICS[R.relic].icon} ${RELICS[R.relic].name}</b> — ${RELICS[R.relic].text}` : ''}${R.potion ? ` · Potion: <b>${POTIONS[R.potion].icon} ${POTIONS[R.potion].name}</b>` : ''}</p>
    <p class="sub big">Add one card to your deck:</p>
    <div class="cardrow">${cards}</div>
    <div class="btnrow">
      ${R.picked ? '' : '<button class="ghost" data-action="reward-skip">Skip card</button>'}
      <button class="primary" data-action="reward-continue" ${R.picked ? '' : 'disabled'}>${R.kind === 'boss' ? 'Claim the harbour →' : 'Back to the chart →'}</button>
    </div>
  </section>`;
}

function shopHTML(S) {
  const sh = S.shop;
  const cards = sh.cards.map((c, i) => c.sold
    ? '<div class="soldslot">SOLD</div>'
    : `<div class="rewardslot">${cardHTML(c.inst, { big: true, action: 'buy-card', arg: i, price: c.price, disabled: S.gold < c.price })}</div>`).join('');
  return `<section class="panel center">
    <h2>⚖ THE SALVAGE EXCHANGE</h2>
    <p class="sub">“Fine ledger-cards, clerk. No refunds past the tide-line.” · You hold <b class="gold">🪙 ${S.gold}</b></p>
    <div class="cardrow">${cards}</div>
    <div class="btnrow">
      ${sh.relic && !sh.relic.sold ? `<button class="offer" data-action="buy-relic" ${S.gold < sh.relic.price ? 'disabled' : ''}>${RELICS[sh.relic.id].icon} ${RELICS[sh.relic.id].name} — 🪙 ${sh.relic.price}<small>${RELICS[sh.relic.id].text}</small></button>` : ''}
      ${sh.potion && !sh.potion.sold ? `<button class="offer" data-action="buy-potion" ${S.gold < sh.potion.price ? 'disabled' : ''}>${POTIONS[sh.potion.id].icon} ${POTIONS[sh.potion.id].name} — 🪙 ${sh.potion.price}<small>${POTIONS[sh.potion.id].text}</small></button>` : ''}
      ${!sh.removed ? `<button class="offer" data-action="buy-remove" ${S.gold < 60 ? 'disabled' : ''}>✂ Remove a card — 🪙 60<small>thin the deck, draw your best</small></button>` : ''}
      <button class="primary" data-action="leave">Leave → chart</button>
    </div>
    ${S.message ? `<p class="msg">${esc(S.message)}</p>` : ''}
  </section>`;
}

function deckGridHTML(S, action, filter) {
  return `<div class="deckgrid">${S.deck.map((inst, i) => {
    if (filter && !filter(inst)) return '';
    return cardHTML(inst, { action: action || '', arg: i });
  }).join('')}</div>`;
}

function restHTML(S) {
  if (S.restMode === 'upgrade') return `<section class="panel center"><h2>🔥 UPGRADE A CARD</h2><p class="sub">Pick one card to inscribe with brass (+).</p>${deckGridHTML(S, 'rest-upgrade', (c) => !c.up)}<div class="btnrow"><button class="ghost" data-action="rest-back">← back</button></div></section>`;
  if (S.restMode === 'remove') return `<section class="panel center"><h2>✂ REMOVE A CARD</h2><p class="sub">Feed one card to the stove. A thinner deck draws its best.</p>${deckGridHTML(S, 'rest-remove')}<div class="btnrow"><button class="ghost" data-action="rest-back">← back</button></div></section>`;
  const heal = Math.round(S.maxHp * 0.3);
  return `<section class="panel center">
    <h2>🔥 REST — THE LANTERN ROOM</h2>
    <p class="sub">Dry your coat, mend the ledger. Choose one:</p>
    <div class="choicegrid">
      <button class="choice" data-action="rest-heal"><span>🛏</span><b>Rest</b><small>Heal ${heal} HP (now ${S.hp}/${S.maxHp})</small></button>
      <button class="choice" data-action="rest-mode" data-arg="upgrade"><span>⚒</span><b>Upgrade</b><small>Inscribe a card with brass (+)</small></button>
      <button class="choice" data-action="rest-mode" data-arg="remove"><span>✂</span><b>Remove</b><small>Burn a card from your deck</small></button>
    </div>
    ${S.message ? `<p class="msg">${esc(S.message)}</p>` : ''}
  </section>`;
}

function eventHTML(S) {
  const ev = S.event;
  return `<section class="panel center">
    <div class="eventicon">${ev.icon}</div>
    <h2>${esc(ev.title)}</h2>
    <p class="sub wide">${esc(ev.text)}</p>
    <div class="choicegrid">${ev.choices.map((c, i) => `<button class="choice" data-action="event" data-arg="${i}"><b>${esc(c.label)}</b><small>${esc(c.hint)}</small></button>`).join('')}</div>
    ${S.message ? `<p class="msg">${esc(S.message)}</p>` : ''}
  </section>`;
}

function titleHTML(S) {
  return `<section class="titlewrap">
    <div class="titleart"><span class="moon">☾</span><span class="gear g1">⚙</span><span class="gear g2">⚙</span><span class="ship">⛵</span><div class="waves">∿∿∿∿∿∿∿∿∿∿∿∿</div></div>
    <h1>TIDE<span>LEDGER</span></h1>
    <p class="tagline">A salvage deckbuilder on a flooded clockwork harbour. You are the tide-clerk —<br>duel the harbour automata with ledger-cards, and sink <b>THE HARBOUR HEART</b>.</p>
    <div class="howto">
      <div><b>🂠 BUILD</b><span>Win battles, draft 1 of 3 cards. Ink marks amplify hits, Ballast becomes damage, Undertow cycles your hand.</span></div>
      <div><b>⚔ READ INTENTS</b><span>Every automaton shows its next move. Block the big hit, punish the buff turn.</span></div>
      <div><b>🌊 RIDE THE TIDE</b><span>The Tide rises each turn and empowers Tide cards — stall early, flood late.</span></div>
      <div><b>🗺 CHART THE RUN</b><span>12 floors, 3 acts: battles, elites, shops, rests, events — then the boss.</span></div>
    </div>
    <button class="primary huge" data-action="start">⚓ BEGIN THE RUN</button>
    <p class="keys">mouse or keys 1–5 to play a card · E / Space ends turn · Tab switches target · run seed ${S.seed}</p>
  </section>`;
}

function endHTML(S) {
  const st = S.stats;
  const rows = [
    ['Floors cleared', `${st.floors} / 12`], ['Cards in deck', S.deck.length], ['Cards played', st.cardsPlayed],
    ['Damage dealt', st.damageDealt], ['Damage taken', st.damageTaken], ['Automatons sunk', st.kills],
    ['Gold earned', st.goldEarned], ['Relics held', S.relics.length], ['Turns fought', st.turns],
  ];
  return `<section class="panel center">
    <div class="eventicon">${S.won ? '🏆' : '🌊'}</div>
    <h2>${S.won ? 'THE HARBOUR IS YOURS, CLERK' : 'THE TIDE TAKES THE LEDGER'}</h2>
    <p class="sub">${S.won ? 'The Heart stops. Bells ring over calm water, and every debt in the harbour is settled — in your favour.' : `You reached floor ${S.floor}. The automata stamp your ledger: OVERDUE.`} · seed ${S.seed}</p>
    <div class="statsgrid">${rows.map(([k, v]) => `<div><b>${v}</b><span>${k}</span></div>`).join('')}</div>
    <div class="btnrow"><button class="primary huge" data-action="restart">↻ NEW RUN</button></div>
  </section>`;
}

function overlayHTML(S) {
  if (!S.overlay) return '';
  if (S.overlay === 'deck') return `<div class="overlay"><div class="sheet"><h2>🂠 YOUR DECK (${S.deck.length})</h2>${deckGridHTML(S)}<div class="btnrow"><button class="primary" data-action="close-overlay">Close</button></div></div></div>`;
  if (S.overlay === 'pause') return `<div class="overlay"><div class="sheet narrow"><h2>❚❚ PAUSED</h2><p class="sub">The tide waits for no clerk — but it waits for you.</p><div class="btncol">
    <button class="primary" data-action="close-overlay">Resume</button>
    <button class="ghost" data-action="mute">${S.muted ? '🔇 Sound off' : '🔊 Sound on'}</button>
    <button class="ghost" data-action="restart">↻ Abandon &amp; new run</button></div></div></div>`;
  return `<div class="overlay"><div class="sheet narrow"><h2>HOW TO PLAY</h2>
    <ul class="help">
      <li><b>Energy:</b> 3 per turn (big coral counter). Cards cost 0–3.</li>
      <li><b>Intents:</b> the pill above each enemy is its next move — plan around it.</li>
      <li><b>● Ink:</b> every hit on an inked enemy deals +Ink bonus damage. The Audit cashes Ink in.</li>
      <li><b>🛡 Ballast:</b> Block absorbs hits; Drop Anchor deals damage equal to your Block.</li>
      <li><b>☣ Rust:</b> poison for machines — ticks each enemy turn, then fades by 1.</li>
      <li><b>🌊 Tide:</b> +1 each turn; Tide cards scale with it.</li>
      <li><b>Keys:</b> 1–5 play, E/Space end turn, Tab target, D deck, Esc pause.</li>
    </ul><div class="btnrow"><button class="primary" data-action="close-overlay">Back to the harbour</button></div></div></div>`;
}

export function render(S) {
  const body =
    S.screen === 'title' ? titleHTML(S) :
    S.screen === 'map' ? mapHTML(S) :
    S.screen === 'combat' ? combatHTML(S) :
    S.screen === 'reward' ? rewardHTML(S) :
    S.screen === 'shop' ? shopHTML(S) :
    S.screen === 'rest' ? restHTML(S) :
    S.screen === 'event' ? eventHTML(S) :
    endHTML(S);
  return `${S.screen === 'title' ? '' : topbar(S)}<main>${body}</main>${overlayHTML(S)}`;
}

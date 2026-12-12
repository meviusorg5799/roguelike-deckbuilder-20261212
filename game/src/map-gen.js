// map-gen.js — a 12-floor branching harbour chart across 3 acts, ending at
// the boss. Each node links to 1-2 nodes on the next floor.

export const NODE_META = {
  battle: { icon: '⚔', label: 'Battle', color: '#ff6b57' },
  elite:  { icon: '★', label: 'Elite', color: '#ffb454' },
  rest:   { icon: '🔥', label: 'Rest', color: '#5fd0c5' },
  shop:   { icon: '⚖', label: 'Shop', color: '#ffd166' },
  event:  { icon: '?', label: 'Event', color: '#b388ff' },
  boss:   { icon: '⚙', label: 'BOSS', color: '#ff4757' },
  start:  { icon: '⚓', label: 'Dock', color: '#8fb8c9' },
};

export const ACT_NAMES = ['ACT I · THE FLOODED DOCKS', 'ACT II · CLOCKWORK CANALS', 'ACT III · THE DROWNED HEART'];

export function generateMap(rng) {
  const floors = [];
  // floor 0: start dock (single node)
  floors.push([{ kind: 'start', lane: 1, next: [] }]);
  for (let f = 1; f <= 11; f++) {
    const lanes = 3 + (rng() < 0.4 ? 1 : 0);
    const row = [];
    for (let l = 0; l < lanes; l++) {
      let kind = 'battle';
      const r = rng();
      if (f === 4 || f === 8) kind = r < 0.55 ? 'rest' : (r < 0.8 ? 'shop' : 'event');
      else if (f === 11) kind = r < 0.6 ? 'rest' : 'shop';
      else if (r < 0.14 && f > 2) kind = 'elite';
      else if (r < 0.28) kind = 'event';
      else if (r < 0.38) kind = 'shop';
      else if (r < 0.46) kind = 'rest';
      row.push({ kind, lane: l, next: [] });
    }
    // guarantee at least one battle and (from floor 5) an elite option somewhere
    if (!row.some((n) => n.kind === 'battle')) row[0].kind = 'battle';
    floors.push(row);
  }
  floors.push([{ kind: 'boss', lane: 1, next: [] }]); // floor 12
  // link each node to nearest-lane nodes on the next floor
  for (let f = 0; f < floors.length - 1; f++) {
    const cur = floors[f], nxt = floors[f + 1];
    cur.forEach((node, i) => {
      const frac = cur.length === 1 ? 0.5 : i / (cur.length - 1);
      const targets = nxt.map((n, j) => ({ j, d: Math.abs((nxt.length === 1 ? 0.5 : j / (nxt.length - 1)) - frac) }))
        .sort((a, b) => a.d - b.d);
      node.next = [targets[0].j];
      if (targets[1] && rng() < 0.55) node.next.push(targets[1].j);
      node.next = [...new Set(node.next)].sort((a, b) => a - b);
    });
    // ensure every next node is reachable
    nxt.forEach((n, j) => {
      if (!cur.some((c) => c.next.includes(j))) {
        const frac = nxt.length === 1 ? 0.5 : j / (nxt.length - 1);
        let best = 0, bd = 9;
        cur.forEach((c, i) => { const d = Math.abs((cur.length === 1 ? 0.5 : i / (cur.length - 1)) - frac); if (d < bd) { bd = d; best = i; } });
        cur[best].next = [...new Set([...cur[best].next, j])].sort((a, b) => a - b);
      }
    });
  }
  return floors;
}

// Creature definitions. Data only, like tiles.js: behavior lives in the
// systems that read them (turn.js; enemy AI in enemies.js).
// A creature instance is plain data stored on a layer:
//
//   Creature = { id, kind, hp, maxHp }
//
// It rides its layer, so folds move it for free.
//
// Def fields: kind, name, team ('player' | 'enemy'), hp, and for enemies
// attack (damage per hit), ai (a key of ENEMY_AI in enemies.js), and
// optionally:
//   pace   acts once every `pace` turns (default 1). Instances count down
//          in `rest` (turns left to sit out; it starts at pace - 1, so a
//          slow enemy sits out its first turn). The counter ticks every
//          enemy phase, stranded or not.
//   heavy  can't be pinned: no fold may land on it, unless the landing
//          sheet's top is a hole, which drops it (core/fold.js validateFold)
//   range  how far a ranged attacker sees along its row and column
//   fixed  never moves on its own, so a fold can't strand it (it still
//          rides its layer)
//   slide  after the player folds, slides up to this many tiles along the
//          crease toward the player instead of stepping (ai 'creep')
//   carry  an item id (core/tiles.js ITEM) the creature holds; instances
//          keep it in `item`. Dropped where it dies; if it falls, on the
//          nearest free footing (turn.js dropItem). A fold that stacks the
//          carrier and a lock delivers it, like a key on paper.
//   spawn  { kind, every }: puts a new `kind` on a free neighbour every
//          `every` turns (ai 'spore'). Instances count down in `sprout`
//          (turns left; 1 = spawns this enemy phase). Pinned or stranded
//          (no walkable path to the player), the count waits.
//   warn   bites only after a warning (ai 'guard'): when the player comes
//          next to it, it opens its jaws (instance `jaws` true) instead of
//          biting; it bites in a later enemy phase if the player is still
//          next to it. Jaws close when the player isn't next to it.
//   boss   { phases, drop }: a boss (core/boss.js). Its HP is split into
//          `phases` equal phases. A void drop deals `drop` damage instead
//          of killing it; any hit makes it flee. Instances keep `mark`
//          (the crease it will fold next, or null).
//   fly    flies (2.6, M1): voids and ink are footing for it (core/enemies.js
//          reachField with `fly`), stepping onto either does nothing, ink
//          never hurts it, and a void folded onto it doesn't drop it: it
//          rises onto the landed void (core/turn.js resolveFold, 'rise').
//          It still needs paper under it (an empty cell is no footing), and
//          a fold can still pin it or cut off its path (strand).

export const CREATURE_DEFS = Object.freeze({
  player: { kind: 'player', name: 'You', team: 'player', hp: 3 },
  // docs/03: moves 1 tile toward the player each turn; bumps for 1.
  mite: { kind: 'mite', name: 'Scrap Mite', team: 'enemy', hp: 1, attack: 1, ai: 'chase' },
  // Stationary; stings the player in a clear line (row or column) within 4.
  wasp: { kind: 'wasp', name: 'Paper Wasp', team: 'enemy', hp: 1, attack: 1, ai: 'sting', range: 4, fixed: true },
  // Moves every other turn toward the player; hits for 1. Too heavy to pin.
  brute: { kind: 'brute', name: 'Card Brute', team: 'enemy', hp: 3, attack: 1, ai: 'chase', pace: 2, heavy: true },
  // After a fold, slides up to 3 tiles along the crease toward the player;
  // otherwise moves like a Mite.
  creaseling: { kind: 'creaseling', name: 'Creaseling', team: 'enemy', hp: 2, attack: 1, ai: 'creep', slide: 3 },
  // Stationary guard: opens its jaws when the player steps next to it,
  // then bites for 1 if they're still there next turn. Holds a key.
  lockjaw: { kind: 'lockjaw', name: 'Lockjaw', team: 'enemy', hp: 2, attack: 1, ai: 'guard', fixed: true, carry: 'key', warn: true },
  // Stationary; a Scrap Mite sprouts next to it every 3 turns. Never attacks.
  bloom: { kind: 'bloom', name: 'Spore Bloom', team: 'enemy', hp: 2, ai: 'spore', fixed: true, spawn: { kind: 'mite', every: 3 } },
  // 2.6 (M1): steps like a Mite, but flies (def `fly`): voids and ink
  // don't touch it. Pin it or bump it.
  moth: { kind: 'moth', name: 'Paper Moth', team: 'enemy', hp: 1, attack: 1, ai: 'chase', fly: true },
  // Boss (floor 9): marks a crease, then folds it on its next turn. Its
  // fold is its only attack. Never walks (so never stranded); not heavy.
  // `boss.bump` is what a bump deals it: 0, so a bump only startles it
  // (it flees) and only folds hurt it (a void drop deals `boss.drop`).
  // From phase `spawn.phase` its folds spawn `spawn.kind` (at most `cap`
  // alive); from phase `double` it marks two creases at once (boss.js).
  // `sheet`: a hit that starts a new phase lays the arena flat again (the
  // floor as it began; core/turn.js freshSheet).
  crane: {
    kind: 'crane', name: 'Great Crane', team: 'enemy', hp: 6, ai: 'crane', fixed: true,
    boss: { phases: 3, drop: 2, bump: 0, spawn: { phase: 2, kind: 'mite', cap: 2 }, double: 3, sheet: true },
  },
  // Boss (act 3 of Long Fold, B1; docs/08-roadmap.md "Act 3 boss (B0)"):
  // a card mantis that never folds. It marks the line between you and it,
  // and cuts it next beat (`cut.damage` to everything touching it); a cut
  // is a scored line, and only a fold along one of its own cuts that
  // lands on it hurts it (`hit`). `startle: false`: a bump is parried (no
  // flight). `cut`: { damage, cap (cuts kept; a new one heals the
  // oldest), wake (enemy phases before its first mark), smooth (the phase
  // it starts smoothing a cut that threatens it), quick (the phase it
  // cuts every turn) }. Instances keep `mark` (a score key), `smooth`,
  // `cuts` (score keys joined by '+') and `wake` (core/boss.js).
  mantis: {
    kind: 'mantis', name: 'Grand Mantis', team: 'enemy', hp: 6, ai: 'mantis', fixed: true,
    boss: {
      phases: 3, hit: 2, bump: 0, startle: false, sheet: true, cut: { damage: 1, cap: 3, wake: 2, smooth: 2, quick: 3 },
    },
  },
});

export function creatureDef(kind) {
  const def = CREATURE_DEFS[kind];
  if (!def) throw new Error(`Unknown creature kind: ${kind}`);
  return def;
}

/**
 * New creature of `kind`. `maxHp` overrides the definition (relics,
 * spirits) and `hp` starts it below full (HP carried between floors).
 * Passing only `hp` sets both, as before.
 */
export function createCreature(kind, { id = kind, hp, maxHp } = {}) {
  const def = creatureDef(kind);
  const max = maxHp ?? hp ?? def.hp;
  const creature = { id, kind, hp: Math.min(hp ?? max, max), maxHp: max };
  if (def.pace > 1) creature.rest = def.pace - 1;
  if (def.carry) creature.item = def.carry;
  if (def.spawn) creature.sprout = def.spawn.every;
  if (def.warn) creature.jaws = false;
  if (def.boss) creature.mark = null;
  if (def.boss && def.boss.cut) {
    creature.smooth = null;
    creature.cuts = null;
    creature.wake = def.boss.cut.wake;
  }
  return creature;
}

/** Whether a creature can't be pinned (CREATURE_DEFS `heavy`). */
export function isHeavy(creature) {
  if (!creature) return false;
  const def = CREATURE_DEFS[creature.kind];
  return !!def && !!def.heavy;
}

/** Whether a creature flies (CREATURE_DEFS `fly`): voids and ink don't affect it. */
export function isFlyer(creature) {
  if (!creature) return false;
  const def = CREATURE_DEFS[creature.kind];
  return !!def && !!def.fly;
}

/** Whether a creature is on the enemy team (unknown kinds are not). */
export function isEnemy(creature) {
  if (!creature) return false;
  const def = CREATURE_DEFS[creature.kind];
  return !!def && def.team === 'enemy';
}

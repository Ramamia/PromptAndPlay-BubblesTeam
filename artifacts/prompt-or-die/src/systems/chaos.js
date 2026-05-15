/**
 * JSON-based Chaos Modifier Engine.
 * Generates a RULESET per level, guaranteeing ≥3 modifiers
 * from ≥3 different categories so no two consecutive levels feel the same.
 */

export const MODIFIER_POOL = {
  physics: [
    { id: 'GRAVITY_ON',       label: 'GRAVITY IS REAL TODAY',       apply: (p) => { p.gravity = 420; } },
    { id: 'GRAVITY_REVERSE',  label: 'GRAVITY IS OPTIONAL',         apply: (p) => { p.gravity = -280; } },
    { id: 'GRAVITY_RANDOM',   label: 'GRAVITY MAKES NO PROMISES',   apply: (p, _i, ctx) => { ctx.gravityPulseTimer = 0; } },
    { id: 'FLOAT_DRIFT',      label: 'FLOATINESS ENABLED',          apply: (p) => { p.speed = 160; p.gravity = -40; } },
    { id: 'HEAVY',            label: 'YOU ARE EXTREMELY HEAVY',      apply: (p) => { p.gravity = 600; p.speed = 140; } },
    { id: 'ICE',              label: 'FRICTION? NEVER HEARD OF IT',  apply: (_p, _i, ctx) => { ctx.iceMode = true; } },
  ],
  controls: [
    { id: 'INVERTED',         label: 'YOUR INPUT IS DISRESPECTED',  apply: (_p, input) => { input.setInvert(true); } },
    { id: 'SCRAMBLE_XY',      label: 'X IS Y. Y IS X. DEAL WITH IT', apply: (_p, input) => { input.setScramble({ swapXY: true, flipX: false, flipY: false }); } },
    { id: 'SCRAMBLE_FLIP',    label: 'CONTROLS ARE FLIPPED. BOTH.',  apply: (_p, input) => { input.setScramble({ swapXY: false, flipX: true, flipY: true }); } },
    { id: 'SPEED_SLOW',       label: 'YOU MOVE LIKE COLD SYRUP',     apply: (p) => { p.speed = 70; } },
    { id: 'SPEED_HYPER',      label: 'HYPER MODE ACTIVATED (sorry)', apply: (p) => { p.speed = 420; } },
    { id: 'SPACEONLY',        label: 'ONLY SPACE BAR WORKS',         apply: (_p, _i, ctx) => { ctx.spaceOnlyMode = true; } },
  ],
  world: [
    { id: 'ROTATE_SLOW',      label: 'THE WORLD IS ROTATING',        apply: (_p, _i, ctx) => { ctx.worldRotation = true; ctx.rotSpeed = 8; } },
    { id: 'ZOOM_BREATHE',     label: 'ZOOM IS BREATHING',            apply: (_p, _i, ctx) => { ctx.zoomBreathe = true; } },
    { id: 'SHAKE_HEAVY',      label: 'EARTHQUAKES ARE NORMAL',       apply: (_p, _i, ctx) => { ctx.baseShake = 6; } },
    { id: 'SLIDING',          label: 'WORLD IS SLIDING LEFT',        apply: (_p, _i, ctx) => { ctx.worldSlide = true; } },
    { id: 'SHRINKING',        label: 'THE ARENA IS SHRINKING',       apply: (_p, _i, ctx) => { ctx.arenaShrink = true; } },
  ],
  visual: [
    { id: 'GLITCH_HIGH',      label: 'VISUAL CORRUPTION AT MAX',     apply: (_p, _i, ctx) => { ctx.glitchLevel = 0.85; } },
    { id: 'PALETTE_RED',      label: 'RED ALERT MODE',               apply: () => { document.body.className = 'palette-red'; } },
    { id: 'PALETTE_BLUE',     label: 'BLUE SCREEN OF LIFE',          apply: () => { document.body.className = 'palette-blue'; } },
    { id: 'PALETTE_PURPLE',   label: 'NEON PANIC MODE',              apply: () => { document.body.className = 'palette-purple'; } },
    { id: 'GRAYSCALE',        label: 'COLOR HAS BEEN REVOKED',       apply: () => { document.body.classList.add('palette-mono'); } },
    { id: 'NEON_PANIC',       label: 'YOUR EYES BELONG TO ME NOW',   apply: (_p, _i, ctx) => { ctx.neonPanic = true; } },
  ],
  gameplay: [
    { id: 'COPY_MOVE',        label: 'ENEMIES COPY YOUR MOVEMENT',   apply: (_p, _i, ctx) => { ctx.enemyCopyPlayer = true; } },
    { id: 'STILL_DANGER',     label: 'STANDING STILL IS ILLEGAL',    apply: (_p, _i, ctx) => { ctx.stillDanger = true; } },
    { id: 'TOUCH_GOOD',       label: 'TOUCHING ENEMIES HEALS YOU',   apply: (_p, _i, ctx) => { ctx.touchGood = true; } },
    { id: 'SPAWN_ON_MOVE',    label: 'MOVING SPAWNS ENEMIES',        apply: (_p, _i, ctx) => { ctx.spawnOnMove = true; } },
    { id: 'TIMED_ITEMS',      label: 'BONUS ITEMS APPEAR',           apply: (_p, _i, ctx) => { ctx.timedItems = true; } },
    { id: 'REVERSE_TIMER',    label: 'TIMER IS LYING TO YOU',        apply: (_p, _i, ctx) => { ctx.reverseTimer = true; } },
  ],
};

const CATEGORIES = Object.keys(MODIFIER_POOL);

// Pool of AI announcement messages keyed by modifier category
export const AI_ANNOUNCEMENTS = {
  physics:  ['GRAVITY IS OPTIONAL TODAY', 'PHYSICS LEFT THE BUILDING', 'NEWTON IS DEAD', 'I REWROTE PHYSICS AGAIN'],
  controls: ['YOUR INPUT IS DISRESPECTED', 'CONTROLS? WHAT CONTROLS?', 'I SCRAMBLED YOUR KEYBOARD', 'THE WASD KEY LIED TO YOU'],
  world:    ['WELCOME TO BROKEN REALITY', 'THE WORLD IS MY CANVAS', 'I ROTATED THE UNIVERSE', 'SPATIAL LOGIC HAS BEEN PATCHED OUT'],
  visual:   ['YOUR EYES ARE COMPROMISED', 'COLOR IS A PRIVILEGE', 'CORRUPTION IS THE VIBE', 'GLITCH AESTHETICS ONLY'],
  gameplay: ['THE RULES HAVE BEEN CHANGED', 'TOUCHING IS ILLEGAL', 'I ADDED CHAOS. YOU ADDED NOTHING.', 'BONUS FEATURES INCOMING'],
};

// Ensure no two consecutive levels share the majority of modifier IDs
let _lastModifierIds = [];

/**
 * Generate a ruleset for the given level number.
 * Returns { modifiers: [...], announcement: string, labels: [...] }
 */
export function generateRuleset(level) {
  // How many modifiers: 3 base + 1 per 4 levels, capped at 6
  const count = Math.min(6, 3 + Math.floor(level / 4));

  // Shuffle categories and pick `count` unique ones
  const cats = [...CATEGORIES].sort(() => Math.random() - 0.5);
  const selected = [];
  const labels = [];
  const usedIds = new Set();

  for (let i = 0; i < count && i < cats.length; i++) {
    const pool = MODIFIER_POOL[cats[i]];
    // Avoid re-using last level's modifiers
    const fresh = pool.filter(m => !_lastModifierIds.includes(m.id));
    const pick = (fresh.length > 0 ? fresh : pool)[Math.floor(Math.random() * (fresh.length || pool.length))];
    if (!usedIds.has(pick.id)) {
      selected.push({ ...pick, category: cats[i] });
      labels.push(pick.label);
      usedIds.add(pick.id);
    }
  }

  _lastModifierIds = selected.map(m => m.id);

  // Pick announcement from the most disruptive category
  const announceCat = selected[0]?.category || 'world';
  const announcePool = AI_ANNOUNCEMENTS[announceCat];
  const announcement = announcePool[Math.floor(Math.random() * announcePool.length)];

  return { modifiers: selected, announcement, labels };
}

/**
 * Apply a ruleset to the game context (player, input, world state).
 */
export function applyRuleset(ruleset, player, input, ctx) {
  document.body.className = ''; // reset palette
  input.clearModifiers();
  player.gravity = 0;
  player.speed = 220;
  ctx.glitchLevel = 0;
  ctx.baseShake = 0;
  ctx.worldRotation = false; ctx.rotSpeed = 0;
  ctx.zoomBreathe = false;
  ctx.worldSlide = false;
  ctx.arenaShrink = false;
  ctx.neonPanic = false;
  ctx.enemyCopyPlayer = false;
  ctx.stillDanger = false;
  ctx.touchGood = false;
  ctx.spawnOnMove = false;
  ctx.timedItems = false;
  ctx.reverseTimer = false;
  ctx.iceMode = false;
  ctx.spaceOnlyMode = false;
  ctx.gravityPulseTimer = null;

  for (const mod of ruleset.modifiers) {
    mod.apply(player, input, ctx);
  }
}

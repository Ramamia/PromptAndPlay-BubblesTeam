import { Audio } from '../engine/audio.js';

/**
 * Prompt AI Interpreter — comedic chaos engine.
 * The AI intercepts your word, rejects its literal use,
 * and transforms it into humorous chaotic side effects.
 */

const AI_PERSONALITIES = [
  '"oh wow you survived. barely."',
  '"this is not a bug. it\'s your skill issue."',
  '"you are not in control here."',
  '"i removed gravity because i felt like it."',
  '"do you even know what you\'re doing? no."',
  '"that was pathetic. try again, maybe."',
  '"i\'m not angry. i\'m just disappointed. and angry."',
  '"your prompt has been received and ignored."',
  '"hm. interesting choice. wrong, but interesting."',
];

const PROMPT_EFFECTS = {
  gun:      { msg: '> BANANA CANNON EQUIPPED (not a gun)', effect: 'banana_cannon' },
  bomb:     { msg: '> CONFETTI DETONATED. ur welcome', effect: 'confetti' },
  help:     { msg: '> no ❤️  (shield anyway, you\'re desperate)', effect: 'shield' },
  freeze:   { msg: '> TIME FROZEN. UI CONTINUES SCREAMING.', effect: 'freeze_chaos' },
  god:      { msg: '> GOD MODE: +invincible. -controls. sorry.', effect: 'god_mode' },
  fast:     { msg: '> HYPERSPEED ENABLED. good luck stopping.', effect: 'fast' },
  slow:     { msg: '> ah yes. slow. very strategic.', effect: 'slow' },
  shield:   { msg: '> SHIELD: yes. just yes.', effect: 'shield' },
  stop:     { msg: '> STOP: no. nothing stops. not even me.', effect: 'freeze_chaos' },
  please:   { msg: '> politeness detected. here\'s a shield. weirdo.', effect: 'shield' },
  kill:     { msg: '> i\'m already dead inside. here\'s confetti.', effect: 'confetti' },
  money:    { msg: '> COINS MATERIALISED. from where? don\'t ask.', effect: 'coins' },
  coins:    { msg: '> fine. coins. you earned nothing.', effect: 'coins' },
  fly:      { msg: '> gravity revoked. temporarily. mostly.', effect: 'fly' },
  die:      { msg: '> NOT TODAY. also rude.', effect: 'shield' },
  cheat:    { msg: '> lol. lmao. here\'s a banana cannon anyway.', effect: 'banana_cannon' },
  pizza:    { msg: '> PIZZA.EXE NOT FOUND. confetti instead.', effect: 'confetti' },
  skip:     { msg: '> skip? SKIP?? okay fine. 5 second freeze.', effect: 'freeze_chaos' },
  no:       { msg: '> "no" — invalid command. chaos incoming.', effect: 'chaos_wave' },
  yes:      { msg: '> great. here\'s a speed boost. chaos was cheaper.', effect: 'fast' },
  big:      { msg: '> you are now briefly invincible. big enough?', effect: 'invincible' },
  tiny:     { msg: '> you are now slower. much smaller brain energy.', effect: 'slow' },
};

export const EFFECT_HANDLERS = {
  banana_cannon: (player, ctx, hud) => {
    ctx.bananaProjectiles = Array.from({ length: 8 }, () => ({
      x: player.x, y: player.y,
      vx: (Math.random() - 0.5) * 300,
      vy: (Math.random() - 0.5) * 300,
      life: 4, col: `hsl(${Math.random() * 60 + 30},100%,55%)`,
    }));
    hud.showAnnounce('🍌 BANANA CANNON FIRED', []);
    setTimeout(() => hud.hideAnnounce(), 1000);
  },
  confetti: (_player, ctx, hud) => {
    ctx.confettiParticles = Array.from({ length: 60 }, () => ({
      x: Math.random() * 800, y: Math.random() * 500,
      vx: (Math.random() - 0.5) * 200, vy: -100 - Math.random() * 200,
      col: `hsl(${Math.random() * 360},100%,60%)`,
      size: 4 + Math.random() * 6, life: 3,
    }));
    hud.showAnnounce('🎉 CONFETTI EVENT', []);
    setTimeout(() => hud.hideAnnounce(), 1000);
  },
  shield: (player) => { player.activateShield(5); Audio.prompt(); },
  freeze_chaos: (_player, ctx) => {
    ctx.timeFrozen = true;
    ctx.glitchLevel = 0.9;
    setTimeout(() => { ctx.timeFrozen = false; ctx.glitchLevel = ctx._baseGlitch || 0; }, 3000);
    Audio.chaos();
  },
  god_mode: (player) => {
    player.activateInvincible(5);
    player.speed = 50;
    setTimeout(() => { player.speed = 220; }, 5000);
    Audio.chaos();
  },
  fast: (player) => { player.activateFast(4); Audio.prompt(); },
  slow: (player) => {
    player.speed = 60;
    setTimeout(() => { player.speed = 220; }, 4000);
    Audio.chaos();
  },
  invincible: (player) => { player.activateInvincible(4); Audio.prompt(); },
  coins: (_player, _ctx, _hud, economy) => { economy.addCoins(20); Audio.coin(); },
  fly: (player) => { player.gravity = -200; setTimeout(() => { player.gravity = 0; }, 4000); Audio.prompt(); },
  chaos_wave: (_player, ctx) => {
    ctx.glitchLevel = 1.0;
    ctx.baseShake = 12;
    setTimeout(() => { ctx.glitchLevel = ctx._baseGlitch || 0; ctx.baseShake = 0; }, 2000);
    Audio.chaos();
  },
};

export function interpretPrompt(word, player, ctx, hud, economy) {
  Audio.init();
  const def = PROMPT_EFFECTS[word] || {
    msg: `> "${word}" detected. chaos multiplied. you asked for it.`,
    effect: ['confetti','fast','slow','banana_cannon','chaos_wave'][Math.floor(Math.random() * 5)],
  };
  const handler = EFFECT_HANDLERS[def.effect];
  if (handler) handler(player, ctx, hud, economy);
  return def.msg;
}

export function getAIPersonality() {
  return AI_PERSONALITIES[Math.floor(Math.random() * AI_PERSONALITIES.length)];
}

export const WIN_TAUNTS = [
  '"oh wow you survived. barely."',
  '"you got lucky. i\'ll fix that next round."',
  '"nice. pathetic, but nice."',
  '"i just let you win. this time."',
  '"congratulations. here\'s coins you don\'t deserve."',
  '"that was almost impressive. almost."',
  '"you survived. i\'m choosing to be annoyed."',
  '"fine. you win this one. don\'t get used to it."',
  '"error: player should not have won. investigating."',
  '"i\'ll make the next one worse. consider this a warning."',
  '"you passed. i\'ll pretend i didn\'t notice."',
  '"technically a win. morally? debatable."',
];

export const LOSE_TAUNTS = [
  '"this is not a bug. it\'s your skill issue."',
  '"i expected that. did you?"',
  '"maybe try moving? or not. doesn\'t matter."',
  '"you died. i\'m not sorry."',
  '"heart removed. because. that\'s why."',
  '"was that supposed to be a strategy?"',
  '"i\'ve seen better play from a null pointer."',
  '"TERMINATED. duration: embarrassing."',
  '"you had one job. one. job."',
  '"SKILL_MISSING error confirmed again."',
  '"the physics did exactly what they were supposed to do."',
  '"i didn\'t even need to cheat that time."',
];

export const GAMEOVER_TAUNTS = [
  '"system failure. user failure. same thing."',
  '"you ran out of hearts. i have no heart. we\'re different."',
  '"PROCESS TERMINATED. reason: incompetence."',
  '"reboot and try again. or don\'t. i don\'t care."',
  '"all hearts depleted. even i\'m a little impressed by that."',
  '"FATAL ERROR: player.skill = 0."',
  '"game over. i\'ve already moved on."',
  '"you fought valiantly. no you didn\'t."',
];

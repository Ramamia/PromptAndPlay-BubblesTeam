import { Audio } from '../engine/audio.js';

/**
 * Prompt AI Interpreter — comedic chaos engine.
 * Multiple randomised outcomes per keyword so it feels unpredictable.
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

// Each keyword now has an array of possible outcomes — picked randomly each time
const PROMPT_EFFECTS = {
  gun: [
    { msg: '> BANANA CANNON EQUIPPED (not a gun)',        effect: 'banana_cannon' },
    { msg: '> RUBBER DUCK SHOOTER activated. quack.',     effect: 'banana_cannon' },
    { msg: '> GLITCH LASER POINTER deployed. useless.',   effect: 'chaos_wave' },
    { msg: '> CONFETTI BLASTER armed. extremely tactical.',effect: 'confetti' },
    { msg: '> BROKEN PIXEL RIFLE. it\'s just pixels.',    effect: 'banana_cannon' },
  ],
  bomb: [
    { msg: '> CONFETTI DETONATED. ur welcome',            effect: 'confetti' },
    { msg: '> EXPLOSION? no. chaos instead.',             effect: 'chaos_wave' },
    { msg: '> BIRTHDAY BOMB deployed. happy chaos.',      effect: 'confetti' },
  ],
  help: [
    { msg: '> no ❤️  (shield anyway, you\'re desperate)', effect: 'shield' },
    { msg: '> help.exe has crashed. here\'s a shield.',   effect: 'shield' },
    { msg: '> HELPDESK TICKET #9999: ignored. shield bonus.', effect: 'shield' },
  ],
  freeze: [
    { msg: '> TIME FROZEN. UI CONTINUES SCREAMING.',      effect: 'freeze_chaos' },
    { msg: '> FREEZE_WORLD called. you\'re welcome.',     effect: 'freeze_chaos' },
    { msg: '> ice mode activated. very cool. literally.', effect: 'freeze_chaos' },
  ],
  god: [
    { msg: '> GOD MODE: +invincible. -controls. sorry.',  effect: 'god_mode' },
    { msg: '> divinity granted. movement: optional.',     effect: 'god_mode' },
    { msg: '> i made you a god. a bad one.',              effect: 'god_mode' },
  ],
  fast: [
    { msg: '> HYPERSPEED ENABLED. good luck stopping.',   effect: 'fast' },
    { msg: '> velocity++. you asked for it.',             effect: 'fast' },
    { msg: '> TURBO MODE. brace yourself.',               effect: 'fast' },
  ],
  slow: [
    { msg: '> ah yes. slow. very strategic.',             effect: 'slow' },
    { msg: '> speed_cap = 0.3. enjoy the crawl.',         effect: 'slow' },
    { msg: '> MOLASSES MODE activated. wow.',             effect: 'slow' },
  ],
  shield: [
    { msg: '> SHIELD: yes. just yes.',                    effect: 'shield' },
    { msg: '> FORCE FIELD deployed. don\'t waste it.',    effect: 'shield' },
    { msg: '> protection = maximum. skill = minimum.',    effect: 'shield' },
  ],
  stop: [
    { msg: '> STOP: no. nothing stops. not even me.',     effect: 'freeze_chaos' },
    { msg: '> stopping everything. even time. rude.',     effect: 'freeze_chaos' },
  ],
  please: [
    { msg: '> politeness detected. here\'s a shield. weirdo.', effect: 'shield' },
    { msg: '> manners! rare. here\'s a gift.',            effect: 'coins' },
    { msg: '> magic word worked. once.',                  effect: 'shield' },
  ],
  kill: [
    { msg: '> i\'m already dead inside. here\'s confetti.', effect: 'confetti' },
    { msg: '> kill.exe: access denied. chaos instead.',   effect: 'chaos_wave' },
    { msg: '> murder attempt blocked. confetti deployed.', effect: 'confetti' },
  ],
  money: [
    { msg: '> COINS MATERIALISED. from where? don\'t ask.', effect: 'coins' },
    { msg: '> capitalism module loaded. +coins.',         effect: 'coins' },
    { msg: '> financial aid granted. barely.',            effect: 'coins' },
  ],
  coins: [
    { msg: '> fine. coins. you earned nothing.',          effect: 'coins' },
    { msg: '> coin_shower.exe running.',                  effect: 'coins' },
    { msg: '> begging detected. coins granted.',          effect: 'coins' },
  ],
  fly: [
    { msg: '> gravity revoked. temporarily. mostly.',     effect: 'fly' },
    { msg: '> FLIGHT ENABLED. landing: your problem.',    effect: 'fly' },
    { msg: '> you now float. i regret this already.',     effect: 'fly' },
  ],
  die: [
    { msg: '> NOT TODAY. also rude.',                     effect: 'shield' },
    { msg: '> death.exe: not found. shield instead.',     effect: 'shield' },
    { msg: '> morbid. here\'s invincibility. ironic.',    effect: 'invincible' },
  ],
  cheat: [
    { msg: '> lol. lmao. here\'s a banana cannon anyway.', effect: 'banana_cannon' },
    { msg: '> cheat codes? in MY game? confetti for that.', effect: 'confetti' },
    { msg: '> cheat detected. chaos penalty applied.',    effect: 'chaos_wave' },
  ],
  pizza: [
    { msg: '> PIZZA.EXE NOT FOUND. confetti instead.',    effect: 'confetti' },
    { msg: '> pizzaError: topping_not_installed.',         effect: 'chaos_wave' },
    { msg: '> no pizza. only suffering. and fast mode.',  effect: 'fast' },
  ],
  skip: [
    { msg: '> skip? SKIP?? okay fine. 5 second freeze.',  effect: 'freeze_chaos' },
    { msg: '> skipping detected. chaos penalty.',         effect: 'chaos_wave' },
  ],
  no: [
    { msg: '> "no" — invalid command. chaos incoming.',   effect: 'chaos_wave' },
    { msg: '> negative detected. extra chaos loaded.',    effect: 'chaos_wave' },
    { msg: '> no? NO?? CHAOS.',                           effect: 'chaos_wave' },
  ],
  yes: [
    { msg: '> great. here\'s a speed boost. chaos was cheaper.', effect: 'fast' },
    { msg: '> yes! enthusiastic. and chaotic.',           effect: 'chaos_wave' },
    { msg: '> agreement received. fast mode granted.',    effect: 'fast' },
  ],
  big: [
    { msg: '> you are now briefly invincible. big enough?', effect: 'invincible' },
    { msg: '> SIZE OVERFLOW. invincibility as compensation.', effect: 'invincible' },
    { msg: '> big brain? no. big shield.',                effect: 'shield' },
  ],
  tiny: [
    { msg: '> you are now slower. much smaller brain energy.', effect: 'slow' },
    { msg: '> MINIATURISE.exe applied. crawl mode: on.',  effect: 'slow' },
  ],
  fire: [
    { msg: '> FIRE DEPARTMENT CALLED. chaos instead.',    effect: 'chaos_wave' },
    { msg: '> flame mode: unavailable. here\'s fast.',    effect: 'fast' },
    { msg: '> FIRED. from what? your dignity.',           effect: 'confetti' },
  ],
  jump: [
    { msg: '> JUMP: gravity is a suggestion anyway.',     effect: 'fly' },
    { msg: '> anti-gravity patch applied.',               effect: 'fly' },
  ],
  run:  [
    { msg: '> TURBO MODULE: online. regretting this.',    effect: 'fast' },
    { msg: '> running detected. more running applied.',   effect: 'fast' },
  ],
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
  const variants = PROMPT_EFFECTS[word];
  const def = variants
    ? variants[Math.floor(Math.random() * variants.length)]
    : {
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

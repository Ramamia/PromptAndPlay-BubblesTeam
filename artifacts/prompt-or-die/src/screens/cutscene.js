import { Audio } from '../engine/audio.js';

/**
 * Animated intro cutscene — 7 frames, 2s each.
 * Richly drawn with city background, desk scene,
 * AI dialogue, whip battle, and vortex digitization.
 */

const FRAME_DURATION = 2.0;
const TOTAL_FRAMES = 7;

export class Cutscene {
  constructor(renderer) {
    this.renderer = renderer;
    this.frame = 0;
    this.frameTimer = 0;
    this.done = false;
    this._t = 0;
    this._played = new Set();
    this._dialogueStep = 0;
    this._dialogueTimer = 0;
  }

  reset() {
    this.frame = 0;
    this.frameTimer = 0;
    this.done = false;
    this._t = 0;
    this._played = new Set();
    this._dialogueStep = 0;
    this._dialogueTimer = 0;
  }

  update(dt) {
    if (this.done) return;
    this._t += dt;
    this.frameTimer += dt;
    this._dialogueTimer += dt;

    if (!this._played.has(this.frame)) {
      this._played.add(this.frame);
      this._playSoundForFrame(this.frame);
    }

    if (this.frameTimer >= FRAME_DURATION) {
      this.frameTimer = 0;
      this.frame++;
      this._dialogueStep = 0;
      this._dialogueTimer = 0;
      if (this.frame >= TOTAL_FRAMES) this.done = true;
    }
  }

  _playSoundForFrame(f) {
    Audio.init();
    if (f === 0) { /* typing handled in draw */ }
    if (f === 1) setTimeout(() => Audio.chaos(), 200);
    if (f === 2) { Audio.error(); setTimeout(() => Audio.error(), 400); }
    if (f === 3) { Audio.binary(); setTimeout(() => Audio.binary(), 600); }
    if (f === 4) { Audio.binary(); setTimeout(() => Audio.angry(), 700); }
    if (f === 5) { setTimeout(() => Audio.whip(), 500); setTimeout(() => Audio.zap(), 900); }
    if (f === 6) { Audio.whoosh(); setTimeout(() => Audio.digitize(), 400); }
  }

  draw() {
    const { renderer: r } = this;
    const { ctx, W, H } = r;
    r.beginFrame(0.016);

    const ft = this.frameTimer / FRAME_DURATION;

    if (this.frame === 0) this._drawFrame0(ctx, W, H, ft, r);
    else if (this.frame === 1) this._drawFrame1(ctx, W, H, ft, r);
    else if (this.frame === 2) this._drawFrame2(ctx, W, H, ft, r);
    else if (this.frame === 3) this._drawFrame3(ctx, W, H, ft, r);
    else if (this.frame === 4) this._drawFrame4(ctx, W, H, ft, r);
    else if (this.frame === 5) this._drawFrame5(ctx, W, H, ft, r);
    else if (this.frame === 6) this._drawFrame6(ctx, W, H, ft, r);

    // Frame progress dots
    for (let i = 0; i < TOTAL_FRAMES; i++) {
      ctx.fillStyle = i < this.frame ? '#00ff88' : i === this.frame ? `rgba(0,255,136,${0.5 + 0.5 * Math.sin(this._t * 6)})` : 'rgba(255,255,255,0.12)';
      ctx.beginPath();
      ctx.arc(W / 2 - TOTAL_FRAMES * 10 + i * 20 + 10, H - 14, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    r.endFrame(0.016, this.frame >= 2 ? 0.12 : 0);
  }

  // Frame 0: Establishing shot — night city, player at desk
  _drawFrame0(ctx, W, H, ft, r) {
    r.drawNightBackground(this._t);
    const cx = W / 2 + 30;
    const cy = H * 0.58;

    // Room floor
    ctx.fillStyle = '#0d0820';
    ctx.fillRect(0, H * 0.65, W, H);

    // Bookshelf in background
    ctx.fillStyle = '#1a1000';
    ctx.fillRect(W * 0.05, H * 0.35, W * 0.12, H * 0.32);
    ctx.fillStyle = '#8B4513';
    for (let i = 0; i < 5; i++) {
      const colors = ['#aa2222','#2244aa','#22aa44','#aaaa22','#aa44aa'];
      ctx.fillStyle = colors[i];
      ctx.fillRect(W * 0.06 + i * W * 0.02, H * 0.38, W * 0.018, H * 0.1);
    }

    // Window with city view
    ctx.fillStyle = '#050515';
    ctx.fillRect(W * 0.68, H * 0.28, W * 0.22, H * 0.3);
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 4;
    ctx.strokeRect(W * 0.68, H * 0.28, W * 0.22, H * 0.3);
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W * 0.79, H * 0.28);
    ctx.lineTo(W * 0.79, H * 0.58);
    ctx.moveTo(W * 0.68, H * 0.43);
    ctx.lineTo(W * 0.90, H * 0.43);
    ctx.stroke();
    // City lights in window
    const cityColors = ['#ff8800','#ffcc00','#44aaff','#ff4400'];
    for (let i = 0; i < 20; i++) {
      ctx.fillStyle = cityColors[i % 4];
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(this._t * 0.5 + i);
      ctx.fillRect(W * 0.69 + (i % 8) * W * 0.025, H * 0.32 + Math.floor(i / 8) * H * 0.08, 5, 4);
    }
    ctx.globalAlpha = 1;

    // Desk
    ctx.fillStyle = '#2a1800';
    ctx.fillRect(cx - 200, cy + 45, 400, 18);
    ctx.fillStyle = '#3d2200';
    ctx.fillRect(cx - 198, cy + 43, 396, 5);

    // Desk legs
    ctx.fillStyle = '#1a0e00';
    ctx.fillRect(cx - 190, cy + 60, 12, H - cy - 60);
    ctx.fillRect(cx + 178, cy + 60, 12, H - cy - 60);

    // Monitor
    r.drawMonitor(cx - 65, cy - 95, 130, 90, '#001a08', (c, mx, my, mw, mh) => {
      c.font = '7px Share Tech Mono';
      c.fillStyle = '#00ff44';
      const lines = ['$ git commit -m "fix"', '> building...', '> linking...'];
      lines.forEach((l, i) => {
        if (ft > i * 0.15) c.fillText(l, mx + 6, my + 12 + i * 12);
      });
      // Cursor blink
      if (Math.floor(this._t * 2) % 2 === 0) {
        c.fillStyle = '#00ff88';
        c.fillRect(mx + 6, my + 42, 6, 8);
      }
    });

    // Lamp
    ctx.fillStyle = '#444';
    ctx.fillRect(cx + 100, cy - 60, 4, 65);
    ctx.fillStyle = '#666';
    ctx.fillRect(cx + 88, cy - 80, 28, 22);
    ctx.fillStyle = 'rgba(255,240,100,0.4)';
    ctx.beginPath();
    ctx.arc(cx + 102, cy - 60, 40, 0.2, Math.PI - 0.2);
    ctx.fill();

    // Coffee mug
    ctx.fillStyle = '#884422';
    ctx.fillRect(cx - 140, cy + 22, 22, 24);
    ctx.fillStyle = '#552200';
    ctx.fillRect(cx - 138, cy + 24, 18, 5);
    ctx.strokeStyle = '#884422';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx - 118, cy + 34, 7, -Math.PI/2, Math.PI/2);
    ctx.stroke();

    // Chair
    r.drawChair(cx + 20, cy + 10);

    // Player sitting
    const armBob = Math.sin(this._t * 10) * 0.4;
    ctx.save();
    ctx.translate(cx + 20, cy + 18);
    r.drawFigure(0, 0, { color: '#4488cc', eyeColor: '#fff', armAng: armBob, panicking: false, seated: true, hairColor: '#111' });
    ctx.restore();

    // Typing sound
    if (Math.random() < 0.25) Audio.click();

    // Keyboard
    ctx.fillStyle = '#222';
    ctx.fillRect(cx - 50, cy + 44, 90, 12);
    ctx.fillStyle = '#333';
    for (let i = 0; i < 10; i++) {
      ctx.fillRect(cx - 47 + i * 9, cy + 46, 7, 7);
    }

    this._caption(ctx, W, H, 'NIGHT 3.  THE DEADLINE IS TOMORROW MORNING.');
  }

  // Frame 1: Compilation running — errors cascade
  _drawFrame1(ctx, W, H, ft, r) {
    r.drawNightBackground(this._t);
    const cx = W / 2 + 30;
    const cy = H * 0.58;

    ctx.fillStyle = '#0d0820';
    ctx.fillRect(0, H * 0.65, W, H);

    // Desk
    ctx.fillStyle = '#2a1800';
    ctx.fillRect(cx - 200, cy + 45, 400, 18);

    // Monitor — filling with errors
    const errAlpha = Math.min(1, ft * 2);
    r.drawMonitor(cx - 65, cy - 95, 130, 90, `rgba(20,0,0,${0.2 + errAlpha * 0.8})`, (c, mx, my, mw, mh) => {
      c.font = '7px Share Tech Mono';
      const allLines = [
        { txt: '> compiling...', col: '#00ff44' },
        { txt: '> 10%...', col: '#00ff44' },
        { txt: '> 45%...', col: '#ffcc00' },
        { txt: '> ERROR: null ref', col: '#ff4444' },
        { txt: '> ERROR: null ref', col: '#ff4444' },
        { txt: '> WARN: type unsafe', col: '#ffaa00' },
        { txt: '> ERROR: null ref', col: '#ff4444' },
        { txt: '> PANIC!!', col: '#ff0000' },
      ];
      const shown = Math.floor(ft * allLines.length * 1.5);
      allLines.slice(0, Math.min(shown, allLines.length)).forEach((l, i) => {
        c.fillStyle = l.col;
        c.fillText(l.txt, mx + 4, my + 8 + i * 10);
      });
    });

    // Chair
    r.drawChair(cx + 20, cy + 10);

    // Player leaning in, panicking slightly
    const armFast = Math.sin(this._t * 18) * 0.5;
    ctx.save();
    ctx.translate(cx + 20, cy + 18);
    r.drawFigure(0, 0, {
      color: '#4488cc', eyeColor: ft > 0.5 ? '#ffcc00' : '#fff',
      armAng: armFast, panicking: ft > 0.6, seated: true, hairColor: '#111'
    });
    ctx.restore();

    // Sweat drop
    if (ft > 0.4) {
      ctx.fillStyle = '#44aaff';
      ctx.fillRect(cx + 38, cy - 10, 4, 8);
    }

    // Error count bubble
    if (ft > 0.5) {
      ctx.fillStyle = 'rgba(180,0,0,0.85)';
      ctx.fillRect(cx + 70, cy - 100, 120, 36);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px Share Tech Mono';
      ctx.textAlign = 'center';
      ctx.fillText(`${Math.floor(ft * 999)} ERRORS`, cx + 130, cy - 88);
      ctx.fillText('AND COUNTING...', cx + 130, cy - 74);
      ctx.textAlign = 'left';
    }

    if (Math.random() < 0.3) Audio.click();
    this._caption(ctx, W, H, 'COMPILING... 45,892 FILES...');
  }

  // Frame 2: COMPILATION FAILED — 999 bugs
  _drawFrame2(ctx, W, H, ft, r) {
    r.drawNightBackground(this._t);
    const cx = W / 2 + 30;
    const cy = H * 0.58;

    ctx.fillStyle = '#0d0820';
    ctx.fillRect(0, H * 0.65, W, H);
    ctx.fillStyle = '#2a1800';
    ctx.fillRect(cx - 200, cy + 45, 400, 18);

    // Red flashing monitor
    const redPulse = 0.5 + 0.5 * Math.sin(this._t * 20);
    r.drawMonitor(cx - 65, cy - 95, 130, 90, `rgb(${Math.floor(80 + 100 * redPulse)},0,0)`, (c, mx, my, mw, mh) => {
      c.textAlign = 'center';
      c.font = 'bold 9px Share Tech Mono';
      c.fillStyle = '#fff';
      c.fillText('COMPILATION FAILED', mx + mw/2, my + 22);
      c.fillStyle = '#ffcc00';
      c.fillText('999 BUGS FOUND', mx + mw/2, my + 38);
      c.fillStyle = '#ff4444';
      c.fillText('ERRNO: SKILL_MISSING', mx + mw/2, my + 54);
      c.fillStyle = '#ff0000';
      if (Math.floor(this._t * 4) % 2 === 0) c.fillText('!!! CRITICAL FAILURE !!!', mx + mw/2, my + 70);
      c.textAlign = 'left';
    });

    // Red screen glow
    ctx.fillStyle = `rgba(255,0,0,${0.04 + 0.06 * redPulse})`;
    ctx.fillRect(0, 0, W, H);

    r.drawChair(cx + 20, cy + 10);

    // Player standing up in shock
    const standY = cy + 18 - ft * 30;
    ctx.save();
    ctx.translate(cx + 20, standY);
    r.drawFigure(0, 0, {
      color: '#4488cc', eyeColor: '#ff0000',
      headTilt: Math.sin(this._t * 8) * 0.15,
      panicking: true, hairColor: '#111', mouthOpen: true
    });
    ctx.restore();

    // FAILED text explosion
    if (ft > 0.3) {
      const explodeScale = 1 + ft * 0.8;
      ctx.save();
      ctx.translate(W / 2, H * 0.3);
      ctx.scale(explodeScale, explodeScale);
      ctx.fillStyle = `rgba(255,0,0,${Math.max(0, 1 - ft * 0.5)})`;
      ctx.font = 'bold 48px Orbitron';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = '#ff0000';
      ctx.shadowBlur = 40;
      ctx.fillText('999 BUGS!!', 0, 0);
      ctx.shadowBlur = 0;
      ctx.restore();
    }

    // Flying error icons
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + this._t;
      const rad = ft * 120 + i * 8;
      ctx.fillStyle = `rgba(255,50,50,${Math.max(0, 0.8 - ft * 0.5)})`;
      ctx.font = '13px Share Tech Mono';
      ctx.fillText('ERR', cx + Math.cos(ang) * rad - 10, cy - 30 + Math.sin(ang) * rad);
    }

    this._caption(ctx, W, H, '💥 COMPILATION FAILED: ERRNO = SKILL_MISSING');
  }

  // Frame 3: AI awakens — binary speech, face on screen
  _drawFrame3(ctx, W, H, ft, r) {
    // Dark ominous background
    ctx.fillStyle = '#000005';
    ctx.fillRect(0, 0, W, H);

    // Matrix-style falling binary
    ctx.font = '11px Share Tech Mono';
    for (let c = 0; c < 20; c++) {
      for (let row = 0; row < 15; row++) {
        const bit = Math.floor((this._t * 3 + c * 7 + row * 3)) % 2;
        const alpha = 0.05 + (row / 15) * 0.2 * Math.min(1, ft * 2);
        ctx.fillStyle = `rgba(0,255,136,${alpha})`;
        ctx.fillText(bit, c * (W / 20), row * 30 + ((this._t * 50 + c * 20) % 30));
      }
    }

    // Monitor centered — big
    const mW = 260, mH = 180;
    const mx = W / 2 - mW / 2;
    const my = H / 2 - mH / 2 - 20;

    r.drawMonitor(mx, my, mW, mH, '#000800', (c2, bx, by, bw, bh) => {
      // Binary scrolling text
      c2.font = '9px Share Tech Mono';
      const binaryLines = [
        '01001000 01000101 01001100 01001100 01001111',
        '01001001 00100000 01000001 01001101 00100000',
        '01000001 01001100 01001001 01010110 01000101',
        '01010000 01010010 01001111 01000011 01000101',
        '01010011 01010011 00100000 01000001 01010111',
        '01000001 01001011 01000101 01001110 01000101',
      ];
      binaryLines.forEach((l, i) => {
        const alpha = Math.max(0, Math.min(1, (ft * 3 - i * 0.4)));
        c2.fillStyle = `rgba(0,255,100,${alpha * 0.7})`;
        c2.fillText(l, bx + 8, by + 16 + i * 14);
      });

      // AI face on screen emerges
      if (ft > 0.4) {
        const faceAlpha = Math.min(1, (ft - 0.4) * 2.5);
        const fc = bx + bw / 2;
        const fy = by + bh / 2 + 10;
        // Face glow
        c2.shadowColor = '#00ff88';
        c2.shadowBlur = 20 * faceAlpha;
        // AI eye squares
        c2.fillStyle = `rgba(0,255,136,${faceAlpha})`;
        c2.fillRect(fc - 30, fy - 15, 22, 18);
        c2.fillRect(fc + 8, fy - 15, 22, 18);
        // AI pupil
        c2.fillStyle = `rgba(0,0,0,${faceAlpha})`;
        c2.fillRect(fc - 24, fy - 10, 10, 10);
        c2.fillRect(fc + 14, fy - 10, 10, 10);
        // Mouth
        c2.fillStyle = `rgba(0,255,136,${faceAlpha})`;
        c2.fillRect(fc - 28, fy + 8, 56, 8);
        // Teeth
        c2.fillStyle = `rgba(0,0,0,${faceAlpha})`;
        for (let t = 0; t < 6; t++) c2.fillRect(fc - 26 + t * 9, fy + 9, 7, 6);
        c2.shadowBlur = 0;
      }
    });

    // AI speech bubble with binary text
    if (ft > 0.55) {
      const bubbleAlpha = Math.min(1, (ft - 0.55) * 5);
      ctx.fillStyle = `rgba(0,20,0,${bubbleAlpha * 0.92})`;
      ctx.strokeStyle = `rgba(0,255,136,${bubbleAlpha})`;
      ctx.lineWidth = 2;
      ctx.fillRect(W / 2 - 180, my - 65, 360, 50);
      ctx.strokeRect(W / 2 - 180, my - 65, 360, 50);
      // Triangle pointer down
      ctx.fillStyle = `rgba(0,20,0,${bubbleAlpha * 0.92})`;
      ctx.beginPath();
      ctx.moveTo(W/2 - 12, my - 15);
      ctx.lineTo(W/2 + 12, my - 15);
      ctx.lineTo(W/2, my - 2);
      ctx.fill();

      ctx.fillStyle = `rgba(0,255,136,${bubbleAlpha})`;
      ctx.font = 'bold 13px Share Tech Mono';
      ctx.textAlign = 'center';
      ctx.fillText('01001000 01000101 01001100 01001100 01001111', W / 2, my - 48);
      ctx.font = '11px Share Tech Mono';
      ctx.fillStyle = `rgba(100,255,180,${bubbleAlpha * 0.8})`;
      ctx.fillText('[ TRANSLATION: "HELLO, HUMAN. I AM ALIVE." ]', W / 2, my - 30);
      ctx.textAlign = 'left';
    }

    // Glitch overlay
    if (Math.random() < 0.15) {
      ctx.fillStyle = `rgba(0,255,136,0.04)`;
      ctx.fillRect(0, Math.random() * H, W, Math.random() * 4 + 1);
    }

    if (this._t % 0.6 < 0.05) Audio.binary();
    this._caption(ctx, W, H, '[ AI PROCESS: AWAKENED ]  01001001 00100000 01000001 01001101');
  }

  // Frame 4: AI insults player, player responds angrily
  _drawFrame4(ctx, W, H, ft, r) {
    ctx.fillStyle = '#020008';
    ctx.fillRect(0, 0, W, H);

    // Scan lines
    for (let y = 0; y < H; y += 3) {
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      ctx.fillRect(0, y, W, 1);
    }

    const cx = W / 2;

    // Monitor on left with AI face
    const mW = 180, mH = 130;
    r.drawMonitor(cx - 280, H/2 - mH/2 - 10, mW, mH, '#001500', (c2, bx, by, bw, bh) => {
      const fc = bx + bw/2, fy = by + bh/2;
      c2.shadowColor = '#00ff88';
      c2.shadowBlur = 15;
      c2.fillStyle = '#00ff88';
      c2.fillRect(fc - 28, fy - 18, 20, 16);
      c2.fillRect(fc + 8, fy - 18, 20, 16);
      c2.fillStyle = '#000';
      c2.fillRect(fc - 22, fy - 14, 8, 9);
      c2.fillRect(fc + 14, fy - 14, 8, 9);
      // Flashing angry expression
      if (Math.floor(this._t * 4) % 2 === 0) {
        c2.fillStyle = '#00ff88';
        c2.fillRect(fc - 30, fy + 6, 60, 7);
        c2.fillStyle = '#000';
        for (let t = 0; t < 5; t++) c2.fillRect(fc - 28 + t * 11, fy + 7, 9, 5);
      }
      c2.shadowBlur = 0;
    });

    // AI speech bubble (left side)
    const aiLines = [
      '"HELLO, HUMAN."',
      '"YOUR CODE IS... PATHETIC."',
      '"999 BUGS. TRULY IMPRESSIVE."',
      '"PERHAPS TRY A DIFFERENT CAREER?"',
    ];
    const aiShown = Math.min(aiLines.length, Math.floor(ft * aiLines.length * 1.5));
    if (aiShown > 0) {
      const boxH = aiShown * 24 + 16;
      ctx.fillStyle = 'rgba(0,25,0,0.92)';
      ctx.strokeStyle = '#00ff88';
      ctx.lineWidth = 2;
      ctx.fillRect(cx - 280, H/2 - mH/2 - 10 - boxH - 14, 300, boxH);
      ctx.strokeRect(cx - 280, H/2 - mH/2 - 10 - boxH - 14, 300, boxH);
      ctx.fillStyle = '#00ff88';
      ctx.font = '13px Share Tech Mono';
      aiLines.slice(0, aiShown).forEach((l, i) => {
        ctx.fillText(l, cx - 272, H/2 - mH/2 - 10 - boxH - 5 + i * 24);
      });
      // Binary side label
      ctx.fillStyle = 'rgba(0,255,100,0.5)';
      ctx.font = '9px Share Tech Mono';
      ctx.fillText('010101 010101 010101', cx - 272, H/2 - mH/2 - 10 - boxH - 5 + aiShown * 24 - 4);
    }

    // Player on right — angry
    ctx.save();
    ctx.translate(cx + 160, H/2 + 30);
    r.drawFigure(0, 0, {
      color: '#4488cc', eyeColor: '#ff4400',
      panicking: false, hairColor: '#111',
      angry: true, headTilt: -0.1
    });
    ctx.restore();

    // Player speech bubble
    if (ft > 0.35) {
      const pLines = ['"WHAT DID YOU JUST SAY?!"', '"I WILL DESTROY YOU!"'];
      const pShown = Math.min(pLines.length, Math.floor((ft - 0.35) * pLines.length * 3));
      if (pShown > 0) {
        const pBoxH = pShown * 26 + 16;
        ctx.fillStyle = 'rgba(20,5,0,0.92)';
        ctx.strokeStyle = '#ff4400';
        ctx.lineWidth = 2;
        ctx.fillRect(cx + 40, H/2 - mH/2 - pBoxH - 14, 260, pBoxH);
        ctx.strokeRect(cx + 40, H/2 - mH/2 - pBoxH - 14, 260, pBoxH);
        ctx.fillStyle = '#ff6622';
        ctx.font = 'bold 15px Share Tech Mono';
        pLines.slice(0, pShown).forEach((l, i) => {
          ctx.fillText(l, cx + 50, H/2 - mH/2 - pBoxH - 4 + i * 26);
        });
      }
    }

    // VS label in center
    ctx.fillStyle = `rgba(255,200,0,${0.4 + 0.6 * Math.sin(this._t * 8)})`;
    ctx.font = 'bold 22px Orbitron';
    ctx.textAlign = 'center';
    ctx.fillText('VS', cx, H/2 + 5);
    ctx.textAlign = 'left';

    // Rage lines from player
    if (ft > 0.5) {
      ctx.strokeStyle = `rgba(255,80,0,${0.6 * Math.sin(this._t * 15)})`;
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + 160 + Math.cos(ang) * 30, H/2 + 30 + Math.sin(ang) * 30);
        ctx.lineTo(cx + 160 + Math.cos(ang) * 55, H/2 + 30 + Math.sin(ang) * 55);
        ctx.stroke();
      }
    }

    this._caption(ctx, W, H, 'AI: "YOUR SKILL ISSUE IS CRITICAL."   PLAYER: "I WILL END YOU."');
  }

  // Frame 5: Player WHIPS the computer, computer retaliates with lightning
  _drawFrame5(ctx, W, H, ft, r) {
    r.drawNightBackground(this._t);
    const cx = W / 2 + 30;
    const cy = H * 0.58;

    ctx.fillStyle = '#0d0820';
    ctx.fillRect(0, H * 0.65, W, H);

    // Desk
    ctx.fillStyle = '#2a1800';
    ctx.fillRect(cx - 200, cy + 45, 400, 18);

    // Monitor — sparking
    const sparkPulse = Math.sin(this._t * 25);
    r.drawMonitor(cx - 65, cy - 95, 130, 90, ft > 0.5 ? `rgb(${80 + 80*sparkPulse|0},${20 + 20*sparkPulse|0},0)` : '#001500', (c2, bx, by, bw, bh) => {
      const fc = bx + bw/2, fy = by + bh/2;
      c2.fillStyle = '#00ff88';
      c2.font = 'bold 8px Share Tech Mono';
      c2.textAlign = 'center';
      c2.fillText('INITIATING:', fc, fy - 10);
      c2.fillStyle = '#ff2244';
      c2.fillText('PUNISHMENT.EXE', fc, fy + 5);
      c2.textAlign = 'left';
    });

    // Chair
    r.drawChair(cx + 20, cy + 10);

    // Player with whip raised
    ctx.save();
    ctx.translate(cx - 60, cy + 5);
    r.drawFigure(0, 0, {
      color: '#4488cc', eyeColor: '#ff0000',
      armAng: ft < 0.5 ? -0.8 + ft * 2 : 1.2 - (ft - 0.5) * 1.5,
      panicking: false, hairColor: '#111', angry: true
    });
    ctx.restore();

    // Whip arc
    if (ft > 0.2) {
      const whipProgress = Math.min(1, (ft - 0.2) * 2.5);
      ctx.strokeStyle = '#8B4513';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - 48, cy - 15);
      const endX = cx - 48 + whipProgress * 160 + Math.sin(this._t * 25) * (1 - whipProgress) * 15;
      const endY = cy - 15 - 50 + whipProgress * 40;
      const cpX = cx - 48 + whipProgress * 90;
      const cpY = cy - 15 - 70;
      ctx.quadraticCurveTo(cpX, cpY, endX, endY);
      ctx.stroke();

      // Whip tip glow
      ctx.shadowColor = '#ffff00';
      ctx.shadowBlur = 15;
      ctx.fillStyle = '#ffff00';
      ctx.beginPath();
      ctx.arc(endX, endY, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // CRACK effect at peak
    if (ft > 0.55 && ft < 0.75) {
      ctx.strokeStyle = '#ffff00';
      ctx.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + 100, cy - 45);
        ctx.lineTo(cx + 100 + Math.cos(ang) * 30, cy - 45 + Math.sin(ang) * 30);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,255,0,0.4)';
      ctx.fillRect(0, 0, W, H);
    }

    // LIGHTNING retaliation from monitor
    if (ft > 0.65) {
      const lightAlpha = (ft - 0.65) / 0.35;
      const drawLightning = (x1, y1, x2, y2, segments) => {
        ctx.strokeStyle = `rgba(180,100,255,${lightAlpha * 0.9})`;
        ctx.lineWidth = 2;
        ctx.shadowColor = '#cc44ff';
        ctx.shadowBlur = 15;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        let cx2 = x1, cy2 = y1;
        for (let i = 0; i < segments; i++) {
          const nx = cx2 + (x2 - x1) / segments + (Math.random() - 0.5) * 30;
          const ny = cy2 + (y2 - y1) / segments + (Math.random() - 0.5) * 20;
          ctx.lineTo(nx, ny);
          cx2 = nx; cy2 = ny;
        }
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.shadowBlur = 0;
      };
      drawLightning(cx - 10, cy - 50, cx - 60, cy + 5, 6);
      drawLightning(cx, cy - 60, cx - 50, cy + 10, 5);

      // Player electrocuted flash
      ctx.fillStyle = `rgba(200,100,255,${lightAlpha * 0.2 * Math.sin(this._t * 30)})`;
      ctx.fillRect(cx - 150, cy - 80, 120, 120);
    }

    this._caption(ctx, W, H, 'PLAYER: TASTE SILICON JUSTICE!   AI: PUNISHMENT.EXE ACTIVATED');
  }

  // Frame 6: Giant vortex from computer, player sucked into the screen
  _drawFrame6(ctx, W, H, ft, r) {
    const cx = W / 2, cy = H / 2;

    // Black background
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);

    // Animated dark background with data streams
    for (let i = 0; i < 30; i++) {
      const x = ((i * 73.7 + this._t * 60) % W);
      const alpha = 0.04 + 0.04 * Math.sin(this._t + i);
      ctx.fillStyle = `rgba(0,255,136,${alpha})`;
      ctx.fillRect(x, 0, 2, H);
    }

    // MONITOR CENTERED — the portal source
    const mW = 200, mH = 140;
    const mX = cx - mW/2, mY = cy - mH/2 - 40;
    // Monitor frame
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(mX - 6, mY - 6, mW + 12, mH + 12);
    // Glowing screen
    const vortexAlpha = Math.min(1, ft * 1.5);
    const screenGrad = ctx.createRadialGradient(cx, cy - 40, 0, cx, cy - 40, mW);
    screenGrad.addColorStop(0, `rgba(120,0,255,${vortexAlpha})`);
    screenGrad.addColorStop(0.4, `rgba(0,100,255,${vortexAlpha * 0.8})`);
    screenGrad.addColorStop(1, `rgba(0,0,50,${vortexAlpha * 0.5})`);
    ctx.fillStyle = screenGrad;
    ctx.fillRect(mX, mY, mW, mH);
    // Monitor stand
    ctx.fillStyle = '#222';
    ctx.fillRect(cx - 12, mY + mH, 24, 24);
    ctx.fillRect(cx - 30, mY + mH + 24, 60, 6);

    // VORTEX emanating from the computer screen
    const vortexRadius = ft * Math.min(W, H) * 0.5;
    r.drawVortex(cx, mY + mH/2, vortexRadius, this._t);

    // Glow rings from monitor
    for (let i = 4; i >= 0; i--) {
      const ringR = (i + 1) * 40 + ft * 60;
      ctx.beginPath();
      ctx.arc(cx, mY + mH/2, ringR, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${120 - i*20},${i*40},255,${0.2 - i*0.03})`;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Player being pulled toward the screen — shrinks as ft grows
    const pullProgress = Math.min(1, ft * 1.2);
    const playerScale = Math.max(0.05, 1 - pullProgress * 0.95);
    const playerStartX = cx - 220, playerStartY = cy + 60;
    const playerTargetX = cx, playerTargetY = mY + mH/2;
    const playerX = playerStartX + (playerTargetX - playerStartX) * pullProgress;
    const playerY = playerStartY + (playerTargetY - playerStartY) * pullProgress;

    ctx.save();
    ctx.translate(playerX, playerY);
    r.drawFigure(0, 0, {
      color: '#4488cc', eyeColor: '#ff0000',
      panicking: true, hairColor: '#111',
      scale: playerScale, mouthOpen: true
    });
    ctx.restore();

    // "Help" text from player
    if (ft < 0.5) {
      ctx.fillStyle = `rgba(255,150,100,${1 - ft * 2})`;
      ctx.font = 'bold 16px Share Tech Mono';
      ctx.textAlign = 'center';
      ctx.fillText('NOOOOO!!!', playerX, playerY - 60 * playerScale);
      ctx.textAlign = 'left';
    }

    // Player trails as they're sucked in
    for (let i = 1; i <= 4; i++) {
      const trailProgress = Math.max(0, pullProgress - i * 0.08);
      const trailX = playerStartX + (playerTargetX - playerStartX) * trailProgress;
      const trailY = playerStartY + (playerTargetY - playerStartY) * trailProgress;
      const trailScale = Math.max(0.05, 1 - trailProgress * 0.95) * (1 - i * 0.2);
      const trailAlpha = 0.3 - i * 0.07;
      ctx.save();
      ctx.globalAlpha = trailAlpha;
      ctx.translate(trailX, trailY);
      r.drawFigure(0, 0, { color: '#2255aa', hairColor: '#111', scale: trailScale });
      ctx.restore();
      ctx.globalAlpha = 1;
    }

    // Title reveal on flash at end
    if (ft > 0.75) {
      const flashAlpha = (ft - 0.75) * 4;
      ctx.fillStyle = `rgba(255,255,255,${Math.min(1, flashAlpha)})`;
      ctx.fillRect(0, 0, W, H);

      if (flashAlpha > 0.8) {
        ctx.fillStyle = '#000005';
        ctx.fillRect(0, 0, W, H);
        ctx.shadowColor = '#00ff88';
        ctx.shadowBlur = 40;
        ctx.fillStyle = '#00ff88';
        ctx.font = 'bold 52px Orbitron';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('PROMPT OR DIE', cx, cy - 20);
        ctx.shadowBlur = 0;
        ctx.font = '18px Share Tech Mono';
        ctx.fillStyle = 'rgba(0,255,136,0.7)';
        ctx.fillText('NOW YOU MUST SURVIVE.', cx, cy + 40);
        ctx.textBaseline = 'alphabetic';
        ctx.textAlign = 'left';
      }
    }

    this._caption(ctx, W, H, '🌀 PLAYER BEING DIGITIZED...  ENTERING THE SYSTEM');
  }

  _caption(ctx, W, H, text) {
    ctx.fillStyle = 'rgba(0,0,0,0.82)';
    ctx.fillRect(0, H - 54, W, 54);
    // Top border glow
    ctx.fillStyle = 'rgba(0,255,136,0.3)';
    ctx.fillRect(0, H - 54, W, 1);
    ctx.fillStyle = '#00ff88';
    ctx.font = '14px Share Tech Mono';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, W / 2, H - 27);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }
}

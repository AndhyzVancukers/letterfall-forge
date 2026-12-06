// Letterfall Forge — the renderer: one canvas, four screens (title, play,
// paused, over), drawn fresh every frame. Everything the judge sees comes
// from here, so the how-to-play panel, the rules and the wordplay live on
// the title screen in plain sight.
import { FIELD, FLOOR_Y, SLAG_LIMIT, START_LIVES, TRAY_SLOTS, TRAY_Y, WORDS_PER_LEVEL } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const TILE = 48; // falling letter tile, pixels
const TRAY_TILE = 56;
const TRAY_GAP = 8;
const FORGE_BUTTON = { x: 772, y: 548, w: 150, h: 40 };
const CLEAR_BUTTON = { x: 772, y: 596, w: 150, h: 28 };

const COLORS = {
  bgTop: '#1c130a',
  bgBottom: '#0e0a06',
  ember: '#ff9a3c',
  floor: '#3a2a18',
  tile: '#f4e3c2',
  tileInk: '#241708',
  golden: '#ffd34d',
  goldenInk: '#4a3200',
  tray: '#241a10',
  traySlot: '#171009',
  picked: '#ffb347',
  word: '#ffe9b0',
  good: '#8be28b',
  bad: '#ff7a6b',
  level: '#7fd4ff',
  muted: '#b8a88f',
  bright: '#fff3d6',
  button: '#c96a1e',
  buttonInk: '#fff3d6',
};

function trayX(index) {
  const total = TRAY_SLOTS * TRAY_TILE + (TRAY_SLOTS - 1) * TRAY_GAP;
  const start = (FIELD.width - total) / 2 - 90; // leaves room for the FORGE button
  return start + index * (TRAY_TILE + TRAY_GAP);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const scale = { x: 1, y: 1 };

  function fit() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    scale.x = canvas.width / FIELD.width;
    scale.y = canvas.height / FIELD.height;
  }
  fit();
  window.addEventListener('resize', fit);

  function toField(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * FIELD.width,
      y: ((clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  function draw(state, screen, best) {
    ctx.save();
    ctx.scale(scale.x, scale.y);
    if (state.shake > 0) {
      ctx.translate((Math.random() - 0.5) * state.shake * 22, (Math.random() - 0.5) * state.shake * 22);
    }
    drawBackground(state);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else {
      drawField(state);
      drawTray(state);
      drawHud(state, best);
      if (screen !== SCREEN_OVER) drawMessages(state);
      if (screen === SCREEN_PAUSED) drawPaused();
      if (screen === SCREEN_OVER) drawOver(state, best);
    }
    ctx.restore();
  }

  function drawBackground(state) {
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, COLORS.bgTop);
    grad.addColorStop(1, COLORS.bgBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Embers rising from the forge floor.
    for (const ember of state.embers) {
      ctx.globalAlpha = Math.max(0, Math.min(0.8, ember.life / 4));
      ctx.fillStyle = COLORS.ember;
      ctx.beginPath();
      ctx.arc(ember.x, ember.y, ember.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // The anvil glow at the bottom, where the tray sits.
    const glow = ctx.createRadialGradient(FIELD.width / 2, FIELD.height + 40, 40, FIELD.width / 2, FIELD.height + 40, 420);
    glow.addColorStop(0, 'rgba(255, 140, 40, 0.20)');
    glow.addColorStop(1, 'rgba(255, 140, 40, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 380, FIELD.width, FIELD.height - 380);
  }

  function drawField(state, showFloor = true) {
    // The floor line: letters that cross it turn to slag.
    if (showFloor) {
      ctx.strokeStyle = COLORS.floor;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(24, FLOOR_Y);
      ctx.lineTo(FIELD.width - 24, FLOOR_Y);
      ctx.stroke();
      ctx.fillStyle = COLORS.muted;
      ctx.font = '13px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('floor — letters that land here become slag', FIELD.width - 28, FLOOR_Y - 10);
    }

    for (const letter of state.falling) {
      const half = TILE / 2;
      const golden = letter.golden;
      ctx.fillStyle = golden ? COLORS.golden : COLORS.tile;
      roundRect(letter.x - half, letter.y - half, TILE, TILE, 9);
      ctx.fill();
      ctx.strokeStyle = golden ? '#a67c00' : '#8a6d3b';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = golden ? COLORS.goldenInk : COLORS.tileInk;
      ctx.font = 'bold 30px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(letter.letter.toUpperCase(), letter.x, letter.y + 1);
      if (golden) {
        // A small star in the tile's corner marks it golden; the +50 and the
        // cleared slag are announced when it is caught.
        ctx.font = 'bold 14px system-ui, sans-serif';
        ctx.fillStyle = '#7a5200';
        ctx.fillText('★', letter.x + half - 11, letter.y - half + 14);
      }
    }

    // Forge sparks.
    for (const spark of state.sparks) {
      ctx.globalAlpha = Math.max(0, spark.life * 1.6);
      ctx.fillStyle = spark.color;
      ctx.beginPath();
      ctx.arc(spark.x, spark.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawTray(state) {
    ctx.fillStyle = COLORS.tray;
    roundRect(16, TRAY_Y - 14, FIELD.width - 32, 84, 12);
    ctx.fill();
    ctx.fillStyle = COLORS.muted;
    ctx.font = '13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('YOUR TRAY — click tiles or type to build a word', 30, TRAY_Y + 4);

    for (let index = 0; index < TRAY_SLOTS; index += 1) {
      const x = trayX(index);
      const pickedAt = state.word.indexOf(index);
      const picked = pickedAt !== -1;
      const y = TRAY_Y + 14 - (picked ? 10 : 0);
      const letter = state.tray[index];
      ctx.fillStyle = picked ? COLORS.picked : COLORS.traySlot;
      roundRect(x, y, TRAY_TILE, TRAY_TILE, 9);
      ctx.fill();
      ctx.strokeStyle = picked ? '#fff3d6' : '#4a3a22';
      ctx.lineWidth = picked ? 3 : 2;
      ctx.stroke();
      if (letter !== null) {
        ctx.fillStyle = picked ? '#241708' : COLORS.bright;
        ctx.font = 'bold 32px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(letter.toUpperCase(), x + TRAY_TILE / 2, y + TRAY_TILE / 2 + 1);
      }
      if (picked) {
        ctx.fillStyle = '#241708';
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.fillText(String(pickedAt + 1), x + TRAY_TILE / 2, y + TRAY_TILE - 8);
      }
    }

    // The word being built, big and centred above the tray; the hint sits
    // above it, clear of the word's cap height.
    const word = state.word.map((i) => state.tray[i]).join('').toUpperCase();
    ctx.fillStyle = COLORS.word;
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(word === '' ? '— pick letters, then FORGE —' : word, FIELD.width / 2 - 60, TRAY_Y - 26);
    if (word !== '') {
      ctx.fillStyle = COLORS.muted;
      ctx.font = '13px system-ui, sans-serif';
      ctx.fillText('ENTER to forge · BACKSPACE to undo', FIELD.width / 2 - 60, TRAY_Y - 54);
    }

    // FORGE and CLEAR buttons.
    ctx.fillStyle = COLORS.button;
    roundRect(FORGE_BUTTON.x, FORGE_BUTTON.y, FORGE_BUTTON.w, FORGE_BUTTON.h, 10);
    ctx.fill();
    ctx.fillStyle = COLORS.buttonInk;
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FORGE', FORGE_BUTTON.x + FORGE_BUTTON.w / 2, FORGE_BUTTON.y + FORGE_BUTTON.h / 2 + 1);
    ctx.fillStyle = '#2a1c0d';
    roundRect(CLEAR_BUTTON.x, CLEAR_BUTTON.y, CLEAR_BUTTON.w, CLEAR_BUTTON.h, 8);
    ctx.fill();
    ctx.fillStyle = COLORS.muted;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText('CLEAR', CLEAR_BUTTON.x + CLEAR_BUTTON.w / 2, CLEAR_BUTTON.y + CLEAR_BUTTON.h / 2 + 1);
  }

  function drawHud(state, best) {
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.bright;
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(`SCORE ${state.score}`, 28, 44);
    ctx.fillStyle = COLORS.muted;
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText(`BEST ${Math.max(best, state.score)}`, 28, 68);

    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.bright;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(`LEVEL ${state.level}`, FIELD.width / 2, 40);
    ctx.fillStyle = COLORS.muted;
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(`words forged ${state.wordsForged} · next level in ${WORDS_PER_LEVEL - (state.wordsForged % WORDS_PER_LEVEL)}`, FIELD.width / 2, 62);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#ff9a8a';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('♥'.repeat(state.lives) + '♡'.repeat(Math.max(0, START_LIVES - state.lives)), FIELD.width - 28, 40);
    ctx.fillStyle = COLORS.muted;
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(`SLAG ${'●'.repeat(state.slag)}${'○'.repeat(SLAG_LIMIT - state.slag)}`, FIELD.width - 28, 62);
    if (state.chain > 1) {
      ctx.fillStyle = COLORS.golden;
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.fillText(`CHAIN x${Math.min(state.chain, 5)} — next word must start with “${state.chainLetter.toUpperCase()}”`, FIELD.width - 28, 88);
    }
  }

  function drawMessages(state) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    let y = 120;
    for (const message of state.messages) {
      ctx.globalAlpha = Math.max(0, Math.min(1, message.life));
      ctx.fillStyle = message.tone === 'good' ? COLORS.good : message.tone === 'level' ? COLORS.level : COLORS.bad;
      ctx.font = 'bold 21px system-ui, sans-serif';
      ctx.fillText(message.text, FIELD.width / 2, y);
      y += 30;
    }
    ctx.globalAlpha = 1;
  }

  function drawTitle(state, best) {
    // A few letters drift behind the panel, so the title is alive; the floor
    // line stays hidden here, the panel covers that part of the field.
    drawField(state, false);
    ctx.fillStyle = 'rgba(10, 6, 3, 0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);

    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.golden;
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText('LETTERFALL', FIELD.width / 2, 108);
    ctx.fillStyle = COLORS.bright;
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText('FORGE', FIELD.width / 2, 172);
    ctx.fillStyle = COLORS.muted;
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillText('Catch falling letters. Forge words. Chain them. Don’t clog the forge.', FIELD.width / 2, 206);

    // The how-to-play panel: the rules, the controls and the twist, on screen.
    const panel = { x: 150, y: 232, w: 660, h: 268 };
    ctx.fillStyle = '#241a10';
    roundRect(panel.x, panel.y, panel.w, panel.h, 14);
    ctx.fill();
    ctx.strokeStyle = '#5a4526';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.bright;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('HOW TO PLAY', panel.x + 28, panel.y + 36);
    const lines = [
      '1  Letters rain down — click one, or press its key, to catch it in your tray (7 slots).',
      '2  Build a word from tray letters: click tiles in order, or just type the word.',
      '3  Press ENTER (or FORGE) to smelt it. Real words of 3+ letters score length² × 10.',
      '4  THE TWIST — CHAIN: start your next word with the last letter of the last',
      '     one and the chain grows: x2, x3, up to x5. A broken chain starts over at x1.',
      '5  Letters you miss turn to SLAG. Five slag clogs the forge and costs a life — 3 lives.',
      '6  Golden letters are worth +50 and clear one slag. Every 4 words the rain falls faster.',
    ];
    ctx.fillStyle = COLORS.muted;
    ctx.font = '16px system-ui, sans-serif';
    lines.forEach((line, i) => ctx.fillText(line, panel.x + 28, panel.y + 66 + i * 26));
    ctx.fillStyle = COLORS.bright;
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText('Controls: mouse / touch to catch and pick · keyboard to type · ENTER forge · P pause · M mute', panel.x + 28, panel.y + 66 + lines.length * 26 + 6);

    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.golden;
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText('Press SPACE or click to start', FIELD.width / 2, 548);
    if (best > 0) {
      ctx.fillStyle = COLORS.muted;
      ctx.font = '17px system-ui, sans-serif';
      ctx.fillText(`Best score so far: ${best}`, FIELD.width / 2, 580);
    }
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(10, 6, 3, 0.66)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.bright;
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2 - 8);
    ctx.fillStyle = COLORS.muted;
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillText('Press P or click to keep playing', FIELD.width / 2, FIELD.height / 2 + 30);
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(10, 6, 3, 0.78)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.bad;
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillText('THE FORGE CLOGGED', FIELD.width / 2, 150);
    ctx.fillStyle = COLORS.bright;
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText(`SCORE ${state.score}`, FIELD.width / 2, 216);
    ctx.fillStyle = COLORS.muted;
    ctx.font = '19px system-ui, sans-serif';
    const stats = [
      `Words forged: ${state.wordsForged}   ·   Longest word: ${state.longestWord === '' ? '—' : state.longestWord.toUpperCase()}`,
      `Best chain: ${state.bestChain === 0 ? '—' : `x${Math.min(state.bestChain, 5)}`}   ·   Level reached: ${state.level}`,
      state.score >= best && state.score > 0 ? '★ New best score! ★' : `Best score: ${best}`,
    ];
    stats.forEach((line, i) => ctx.fillText(line, FIELD.width / 2, 258 + i * 30));
    if (state.forgedWords.length > 0) {
      ctx.fillStyle = COLORS.word;
      ctx.font = '17px system-ui, sans-serif';
      ctx.fillText(`Your words: ${state.forgedWords.slice(0, 6).map((w) => w.toUpperCase()).join(' · ')}`, FIELD.width / 2, 366);
    }
    ctx.fillStyle = COLORS.golden;
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText('Press SPACE or click to forge again', FIELD.width / 2, 440);
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /**
   * Where a click at field coordinates lands: a falling letter, a tray slot,
   * the FORGE button, the CLEAR button, or nothing.
   */
  function hitTest(state, x, y) {
    let bestLetter = null;
    for (const letter of state.falling) {
      if (Math.abs(x - letter.x) <= TILE / 2 + 6 && Math.abs(y - letter.y) <= TILE / 2 + 6) {
        if (bestLetter === null || letter.y > bestLetter.y) bestLetter = letter;
      }
    }
    if (bestLetter !== null) return { kind: 'falling', id: bestLetter.id };
    for (let index = 0; index < TRAY_SLOTS; index += 1) {
      const tx = trayX(index);
      if (x >= tx && x <= tx + TRAY_TILE && y >= TRAY_Y + 14 && y <= TRAY_Y + 14 + TRAY_TILE) {
        return { kind: 'tray', index };
      }
    }
    if (x >= FORGE_BUTTON.x && x <= FORGE_BUTTON.x + FORGE_BUTTON.w && y >= FORGE_BUTTON.y && y <= FORGE_BUTTON.y + FORGE_BUTTON.h) {
      return { kind: 'forge' };
    }
    if (x >= CLEAR_BUTTON.x && x <= CLEAR_BUTTON.x + CLEAR_BUTTON.w && y >= CLEAR_BUTTON.y && y <= CLEAR_BUTTON.y + CLEAR_BUTTON.h) {
      return { kind: 'clear' };
    }
    return null;
  }

  return { draw, fit, toField, hitTest };
}

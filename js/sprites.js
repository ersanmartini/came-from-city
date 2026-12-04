/* Petalbrook — pixel-art sprites: 14x18 chibi, 4 directions, 2 walk frames, outlines. */

const Sprites = {
  BASE: [
    '.....oooo.....',
    '....ohhhho....',
    '...ohhhhhho...',
    '...ohhhhhho...',
    '..ohhsssshoo..',
    '..ohsssssho...',
    '..osesseso....',
    '..osssssso....',
    '..osbbssbbo...',
    '...occcccco...',
    '..occcccccco..',
    '..occcccccco..',
    '..occcccccco..',
    '..occcccccco..',
    '..ooddddddoo..',
    '..ooddddddoo..',
    '..oowoowwoo...',
    '..............'
  ],
  LEGS_B: [
    '..od..dd..do..',
    '..od..dd..do..',
    '..ow..ww..wo..'
  ],

  // returns 18 rows of 14 chars for a direction + walk frame
  charRows(dir, frame, female) {
    let rows = this.BASE.slice();
    if (frame === 1) rows.splice(14, 3, ...this.LEGS_B);
    if (dir === 'up') {
      rows[5] = '..ohhhhhhho...';
      rows[6] = '..ohhhhhhho...';
      rows[7] = '..ohhhhhhho...';
      rows[8] = '..ohhhhhhho...';
    }
    if (dir === 'left' || dir === 'right') {
      rows = rows.map(r => r.split('').reverse().join(''));
    }
    if (female) {
      for (let r = 4; r <= 12; r++) {
        const row = rows[r].split('');
        if (row[2] === '.' || row[2] === 'o') row[2] = 'h';
        if (row[11] === '.' || row[11] === 'o') row[11] = 'h';
        rows[r] = row.join('');
      }
    }
    return rows;
  },

  tilePixel(x, y, i) {
    let h = (x * 374761393 + y * 668265263 + i * 2246822519) | 0;
    h = (h ^ (h >> 13)) >>> 0;
    return h % 16;
  },

  drawChar(ctx, x, y, app, scale, opts) {
    opts = opts || {};
    const rows = this.charRows(opts.dir || 'down', opts.frame || 0, app.gender === 'female');
    const pal = {
      o: 'rgba(40,28,24,.92)', h: app.hair, s: app.skin, e: '#2b2b2b', b: '#f0a0ae',
      c: app.color, d: shade(app.color, -45), w: '#5a4632'
    };
    const bob = opts.bob ? 1 : 0;
    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      for (let c = 0; c < 14; c++) {
        const ch = row[c];
        if (!ch || ch === '.') continue;
        ctx.fillStyle = pal[ch] || '#f0f';
        ctx.fillRect(x + c * scale, y + (r + bob) * scale, scale, scale);
      }
    }
    ctx.fillStyle = 'rgba(0,0,0,.12)';
    ctx.fillRect(x + 10 * scale, y + (10 + bob) * scale, 2 * scale, 4 * scale);
  },

  drawProp(ctx, type, px, py, t, color) {
    const p = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(px + x, py + y, w, h); };
    if (type === 'tree') {
      p(6, 10, 4, 6, '#6b4a2a'); p(6, 10, 1, 6, '#553a20');
      p(2, 4, 12, 8, '#3f8f3a'); p(4, 2, 8, 4, '#57a84e'); p(6, 0, 4, 3, '#6fbf5e');
      p(3, 5, 2, 2, '#2f7a2c'); p(10, 7, 2, 2, '#2f7a2c'); p(2, 4, 12, 1, '#2f7a2c');
      p(4, 2, 2, 1, '#8fd47a'); p(9, 3, 2, 1, '#8fd47a');
    } else if (type === 'rock') {
      p(3, 8, 10, 6, '#9aa0a8'); p(5, 5, 7, 4, '#b8bec6'); p(7, 3, 4, 3, '#cfd4da');
      p(4, 10, 2, 2, '#7c828a'); p(11, 6, 2, 2, '#e8ecf0');
    } else if (type === 'flower') {
      p(7, 8, 2, 8, '#3f8f3a'); p(4, 10, 4, 2, '#57a84e');
      const c = color || '#ff9ec6';
      p(6, 2, 4, 4, c); p(3, 4, 3, 3, c); p(10, 4, 3, 3, c); p(5, 7, 6, 3, c);
      p(7, 4, 2, 2, '#ffd76e'); p(6, 3, 1, 1, '#fff');
    } else if (type === 'weed') {
      p(4, 10, 2, 6, '#4a7a35'); p(7, 8, 2, 8, '#4a7a35'); p(10, 11, 2, 5, '#4a7a35');
      p(3, 9, 3, 2, '#5e9448'); p(10, 10, 3, 2, '#5e9448');
    } else if (type === 'fence') {
      p(1, 4, 14, 3, '#a87c4a'); p(1, 10, 14, 3, '#a87c4a'); p(2, 2, 3, 13, '#8a6238'); p(11, 2, 3, 13, '#8a6238');
      p(1, 4, 14, 1, '#c9a06a');
    }
  }
};

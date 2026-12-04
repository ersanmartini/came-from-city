/* Petalbrook — pixel-art sprite definitions and drawing helpers.
   Low-res grid (TILE = 16px) upscaled with pixelated rendering. */

const Sprites = {
  // 14x18 chibi character with outline. o=outline h=hair s=skin e=eye b=blush c=clothes d=clothes-dark w=shoes
  CHAR: [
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

  tilePixel(x, y, i) {
    let h = (x * 374761393 + y * 668265263 + i * 2246822519) | 0;
    h = (h ^ (h >> 13)) >>> 0;
    return h % 16;
  },

  drawChar(ctx, x, y, app, scale, bob) {
    const rows = this.CHAR;
    const pal = {
      o: 'rgba(40,28,24,.9)', h: app.hair, s: app.skin, e: '#2b2b2b', b: '#f0a0ae',
      c: app.color, d: shade(app.color, -45), w: '#5a4632'
    };
    const female = app.gender === 'female';
    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      for (let c = 0; c < 14; c++) {
        let ch = row[c] || '.';
        if (female && ch === '.' && (c === 2 || c === 11) && r >= 4 && r <= 12) ch = 'h';
        if (ch === '.') continue;
        ctx.fillStyle = pal[ch] || '#f0f';
        ctx.fillRect(x + c * scale, y + (r + (bob ? 1 : 0)) * scale, scale, scale);
      }
    }
    // simple shading on clothes
    ctx.fillStyle = 'rgba(0,0,0,.12)';
    ctx.fillRect(x + 10 * scale, y + 10 * scale, 2 * scale, 4 * scale);
  },

  // small pixel props, 16x16, drawn at tile origin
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

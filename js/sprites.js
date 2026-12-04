/* Petalbrook — pixel-art sprite definitions and drawing helpers.
   All art is drawn on a low-res grid (TILE = 16px) and upscaled with pixelated rendering. */

const Sprites = {
  // 12x16 chibi character. h=hair s=skin e=eye b=blush c=clothes d=clothes-dark w=shoes
  CHAR: [
    '....hhhh....',
    '...hhhhhh...',
    '...hhhhhh...',
    '..hhsssshh..',
    '..hssssssh..',
    '..se..se....'.slice(0, 12),
    '..ssssss....',
    '.ssbbssbb...',
    '...cccccc...',
    '..cccccccc..',
    '..cccccccc..',
    '..cccccccc..',
    '..cccccccc..',
    '..dd..dd....',
    '..dd..dd....',
    '..ww..ww....'
  ],

  // tile decoration pixels (deterministic per tile)
  tilePixel(x, y, i) {
    let h = (x * 374761393 + y * 668265263 + i * 2246822519) | 0;
    h = (h ^ (h >> 13)) >>> 0;
    return h % 16;
  },

  drawChar(ctx, x, y, app, scale, bob) {
    const rows = this.CHAR;
    const pal = {
      h: app.hair, s: app.skin, e: '#2b2b2b', b: '#f0a0ae',
      c: app.color, d: shade(app.color, -45), w: '#5a4632'
    };
    const female = app.gender === 'female';
    for (let r = 0; r < rows.length; r++) {
      let row = rows[r];
      for (let c = 0; c < 12; c++) {
        let ch = row[c] || '.';
        if (female && ch === '.' && (c === 1 || c === 10) && r >= 4 && r <= 11) ch = 'h';
        if (ch === '.') continue;
        ctx.fillStyle = pal[ch] || '#f0f';
        ctx.fillRect(x + c * scale, y + (r + (bob ? 1 : 0)) * scale, scale, scale);
      }
    }
  },

  // small pixel props, 16x16, drawn at tile origin
  drawProp(ctx, type, px, py, t, color) {
    const p = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(px + x, py + y, w, h); };
    if (type === 'tree') {
      p(6, 10, 4, 6, '#6b4a2a');
      p(2, 4, 12, 8, '#3f8f3a'); p(4, 2, 8, 4, '#57a84e'); p(6, 0, 4, 3, '#6fbf5e');
      p(3, 5, 2, 2, '#2f7a2c'); p(10, 7, 2, 2, '#2f7a2c');
    } else if (type === 'rock') {
      p(3, 8, 10, 6, '#9aa0a8'); p(5, 5, 7, 4, '#b8bec6'); p(7, 3, 4, 3, '#cfd4da');
      p(4, 10, 2, 2, '#7c828a');
    } else if (type === 'flower') {
      p(7, 8, 2, 8, '#3f8f3a'); p(4, 10, 4, 2, '#57a84e');
      const c = color || '#ff9ec6';
      p(6, 2, 4, 4, c); p(3, 4, 3, 3, c); p(10, 4, 3, 3, c); p(5, 7, 6, 3, c); p(7, 4, 2, 2, '#ffd76e');
    } else if (type === 'weed') {
      p(4, 10, 2, 6, '#4a7a35'); p(7, 8, 2, 8, '#4a7a35'); p(10, 11, 2, 5, '#4a7a35');
      p(3, 9, 3, 2, '#5e9448'); p(10, 10, 3, 2, '#5e9448');
    } else if (type === 'fence') {
      p(1, 4, 14, 3, '#a87c4a'); p(1, 10, 14, 3, '#a87c4a'); p(2, 2, 3, 13, '#8a6238'); p(11, 2, 3, 13, '#8a6238');
    }
  }
};

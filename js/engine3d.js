/* Petalbrook 3D — from-scratch software 3D engine (mat4 math + z-buffer rasterizer).
   Renders into a low-res framebuffer, upscaled by CSS. No dependencies. */

/* ---------- vec/mat ---------- */
const V3 = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
};
const M4 = {
  ident: () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  mul(a, b) { // column-major a*b
    const o = new Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
    return o;
  },
  perspective(fovY, aspect, near, far) {
    const f = 1 / Math.tan(fovY / 2), nf = 1 / (near - far);
    return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0];
  },
  lookAt(eye, target, up) {
    const z = V3.norm(V3.sub(eye, target));
    const x = V3.norm(V3.cross(up, z));
    const y = V3.cross(z, x);
    return [
      x[0], y[0], z[0], 0,
      x[1], y[1], z[1], 0,
      x[2], y[2], z[2], 0,
      -V3.dot(x, eye), -V3.dot(y, eye), -V3.dot(z, eye), 1
    ];
  },
  translate(x, y, z) { const m = M4.ident(); m[12] = x; m[13] = y; m[14] = z; return m; },
  rotY(a) { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; },
  rotX(a) { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; },
  rotZ(a) { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
  scale(x, y, z) { const m = M4.ident(); m[0] = x; m[5] = y; m[10] = z; return m; },
  xform(m, x, y, z) {
    return [
      m[0] * x + m[4] * y + m[8] * z + m[12],
      m[1] * x + m[5] * y + m[9] * z + m[13],
      m[2] * x + m[6] * y + m[10] * z + m[14],
      m[3] * x + m[7] * y + m[11] * z + m[15]
    ];
  }
};

/* ---------- mesh builders (positions + triangle indices + per-tri color/emissive) ---------- */
const Mesh = {
  create() { return { v: [], t: [], c: [], e: [] }; },
  tri(m, a, b, c, color, emissive) {
    m.t.push(a, b, c); m.c.push(color); m.e.push(emissive ? 1 : 0);
  },
  quad(m, a, b, c, d, color, emissive) { Mesh.tri(m, a, b, c, color, emissive); Mesh.tri(m, a, c, d, color, emissive); },
  vert(m, x, y, z) { m.v.push(x, y, z); return m.v.length / 3 - 1; },
  // axis-aligned box centered at origin, size w,h,d
  box(m, w, h, d, color, opts) {
    opts = opts || {};
    const x = w / 2, y = h / 2, z = d / 2;
    const p = [
      Mesh.vert(m, -x, -y, -z), Mesh.vert(m, x, -y, -z), Mesh.vert(m, x, y, -z), Mesh.vert(m, -x, y, -z),
      Mesh.vert(m, -x, -y, z), Mesh.vert(m, x, -y, z), Mesh.vert(m, x, y, z), Mesh.vert(m, -x, y, z)
    ];
    const top = opts.top || shadeC(color, 18);
    Mesh.quad(m, 4, 5, 6, 7, top, opts.emissive);       // +z? top
    Mesh.quad(m, 1, 0, 3, 2, shadeC(color, -14));       // bottom
    Mesh.quad(m, 5, 1, 2, 6, color, opts.emissive);     // front +z
    Mesh.quad(m, 0, 4, 7, 3, shadeC(color, -8));        // back
    Mesh.quad(m, 7, 6, 2, 3, shadeC(color, -20));       // top face y+
    Mesh.quad(m, 4, 0, 1, 5, shadeC(color, 10));        // side
    return m;
  },
  // prism roof: width w (x), depth d (z), height h, ridge along x
  roof(m, w, d, h, color) {
    const x = w / 2, z = d / 2;
    const a = Mesh.vert(m, -x, 0, -z), b = Mesh.vert(m, x, 0, -z), c = Mesh.vert(m, x, 0, z), d2 = Mesh.vert(m, -x, 0, z);
    const r1 = Mesh.vert(m, -x, h, 0), r2 = Mesh.vert(m, x, h, 0);
    Mesh.tri(m, a, b, r2, shadeC(color, -10));
    Mesh.tri(m, a, r2, r1, shadeC(color, -10));
    Mesh.tri(m, d2, c, r2, shadeC(color, -22));
    Mesh.tri(m, d2, r2, r1, shadeC(color, -22));
    Mesh.quad(m, a, r1, b, b, shadeC(color, -34)); // gable ends approx
    Mesh.tri(m, c, d2, r1, shadeC(color, -34));
    Mesh.tri(m, r1, c, r2, shadeC(color, -34));
    return m;
  },
  // cone (tree canopy), radius r, height h, segments n
  cone(m, r, h, n, color) {
    const base = [];
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2;
      base.push(Mesh.vert(m, Math.cos(a) * r, 0, Math.sin(a) * r));
    }
    const tip = Mesh.vert(m, 0, h, 0);
    const topC = shadeC(color, 22);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      Mesh.tri(m, base[i], base[j], tip, i % 2 ? color : topC);
    }
    return m;
  },
  // flat quad on ground (y=0)
  groundQuad(m, x0, z0, x1, z1, y, color) {
    const a = Mesh.vert(m, x0, y, z0), b = Mesh.vert(m, x1, y, z0), c = Mesh.vert(m, x1, y, z1), d = Mesh.vert(m, x0, y, z1);
    Mesh.quad(m, a, b, c, d, color);
    return m;
  }
};

function shadeC(c, amt) {
  if (Array.isArray(c)) return c.map(v => Math.max(0, Math.min(255, Math.round(v + amt))));
  const n = parseInt(c.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return [r, g, b];
}
function hexRGB(c) { return '#' + [c[0], c[1], c[2]].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
// CSS-string shade helper (used by sprites.js portraits)
function shade(hex, amt) { return hexRGB(shadeC(hex, amt)); }

/* ---------- software renderer ---------- */
const Renderer = {
  init(canvas, w, h) {
    this.canvas = canvas; this.w = w; this.h = h;
    canvas.width = w; canvas.height = h;
    this.ctx = canvas.getContext('2d');
    this.img = this.ctx.createImageData(w, h);
    this.fb = new Uint32Array(this.img.data.buffer);
    this.zb = new Float32Array(w * h);
    this.tris = [];
    this._stars = [];
    for (let i = 0; i < 90; i++) this._stars.push([Math.random(), Math.random(), Math.random() * 2 + 0.5]);
  },

  begin(env) {
    this.env = env;
    this.tris.length = 0;
  },

  _drawSky(env) {
    const w = this.w, h = this.h;
    const top = env.skyTop, bot = env.skyBot;
    for (let y = 0; y < h; y++) {
      const t = y / h;
      const r = top[0] + (bot[0] - top[0]) * t, g = top[1] + (bot[1] - top[1]) * t, b = top[2] + (bot[2] - top[2]) * t;
      const col = (255 << 24) | (Math.round(b) << 16) | (Math.round(g) << 8) | Math.round(r);
      for (let x = 0; x < w; x++) this.fb[y * w + x] = col;
    }
    // stars at night
    if (env.night > 0.05) {
      for (const s of this._stars) {
        const x = Math.floor(s[0] * w), y = Math.floor(s[1] * h * 0.6);
        if (x < w && y < h) {
          const a = env.night * (0.4 + 0.6 * Math.abs(Math.sin(s[2] * 7)));
          const c = this.fb[y * w + x];
          const r = (c & 255) + 255 * a * 0.9, g = ((c >> 8) & 255) + 255 * a * 0.9, b = ((c >> 16) & 255) + 255 * a * 0.9;
          this.fb[y * w + x] = (255 << 24) | (Math.min(255, b) << 16) | (Math.min(255, g) << 8) | Math.min(255, r);
        }
      }
    }
    // sun / moon disc
    if (env.sunScreen) {
      const [sx, sy] = env.sunScreen;
      const col = env.sunCol;
      const r = env.night > 0.5 ? 7 : 11;
      for (let y = Math.max(0, sy - r - 3); y < Math.min(h, sy + r + 3); y++)
        for (let x = Math.max(0, sx - r - 3); x < Math.min(w, sx + r + 3); x++) {
          const d = Math.hypot(x - sx, y - sy);
          if (d < r) this.fb[y * w + x] = (255 << 24) | (col[2] << 16) | (col[1] << 8) | col[0];
          else if (d < r + 3) {
            const c = this.fb[y * w + x], f = (1 - (d - r) / 3) * 0.35;
            this.fb[y * w + x] = (255 << 24) | (Math.min(255, ((c >> 16) & 255) + col[2] * f) << 16) | (Math.min(255, ((c >> 8) & 255) + col[1] * f) << 8) | Math.min(255, (c & 255) + col[0] * f);
          }
        }
    }
  },

  // add a mesh with a model matrix
  add(mesh, model, opts) {
    opts = opts || {};
    const n = mesh.v.length / 3;
    const wp = new Array(n);
    for (let i = 0; i < n; i++) {
      const p = M4.xform(model, mesh.v[i * 3], mesh.v[i * 3 + 1], mesh.v[i * 3 + 2]);
      wp[i] = p;
    }
    const t = mesh.t;
    for (let i = 0; i < t.length; i += 3) {
      this.tris.push({
        a: wp[t[i]], b: wp[t[i + 1]], c: wp[t[i + 2]],
        col: mesh.c[i / 3], em: mesh.e[i / 3], water: opts.water ? 1 : 0
      });
    }
  },

  render(cam) {
    const w = this.w, h = this.h, fb = this.fb, zb = this.zb;
    zb.fill(Infinity);
    const proj = M4.perspective(cam.fov, w / h, 0.1, 400);
    const view = M4.lookAt(cam.eye, cam.target, [0, 1, 0]);
    const vp = M4.mul(proj, view);
    const env = this.env;
    // project sun/moon direction for the sky disc
    if (env.sunDir) {
      const sp = M4.xform(vp, cam.eye[0] + env.sunDir[0] * 120, cam.eye[1] + env.sunDir[1] * 120, cam.eye[2] + env.sunDir[2] * 120);
      if (sp[3] > 0) env.sunScreen = [Math.round((sp[0] / sp[3] * 0.5 + 0.5) * w), Math.round((0.5 - sp[1] / sp[3] * 0.5) * h)];
      else env.sunScreen = null;
    }
    this._drawSky(env);
    const sun = env.sunDir, sunC = env.sunCol3, amb = env.ambient, fogC = env.fog, fogD = env.fogD;
    for (let i = 0; i < this.tris.length; i++) {
      const tr = this.tris[i];
      let a = M4.xform(vp, tr.a[0], tr.a[1], tr.a[2]);
      let b = M4.xform(vp, tr.b[0], tr.b[1], tr.b[2]);
      let c = M4.xform(vp, tr.c[0], tr.c[1], tr.c[2]);
      // near clip (w >= 0.1)
      const pts = clipNear([a, b, c]);
      if (pts.length < 3) continue;
      // build polygon fan
      for (let k = 1; k < pts.length - 1; k++) {
        this._raster(pts[0], pts[k], pts[k + 1], tr, vp);
      }
    }
    this.ctx.putImageData(this.img, 0, 0);
  },

  _raster(A, B, C, tr, vp) {
    const w = this.w, h = this.h, fb = this.fb, zb = this.zb;
    const toScreen = (p) => {
      const iw = 1 / p[3];
      return [ (p[0] * iw * 0.5 + 0.5) * w, (0.5 - p[1] * iw * 0.5) * h, p[2] * iw, iw ];
    };
    const sa = toScreen(A), sb = toScreen(B), sc = toScreen(C);
    // backface cull
    const area = (sb[0] - sa[0]) * (sc[1] - sa[1]) - (sc[0] - sa[0]) * (sb[1] - sa[1]);
    if (area <= 0) return;
    // world normal for lighting
    const wA = tr.a, wB = tr.b, wC = tr.c;
    const n = V3.norm(V3.cross(V3.sub(wB, wA), V3.sub(wC, wA)));
    let li = tr.em ? 1 : (this.env.ambient[0] + this.env.sunCol3[0] * Math.abs(V3.dot(n, this.env.sunDir)));
    let col = tr.col;
    let r, g, b;
    if (tr.water) {
      const t = this.env.time * 1.5 + (wA[0] + wA[2]);
      const sh = 0.85 + 0.15 * Math.sin(t);
      r = col[0] * li * sh * 0.4 + 40; g = col[1] * li * sh * 0.7 + 70; b = col[2] * li * sh + 90;
    } else if (tr.em) {
      r = col[0]; g = col[1]; b = col[2];
    } else {
      const li2 = Math.min(1.6, li);
      r = col[0] * li2; g = col[1] * li2; b = col[2] * li2;
    }
    // fog
    const dist = (wA[0] - this.env.camEye[0]) ** 2 + (wA[1] - this.env.camEye[1]) ** 2 + (wA[2] - this.env.camEye[2]) ** 2;
    const fogF = 1 - Math.exp(-dist * this.env.fogD);
    r = r + (this.env.fog[0] - r) * fogF;
    g = g + (this.env.fog[1] - g) * fogF;
    b = b + (this.env.fog[2] - b) * fogF;
    const packed = (255 << 24) | (Math.min(255, b | 0) << 16) | (Math.min(255, g | 0) << 8) | Math.min(255, r | 0);
    // rasterize
    const minX = Math.max(0, Math.floor(Math.min(sa[0], sb[0], sc[0])));
    const maxX = Math.min(w - 1, Math.ceil(Math.max(sa[0], sb[0], sc[0])));
    const minY = Math.max(0, Math.floor(Math.min(sa[1], sb[1], sc[1])));
    const maxY = Math.min(h - 1, Math.ceil(Math.max(sa[1], sb[1], sc[1])));
    const d = (sb[0] - sa[0]) * (sc[1] - sa[1]) - (sc[0] - sa[0]) * (sb[1] - sa[1]);
    if (d === 0) return;
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const w0 = ((sb[0] - x) * (sc[1] - y) - (sc[0] - x) * (sb[1] - y)) / d;
        const w1 = ((sc[0] - x) * (sa[1] - y) - (sa[0] - x) * (sc[1] - y)) / d;
        const w2 = 1 - w0 - w1;
        if (w0 < 0 || w1 < 0 || w2 < 0) continue;
        const z = w0 * sa[2] + w1 * sb[2] + w2 * sc[2];
        const idx = y * w + x;
        if (z < zb[idx]) { zb[idx] = z; fb[idx] = packed; }
      }
    }
  }
};

// clip polygon against near plane w >= 0.1 (clip space)
function clipNear(pts) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    const pin = p[3] >= 0.1, qin = q[3] >= 0.1;
    if (pin) out.push(p);
    if (pin !== qin) {
      const t = (0.1 - p[3]) / (q[3] - p[3]);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t, 0.1]);
    }
  }
  return out;
}

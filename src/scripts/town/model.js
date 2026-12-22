// Unpacks the town data and turns it into meshes. Everything here runs once.
import { BufferGeometry, BufferAttribute } from "three";

export const V = 0.62; // world height of one 2.5 m step (a cell is 1 wide)

async function inflate(b64) {
  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate"));
  return new Response(stream).arrayBuffer();
}

export async function unpack(d) {
  const [h, m, b, boats] = await Promise.all([d.h, d.m, d.b, d.boats].map(inflate));
  const diff = new Int8Array(h), H = new Uint8Array(diff.length);
  for (let y = 0; y < d.ny; y++) for (let x = 0, v = 0; x < d.nx; x++) H[y * d.nx + x] = v += diff[y * d.nx + x];
  return { ...d, H, M: new Uint8Array(m), B: new Uint16Array(b), boats: new Int16Array(boats) };
}

/* Town mesh. Flat runs are merged, so 42,000 columns come out as one small mesh. */
export function townGeometry({ nx, ny, H, M, B }) {
  const pos = [], att = [], idx = [];
  let n = 0;
  const at = (x, y) => (x < 0 || y < 0 || x >= nx || y >= ny ? 0 : H[y * nx + x]);
  const quad = (p, dir, base, id, mat) => {
    pos.push(...p); for (let i = 0; i < 4; i++) att.push(dir, base, id, mat);
    idx.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4;
  };
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; ) { // tops
    const i = y * nx + x, h = H[i], m = M[i], b = B[i];
    let e = x + 1; while (e < nx && H[y * nx + e] === h && M[y * nx + e] === m && B[y * nx + e] === b) e++;
    if (h) quad([x, h * V, y, x, h * V, y + 1, e, h * V, y + 1, e, h * V, y], 0, h, b, m);
    x = e;
  }
  const side = (dir, dx, dy, len, lines, cell, make) => {
    for (let l = 0; l < lines; l++) for (let k = 0; k < len; ) {
      const [x, y] = cell(l, k), i = y * nx + x, h = H[i], o = at(x + dx, y + dy), b = B[i], m = M[i];
      let e = k + 1;
      if (h > o) {
        for (; e < len; e++) { const [p, q] = cell(l, e), j = q * nx + p; if (H[j] !== h || B[j] !== b || M[j] !== m || at(p + dx, q + dy) !== o) break; }
        quad(make(l, k, e, o * V, h * V), dir, o, b, m);
      }
      k = e;
    }
  };
  side(1, 1, 0, ny, nx, (l, k) => [l, k], (l, a, b, lo, hi) => [l + 1, lo, b, l + 1, lo, a, l + 1, hi, a, l + 1, hi, b]);
  side(2, -1, 0, ny, nx, (l, k) => [l, k], (l, a, b, lo, hi) => [l, lo, a, l, lo, b, l, hi, b, l, hi, a]);
  side(3, 0, 1, nx, ny, (l, k) => [k, l], (l, a, b, lo, hi) => [a, lo, l + 1, b, lo, l + 1, b, hi, l + 1, a, hi, l + 1]);
  side(4, 0, -1, nx, ny, (l, k) => [k, l], (l, a, b, lo, hi) => [b, lo, l, a, lo, l, a, hi, l, b, hi, l]);
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("a", new BufferAttribute(new Uint16Array(att), 4));
  g.setIndex(new BufferAttribute(new Uint32Array(idx), 1));
  return g;
}

/* The shop, drawn in small blocks. z runs along the front, x points out to sea. */
export const S = 0.16, SHOP = { W: 26, D: 18, H: 30 };
export function shopGeometry() {
  const { W, D, H: T } = SHOP, vox = new Uint8Array(W * D * T), at = (z, y, x) => (z < 0 || y < 0 || x < 0 || z >= W || y >= T || x >= D ? 0 : vox[(y * D + x) * W + z]);
  const set = (z, y, x, c) => { if (z >= 0 && y >= 0 && x >= 0 && z < W && y < T && x < D) vox[(y * D + x) * W + z] = c; };
  const box = (z0, z1, y0, y1, x0, x1, c) => { for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(z, y, x, c); };
  const [G, WH, K, L, SL] = [1, 2, 3, 4, 5];
  box(1, 24, 0, 17, 0, 13, G); box(0, 25, 0, 0, 0, 14, WH);
  box(2, 15, 1, 7, 13, 13, WH); box(3, 14, 2, 6, 13, 13, L); box(8, 9, 2, 6, 13, 13, WH); set(8, 2, 13, L);
  for (let y = 2; y <= 6; y++) { set(9, y, 13, WH); set(8, y, 13, L); }
  box(17, 23, 1, 7, 13, 13, WH); box(18, 22, 1, 6, 13, 13, K); box(19, 21, 3, 6, 13, 13, L);
  box(1, 24, 9, 11, 14, 14, K);
  for (let z = 1; z <= 24; z++) { const c = ((z - 1) >> 1) % 2 ? WH : G; set(z, 8, 14, c); set(z, 8, 15, c); set(z, 7, 16, c); set(z, 7, 17, c); }
  for (const z of [4, 16]) { box(z, z + 5, 12, 16, 13, 13, WH); box(z + 1, z + 4, 13, 15, 13, 13, L); set(z + 3, 13, 13, WH); set(z + 3, 14, 13, WH); set(z + 3, 15, 13, WH); }
  for (const z of [1, 24]) { box(z, z, 4, 6, 4, 8, L); box(z, z, 13, 15, 5, 8, L); }
  box(0, 25, 17, 17, 0, 14, WH);
  for (let k = 0; k < 7; k++) box(1, 24, 18 + k, 18 + k, k, 13 - k, k === 6 ? WH : SL);
  box(20, 22, 20, 28, 5, 8, WH); box(20, 22, 27, 27, 4, 9, G); set(21, 29, 6, K); set(21, 29, 7, K);
  const pos = [], nor = [], col = [], cen = [], idx = []; let n = 0;
  const F = [[[0, 1, 0], [1, 0, 0], [0, 0, 1]], [[0, -1, 0], [0, 0, 1], [1, 0, 0]], [[0, 0, 1], [1, 0, 0], [0, -1, 0]], [[0, 0, -1], [1, 0, 0], [0, 1, 0]], [[1, 0, 0], [0, 0, 1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, -1, 0]]];
  for (let y = 0; y < T; y++) for (let x = 0; x < D; x++) for (let z = 0; z < W; z++) {
    const c = at(z, y, x); if (!c) continue;
    const r = Math.abs(Math.sin(z * 12.9 + y * 78.2 + x * 37.7) * 43758.5) % 1, delay = (y / T) * 0.72 + r * 0.28;
    for (const [N, U, Q] of F) { // axes are (z, y, x)
      if (at(z + N[0], y + N[1], x + N[2])) continue;
      const o = [z + N[0], y + N[1], x + N[2]];
      for (const [u, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const p = [0, 1, 2].map((i) => 0.5 + 0.5 * (N[i] + U[i] * u + Q[i] * q));
        const s1 = !!at(...o.map((v, i) => v + U[i] * u)), s2 = !!at(...o.map((v, i) => v + Q[i] * q)), k = !!at(...o.map((v, i) => v + U[i] * u + Q[i] * q));
        const ao = s1 && s2 ? 0 : 3 - (s1 + s2 + k);
        pos.push((x + p[2]) * S, (y + p[1]) * S, (z + p[0]) * S); nor.push(N[2], N[1], N[0]); col.push(c, ao / 3);
        cen.push((x + 0.5) * S, (y + 0.5) * S, (z + 0.5) * S, delay);
      }
      idx.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4;
    }
  }
  const g = new BufferGeometry(), f = (a, s) => new BufferAttribute(new Float32Array(a), s);
  g.setAttribute("position", f(pos, 3)); g.setAttribute("normal", f(nor, 3)); g.setAttribute("c", f(col, 2)); g.setAttribute("cen", f(cen, 4)); g.setIndex(idx);
  return g;
}

/* Shadows for a height map: for every cell, how high the shade reaches. One cheap pass per sun position. */
export function shade(world, nx, ny, sx, sz, slope, out) {
  // sx, sz point from the ground towards the sun
  const major = Math.abs(sx) >= Math.abs(sz), a = major ? sx : sz, step = slope * Math.hypot(sx, sz) / Math.abs(a), other = (major ? sz : sx) / Math.abs(a), dir = Math.sign(a);
  const A = major ? nx : ny, B = major ? ny : nx, id = major ? (i, j) => j * nx + i : (i, j) => i * nx + j;
  const f0 = Math.floor(other), w = other - f0;
  for (let k = 0; k < A; k++) {
    const i = dir > 0 ? A - 1 - k : k, up = i + dir;
    for (let j = 0; j < B; j++) {
      let v = 0;
      if (up >= 0 && up < A) {
        const p = j + f0, q = p + 1, c = p >= 0 && p < B ? id(up, p) : -1, d = q >= 0 && q < B ? id(up, q) : -1;
        const e = c < 0 ? 0 : Math.max(world[c], out[c]), g = d < 0 ? 0 : Math.max(world[d], out[d]);
        v = Math.max(0, e + (g - e) * w - step);
      }
      out[id(i, j)] = v;
    }
  }
}

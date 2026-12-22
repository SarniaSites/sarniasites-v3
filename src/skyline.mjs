// The real skyline of Town from the sea, taken from the 3D model. Used as the edge between dark and white sections.
import { inflateSync } from "node:zlib";
import d from "./data/town.js";
const diff = new Int8Array(inflateSync(Buffer.from(d.h, "base64"))), H = [];
for (let y = 0; y < d.ny; y++) for (let x = 0, v = 0; x < d.nx; x++) H[y * d.nx + x] = v += diff[y * d.nx + x];
const cols = [];
for (let z = d.ny - 1; z > 1; z -= 2) { let m = 0; for (let x = 0; x < 150; x++) m = Math.max(m, H[z * d.nx + x], H[(z - 1) * d.nx + x]); cols.push(m); }
const lo = Math.min(...cols), W = 16, U = 5;
export const skyline = (() => {
  const top = Math.max(...cols), h = (top - lo) * U + 16; let p = `M0 ${h + 2}`;
  cols.forEach((c, i) => { const y = h - 16 - (c - lo) * U; p += `V${y}H${(i + 1) * W}`; });
  return { d: p + `V${h + 2}Z`, w: cols.length * W, h };
})();

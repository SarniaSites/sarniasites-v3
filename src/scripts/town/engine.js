// The block model of St Peter Port. One draw call for Town, one for its reflection, no lights or shadow maps.
import { BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, DataTexture, DoubleSide, FloatType, Group, HalfFloatType, InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh, LinearFilter, DataUtils, MathUtils, Matrix4, Mesh, MeshBasicMaterial, NearestFilter, PerspectiveCamera, PlaneGeometry, RedFormat, Scene, ShaderMaterial, UnsignedByteType, Vector2, Vector3, WebGLRenderer } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import raw from "../../data/town.js";
import { S, SHOP, V, shade, shopGeometry, townGeometry, unpack } from "./model.js";
import * as G from "./shaders.js";

const clamp = MathUtils.clamp, mix = MathUtils.lerp, smooth = (a, b, v) => MathUtils.smoothstep(v, a, b);
const NIGHT = new Color("#0b0d0b"), DAY = new Color("#ffffff");
[NIGHT, DAY].forEach((c) => c.convertLinearToSRGB()); // we work in display colours throughout

// Camera stops: where it is, what it looks at, zoom. Wide screens and phones get their own.
const SHOPPOS = [138.55, 2 * V, 161];
const C = [139.8, 3.2, 163.1];
export const STOPS = {
  wide: [
    { p: [290, 46, 215], t: [128, 8, 156], f: 23, x: 0, y: -0.19 },
    { p: [158, 11.5, 176], t: [C[0], 1.2, C[2]], f: 30, x: 0.2, y: 0 },
    { p: [155.5, 6.6, 172.5], t: [C[0], 3.1, C[2]], f: 30, x: 0.2, y: 0 },
    { p: [160, 5.0, 166.2], t: [C[0], 3.9, C[2]], f: 30, x: 0.2, y: 0 },
  ],
  tall: [
    { p: [288, 42, 212], t: [134, 6, 158], f: 25, x: 0, y: -0.36 },
    { p: [162, 15, 179], t: [C[0], 1.4, C[2]], f: 36, x: 0, y: -0.14 },
    { p: [159, 7.4, 173], t: [C[0], 3.0, C[2]], f: 36, x: 0, y: -0.14 },
    { p: [163, 5.4, 166.2], t: [C[0], 4, C[2]], f: 36, x: 0, y: -0.14 },
  ],
};

export async function mount(host, opts = {}) {
  const d = await unpack(raw), { nx, ny, H } = d;
  const phone = matchMedia("(max-width: 899px)").matches;
  const gl = new WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance", preserveDrawingBuffer: !!opts.keep });
  const maxDpr = Math.min(devicePixelRatio || 1, opts.dpr || (phone ? 2 : 1.75)); let dpr = maxDpr;
  gl.setPixelRatio(dpr); gl.sortObjects = true; gl.outputColorSpace = "srgb-linear"; host.append(gl.domElement);
  const scene = new Scene(), cam = new PerspectiveCamera(30, 1, 1, 700);

  /* shared light */
  const world = Float32Array.from(H, (h) => h * V), reach = new Float32Array(nx * ny), half = new Uint16Array(nx * ny);
  const tShade = new DataTexture(half, nx, ny, RedFormat, HalfFloatType); tShade.minFilter = tShade.magFilter = LinearFilter;
  const tH = new DataTexture(H, nx, ny, RedFormat, UnsignedByteType); tH.minFilter = tH.magFilter = NearestFilter; tH.unpackAlignment = 1; tH.needsUpdate = true;
  const U = { uDay: { value: 0 }, uTime: { value: 0 }, uBg: { value: NIGHT.clone() }, uSun: { value: new Vector3() }, uGreen: { value: new Vector3(0x35 / 255, 0xe0 / 255, 0x6b / 255) }, uFog: { value: new Vector2(230, 420) },
    tShade: { value: tShade }, tH: { value: tH }, uGrid: { value: new Vector2(nx, ny) }, uRise: { value: 0 }, uHover: { value: -1 }, uFrom: { value: new Vector2(150, 160) }, uBuild: { value: 0 }, uOpen: { value: 0 } };
  let sunKey = "";
  const sun = (az, el, shopH) => {
    const key = `${az.toFixed(3)},${el.toFixed(3)},${shopH.toFixed(1)}`; if (key === sunKey) return; sunKey = key;
    const c = Math.cos(el), x = Math.cos(az) * c, z = Math.sin(az) * c; U.uSun.value.set(x, Math.sin(el), z);
    for (let zz = 161; zz < 165; zz++) for (let xx = 138; xx < 141; xx++) world[zz * nx + xx] = 2 * V + shopH;
    shade(world, nx, ny, x, z, Math.tan(el), reach);
    for (let i = 0; i < reach.length; i++) half[i] = DataUtils.toHalfFloat(reach[i]);
    tShade.needsUpdate = true;
  };

  /* town, its reflection, the sea */
  const tg = townGeometry(d), mk = (vs, fs, o = {}, own = {}) => new ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: { ...U, ...own }, ...o });
  const town = new Mesh(tg, mk(G.TOWN_VS, G.TOWN_FS, {}, { uFlip: { value: 0 } })); town.frustumCulled = false; scene.add(town);
  const mirror = new Mesh(tg, mk(G.TOWN_VS, G.TOWN_FS, { side: DoubleSide }, { uFlip: { value: 1 } })); mirror.frustumCulled = false; mirror.renderOrder = -2; scene.add(mirror);
  const sea = new Mesh(new PlaneGeometry(1600, 1600).rotateX(-Math.PI / 2), mk(G.SEA_VS, G.SEA_FS, { transparent: true, depthWrite: true })); sea.position.set(150, 0, 140); sea.renderOrder = -1; scene.add(sea);

  /* boats and pontoons */
  const box = (w, h, l, x, y, z) => new BoxGeometry(w, h, l).translate(x, y, z);
  const hull = mergeGeometries([box(1.15, 0.2, 0.4, 0, 0.08, 0), box(0.45, 0.2, 0.28, -0.12, 0.26, 0), box(0.045, 1.5, 0.045, 0.14, 0.9, 0)]);
  const bg = new InstancedBufferGeometry(); bg.index = hull.index; bg.setAttribute("position", hull.attributes.position); bg.setAttribute("normal", hull.attributes.normal);
  const nb = d.boats.length / 4, inst = new Float32Array(nb * 4), sz = new Float32Array(nb);
  for (let i = 0; i < nb; i++) { const b = d.boats.subarray(i * 4, i * 4 + 4); inst.set([b[0] / 80, b[1] / 80, -b[2] / 1000, (i * 0.618) % 1], i * 4); sz[i] = b[3] / 100; }
  bg.setAttribute("inst", new InstancedBufferAttribute(inst, 4)); bg.setAttribute("sz", new InstancedBufferAttribute(sz, 1)); bg.instanceCount = nb;
  const boats = new Mesh(bg, mk(G.BOAT_VS, G.BOAT_FS)); boats.frustumCulled = false; scene.add(boats);
  const pm = new MeshBasicMaterial(), pont = new InstancedMesh(new BoxGeometry(1, 0.12, 0.22).translate(0.5, 0.04, 0), pm, d.pont.length), M = new Matrix4();
  d.pont.forEach(([x0, y0, x1, y1], i) => { const L = Math.hypot(x1 - x0, y1 - y0); M.makeRotationY(-Math.atan2(y1 - y0, x1 - x0)).scale(new Vector3(L, 1, 1)).setPosition(x0, 0, y0); pont.setMatrixAt(i, M); }); pont.frustumCulled = false; scene.add(pont);

  /* the plot, the shop, the sign, the customers */
  const shop = new Group(); shop.position.set(...SHOPPOS); scene.add(shop);
  const sm = new Mesh(shopGeometry(), mk(G.SHOP_VS, G.SHOP_FS, { side: DoubleSide })); sm.frustumCulled = false; shop.add(sm);
  const ring = new BufferGeometry(), w = SHOP.W * S, dd = 14 * S, t = 0.09, e = 0.22;
  { const p = [], r = (x0, z0, x1, z1) => p.push(x0, 0, z0, x0, 0, z1, x1, 0, z1, x0, 0, z0, x1, 0, z1, x1, 0, z0); r(-e, -e, dd + e, -e + t); r(-e, w + e - t, dd + e, w + e); r(-e, -e, -e + t, w + e); r(dd + e - t, -e, dd + e, w + e); ring.setAttribute("position", new BufferAttribute(new Float32Array(p), 3)); }
  const gm = new MeshBasicMaterial({ side: DoubleSide, transparent: true }); gm.color.setRGB(0x35 / 255, 0xe0 / 255, 0x6b / 255);
  const plot = new Mesh(ring, gm); plot.position.y = 0.03; shop.add(plot);
  const beacon = new Mesh(new PlaneGeometry(dd + 2 * e, w + 2 * e).rotateX(-Math.PI / 2).translate(dd / 2, 0.02, w / 2), gm.clone()); shop.add(beacon); // the green square you can see from out at sea
  const cv = document.createElement("canvas"); cv.width = 1536; cv.height = 192; const cx = cv.getContext("2d"), tex = new CanvasTexture(cv); tex.anisotropy = 8;
  const sign = new Mesh(new PlaneGeometry(24 * S, 3 * S), new MeshBasicMaterial({ map: tex, transparent: true })); sign.rotation.y = Math.PI / 2; sign.position.set(15 * S + 0.012, 10.5 * S, 13 * S); shop.add(sign);
  let label = null;
  const name = (v) => { const s = (v || "").trim() || "Your business"; if (s === label) return; label = s; cx.fillStyle = "#0e100e"; cx.fillRect(0, 0, 1536, 192); cx.fillStyle = "#fff"; cx.textAlign = "center"; cx.textBaseline = "middle";
    let f = 132; const set = () => (cx.font = `700 ${f}px "Host Grotesk Variable", Helvetica, Arial, sans-serif`); set(); while (cx.measureText(s).width > 1420 && f > 40) { f -= 4; set(); } cx.fillText(s, 768, 102); tex.needsUpdate = true; dirty = true; };
  const folk = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial(), 4 * 5); folk.frustumCulled = false; scene.add(folk);
  const people = [[0, 0.3], [0.21, 0.9], [0.4, 0.1], [0.62, 0.7], [0.83, 0.5]], col = new Color();
  const walk = (time, on, day) => { people.forEach(([o, k], i) => {
      const u = (o + time * 0.035) % 1, fromZ = i % 2 ? 1 : -1, dx = SHOPPOS[0] + 14.6 * S, dz = SHOPPOS[2] + 20.5 * S;
      let x, z; if (u < 0.72) { const q = u / 0.72; x = dx + 1.15 + k * 0.25; z = dz + fromZ * (1 - q) * 8; } else { const q = (u - 0.72) / 0.28; x = mix(dx + 1.15 + k * 0.25, dx - 0.2, q); z = dz; }
      const s = on * smooth(0, 0.05, u) * (1 - smooth(0.96, 1, u)), st = Math.sin(time * 5 + i * 2) * 0.05, a = 2 * V, b = Math.abs(st) * 0.4;
      [[0.15, 0.24, 0.12, 0.33], [0.13, 0.13, 0.13, 0.53], [0.06, 0.22, 0.06, 0.11, st], [0.06, 0.22, 0.06, 0.11, -st]].forEach(([w, h, l, y, off], j) => { const px = u < 0.72 ? [0, off || 0] : [off || 0, 0], sd = j < 2 ? 0 : j === 2 ? 0.04 : -0.04;
        M.makeScale(w * s, h * s, l * s).setPosition(x + px[0] + (u < 0.72 ? sd : 0), a + (y + b) * s, z + px[1] + (u < 0.72 ? 0 : sd)); folk.setMatrixAt(i * 4 + j, M);
        const v = j === 1 ? 0.86 : j > 1 ? 0.2 : [0.12, 0.95, 0.35, 0.98, 0.16][i]; col.setRGB(v, v, v).multiplyScalar(mix(0.5, 1, day)); folk.setColorAt(i * 4 + j, col); }); });
    folk.instanceMatrix.needsUpdate = true; folk.instanceColor.needsUpdate = true; };

  /* direction */
  let W = 0, Hh = 0, stops = STOPS.wide, dirty = true, T = 0, target = 0, rise = opts.still ? 1 : 0, clock = 0, hoverOn = !phone && matchMedia("(hover: hover)").matches;
  const pos = new Vector3(), look = new Vector3(), A = new Vector3(), B = new Vector3(), mouse = new Vector2(), eye = new Vector2();
  const size = () => { W = host.clientWidth; Hh = host.clientHeight; if (!W || !Hh) return; stops = W / Hh < 0.95 ? STOPS.tall : STOPS.wide; gl.setSize(W, Hh, false); cam.aspect = W / Hh; dirty = true; };
  size(); new ResizeObserver(size).observe(host);
  const place = () => {
    const i = Math.min(2, Math.floor(T)), a = stops[i], b = stops[i + 1]; let u = T - i;
    u = u < 0 ? 0 : i === 0 ? u * u * u * (u * (u * 6 - 15) + 10) : smooth(0, 1, u);
    A.set(...a.p); B.set(...b.p); pos.lerpVectors(A, B, u); if (i === 0) pos.y += Math.sin(Math.PI * u) * 10;
    A.set(...a.t); B.set(...b.t); look.lerpVectors(A, B, i === 0 ? 1 - Math.pow(1 - u, 2.2) : u);
    const far = 1 - clamp(T, 0, 1), sway = opts.still ? 0 : 1; pos.x += eye.x * -7 * far * sway + eye.x * 0.35; pos.y += eye.y * 3.5 * far * sway; pos.z += (Math.sin(clock * 0.07) * 6 * far + eye.x * -10 * far) * sway;
    cam.position.copy(pos); cam.lookAt(look); const narrow = clamp(1.6 / cam.aspect, 1, 1.25); cam.fov = mix(a.f, b.f, u) * (cam.aspect < 0.95 ? 1 : narrow);
    const near = 1 - far; U.uFog.value.set(mix(240, 70, near), mix(430, 230, near));
    const ox = mix(a.x, b.x, u) * clamp((cam.aspect - 0.95) * 2.2, 0, 1), oy = mix(a.y, b.y, u); cam.setViewOffset(W, Hh, -ox * W, oy * Hh, W, Hh);
  };
  const state = () => {
    const build = smooth(1.08, 1.9, T), dawn = smooth(2.12, 2.9, T); U.uBuild.value = build; U.uDay.value = dawn; U.uOpen.value = dawn;
    U.uBg.value.lerpColors(NIGHT, DAY, dawn); gl.setClearColor(U.uBg.value, 1);
    // moon first, then the sun coming up out of the sea to the east
    sun(mix(0.95, -0.42, smooth(2, 2.95, T)), mix(0.62, 0.5, dawn) - Math.sin(Math.PI * smooth(2.0, 2.95, T)) * 0.44, build * 3.4);
    pm.color.setScalar(mix(0.17, 0.82, dawn)); gm.opacity = 1 - smooth(1.7, 2, T); beacon.material.opacity = 1 - smooth(0.45, 0.95, T); beacon.visible = beacon.material.opacity > 0.01; plot.visible = gm.opacity > 0.01;
    sign.material.opacity = smooth(0.8, 0.98, build); sign.visible = build > 0.8; folk.visible = dawn > 0.4;
  };
  const ray = new Vector3(), o = new Vector3();
  const pick = () => { // walk along the ray until it hits a roof
    if (!hoverOn || T > 0.25 || rise < 1 || !mouse.on) return -1;
    ray.set(mouse.x, mouse.y, 0.5).unproject(cam).sub(cam.position).normalize(); o.copy(cam.position); const k = Math.max(0, (o.y - 26) / -ray.y); o.addScaledVector(ray, isFinite(k) ? k : 0);
    for (let i = 0; i < 900; i++) { o.addScaledVector(ray, 0.4); if (o.y < 0) return -1; const x = Math.floor(o.x), z = Math.floor(o.z); if (x < 0 || z < 0 || x >= nx || z >= ny) continue; const j = z * nx + x; if (o.y <= H[j] * V) return d.B[j] || -1; } return -1; };
  const frame = () => { place(); state(); walk(clock, smooth(2.45, 2.75, T), U.uDay.value); cam.updateProjectionMatrix(); gl.render(scene, cam); };

  let on = false, raf = 0, last = 0, slow = 0, n = 0;
  const loop = (ts) => {
    raf = on ? requestAnimationFrame(loop) : 0; const dt = Math.min(0.05, (ts - last) / 1000 || 0.016); last = ts;
    clock += dt; U.uTime.value = clock; rise = Math.min(1, rise + dt / 3.1); U.uRise.value = rise;
    const k = 1 - Math.pow(0.0015, dt); T += (target - T) * k; if (Math.abs(target - T) < 0.0004) T = target;
    eye.x += ((mouse.on ? mouse.x : 0) - eye.x) * k * 0.4; eye.y += ((mouse.on ? mouse.y : 0) - eye.y) * k * 0.4;
    if (n % 3 === 0) U.uHover.value = pick(); frame(); opts.onframe?.(T, U.uDay.value);
    if (++n > 40 && dpr > 0.9) { slow = slow * 0.94 + dt * 0.06; if (n > 90 && slow > 0.026) { dpr = Math.max(0.9, dpr - 0.3); gl.setPixelRatio(dpr); size(); n = 41; slow = 0.016; } }
  };
  name(opts.name); U.uRise.value = rise;
  host.addEventListener("pointermove", (ev) => { if (ev.pointerType !== "mouse") return; const r = host.getBoundingClientRect(); mouse.set(((ev.clientX - r.left) / r.width) * 2 - 1, 1 - ((ev.clientY - r.top) / r.height) * 2); mouse.on = true; }, { passive: true });
  host.addEventListener("pointerleave", () => { mouse.on = false; });
  return {
    set: (v) => { target = clamp(v, 0, 3); }, name, still: (v, time = 4) => { size(); T = target = v; clock = time; U.uTime.value = time; rise = 1; U.uRise.value = 1; frame(); }, rise: (v) => { U.uRise.value = v; frame(); },
    // used by tools/stills.mjs to make the pictures on other pages
    shot: ({ p, t, f, x = 0, y = 0, day = 0, build = 1, az = 0.95, el = 0.62, fog = [260, 460], people = 0, green = 0 }) => { size(); rise = 1; U.uRise.value = 1; T = target = 2; clock = 4; U.uTime.value = 4; state(); U.uDay.value = day; U.uBuild.value = build; U.uBg.value.lerpColors(NIGHT, DAY, day); gl.setClearColor(U.uBg.value, 1); sun(az, el, build * 3.4); pm.color.setScalar(mix(0.17, 0.82, day)); sign.visible = build > 0.9; sign.material.opacity = 1; plot.visible = !!green; gm.opacity = 1; beacon.visible = false; folk.visible = !!people; walk(9, 1, day);
      cam.position.set(...p); cam.lookAt(...t); cam.fov = f; U.uFog.value.set(...fog); cam.setViewOffset(W, Hh, -x * W, y * Hh, W, Hh); cam.updateProjectionMatrix(); gl.render(scene, cam); },
    run: (v) => { if (v === on) return; on = v; if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }, stops: STOPS, info: () => gl.info.render, canvas: gl.domElement, hover: (v) => { U.uHover.value = v; },
  };
}

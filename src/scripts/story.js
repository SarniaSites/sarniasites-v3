// Ties the block model of Town to the scroll position on the home page.
import { recall, keep } from "./store.js";
const seg = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));

export default async function story(el, still) {
  const stage = el.querySelector(".stage"), scene = el.querySelector("[data-scene]"), input = el.querySelector("[data-sign]"), flat = () => { el.classList.add("flat"); el.dataset.step = "0"; };
  let soft = false;
  try { const gl = document.createElement("canvas").getContext("webgl2"), x = gl?.getExtension("WEBGL_debug_renderer_info"), n = x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : ""; soft = !gl || (/swiftshader|llvmpipe|software|basic render/i.test(n) && !location.search.includes("3d")); gl?.getExtension("WEBGL_lose_context")?.loseContext(); } catch { soft = true; }
  if (still || soft || typeof DecompressionStream === "undefined") return flat();

  let town = null, T = 0, visible = true;
  const progress = () => {
    const r = el.getBoundingClientRect(), p = seg(-r.top, 0, r.height - innerHeight);
    T = seg(p, 0.04, 0.3) + seg(p, 0.38, 0.62) + seg(p, 0.74, 0.94);
    el.dataset.step = T < 0.5 ? 0 : T < 0.72 ? "" : T < 1.12 ? 1 : T < 2.3 ? 2 : T < 2.5 ? "" : 3;
    town?.set(T);
  };
  addEventListener("scroll", progress, { passive: true }); addEventListener("resize", progress); progress();
  const day = (_, d) => { const v = d > 0.55; if (v !== el.classList.contains("day")) { el.classList.toggle("day", v); document.dispatchEvent(new Event("story:day")); } };

  try {
    await document.fonts.load('700 40px "Host Grotesk Variable"').catch(() => {});
    const { mount } = await import("./town/engine.js");
    town = await mount(scene, { name: recall().name, onframe: day });
  } catch (e) { console.warn("3D off:", e); return flat(); }
  town.set(T); scene.classList.add("on");
  const run = () => town.run(visible && !document.hidden);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }, { rootMargin: "80px" }).observe(stage);
  document.addEventListener("visibilitychange", run); run();
  input.value = recall().name || "";
  input.addEventListener("input", () => { town.name(input.value); keep({ name: input.value.trim() }); });
  document.addEventListener("name", (e) => { if (document.activeElement !== input) { input.value = e.detail; town.name(e.detail); } });
}

// "See your business on a website": a small mock-up that updates as you type.
import { recall, keep } from "./store.js";
export const LOOKS = ["Bold", "Clean", "Classic"], COLOURS = [["Red", "#d8321f"], ["Blue", "#1c56e0"], ["Yellow", "#ffc31f"], ["Forest", "#14603a"], ["Black", "#17191a"]];
const lum = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16)); return r * 0.299 + g * 0.587 + b * 0.114; };
const fold = (s) => s.toLowerCase().normalize("NFD").replace(/&/g, "and").replace(/[^a-z0-9]/g, "");

export default function builder(box) {
  const $ = (s) => box.querySelector(s), TR = JSON.parse($("[data-trades-json]").textContent), sites = [...box.querySelectorAll("[data-site]")], S = { t: 0, s: 0, c: 0, ...recall().mock }, input = $("[data-name]");
  const group = (sel, key) => { const g = $(sel); [...g.children].forEach((b, i) => b.addEventListener("click", () => { S[key] = i; draw(); })); return g; };
  const groups = [[group("[data-trades]", "t"), "t"], [group("[data-looks]", "s"), "s"], [group("[data-colours]", "c"), "c"]];
  sites.forEach((m) => { m.innerHTML = '<div class="s"><div class="s-nav"><b></b><span>Services</span><span>Reviews</span><span>Contact</span><em>Call us</em></div><div class="s-hero"><img alt=""><div><h4></h4><p></p><span class="s-cta"></span></div></div><div class="s-row"></div></div>'; });
  const draw = () => {
    const n = input.value.trim() || "Your business", tr = TR[S.t], c = COLOURS[S.c][1];
    groups.forEach(([g, k]) => [...g.children].forEach((b, i) => b.setAttribute("aria-pressed", i === S[k])));
    const long = Math.max(...n.split(/\s+/).map((w) => w.length)), all = n.length;
    sites.forEach((m) => {
      const k = m.firstChild, q = (s) => k.querySelector(s), ph = m.hasAttribute("data-phone");
      k.className = `s s${S.s}`; m.style.setProperty("--c", c); m.style.setProperty("--on", lum(c) > 150 ? "#111" : "#fff");
      const wide = [1.08, 1.7, 1.7][S.s], room = ph ? 88 : [88, 42, 84][S.s], lines = ph ? 3 : [2, 3, 1.4][S.s];
      k.style.setProperty("--h", Math.min((room * wide) / Math.max(long, 6), (room * wide * lines * 0.8) / Math.max(all, 6), ph ? 15 : [10.5, 7.4, 7.6][S.s]).toFixed(2) + "cqw");
      q("b").textContent = n; q("h4").textContent = n; q("p").textContent = tr.line; q(".s-cta").textContent = tr.cta;
      q(".s-row").innerHTML = tr.serve.map((x) => `<div>${x}<small>Find out more</small></div>`).join("");
      const i = q("img"), src = ph ? tr.small : tr.big;
      if (i.dataset.s !== src) { i.dataset.s = src; i.style.opacity = 0; const t = new Image(); t.onload = () => { if (i.dataset.s === src) { i.src = src; i.style.opacity = 1; } }; t.src = src; }
    });
    $("[data-host]").textContent = `${fold(n) || "yourbusiness"}.gg`;
  };
  input.value = recall().name || "";
  input.addEventListener("input", () => { keep({ name: input.value.trim() }); draw(); });
  document.addEventListener("name", (e) => { if (document.activeElement !== input) { input.value = e.detail; draw(); } });
  $("[data-use]").addEventListener("click", () => keep({ name: input.value.trim(), mock: { t: S.t, s: S.s, c: S.c }, words: `${TR[S.t].name.toLowerCase()}, ${LOOKS[S.s].toLowerCase()} look, ${COLOURS[S.c][0].toLowerCase()}` }));
  draw();
}

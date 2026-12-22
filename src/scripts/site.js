const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement;
export const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* header: clear over the dark photo, white after it, and out of the way while you read down */
const top = $("[data-top]"), bar = $("[data-bar]"), hero = $("[data-hero]"), story = $("[data-story]"), menu = $("#menu"), burger = $("[data-burger]");
let lastY = scrollY;
const header = () => {
  const y = scrollY, past = hero ? y > hero.offsetHeight - 150 : story ? story.classList.contains("day") || y > story.offsetHeight - innerHeight * 0.4 : true;
  top.classList.toggle("solid", past); top.classList.toggle("dusk", !!story && y > innerHeight * 0.5);
  if (Math.abs(y - lastY) > 8) { top.classList.toggle("away", y > lastY && y > innerHeight * 0.9 && !(story && y < story.offsetHeight - innerHeight)); lastY = y; }
  bar?.classList.toggle("show", hero ? past : story ? y > story.offsetHeight - innerHeight * 0.6 : y > 300);
};
addEventListener("scroll", header, { passive: true }); addEventListener("resize", header); header(); document.addEventListener("story:day", header);
const setMenu = (v) => { root.classList.toggle("menu-open", v); burger.setAttribute("aria-expanded", v); burger.setAttribute("aria-label", v ? "Close menu" : "Menu"); menu.inert = !v; document.body.style.overflow = v ? "hidden" : ""; top.classList.remove("away"); };
burger.addEventListener("click", () => setMenu(!root.classList.contains("menu-open")));
addEventListener("keydown", (e) => { if (e.key === "Escape" && root.classList.contains("menu-open")) { setMenu(false); burger.focus(); } });
addEventListener("pagehide", () => setMenu(false));

/* photos arrive as big blocks and sharpen. Once each. */
if (!still && "IntersectionObserver" in window) {
  const STEPS = [5, 9, 16, 30, 58];
  const show = async (img) => {
    const box = img.parentElement, w = img.clientWidth, h = img.clientHeight; if (!w || !h) return;
    try { await img.decode(); } catch { return; }
    const c = document.createElement("canvas"), x = c.getContext("2d"); c.className = "blocks"; c.setAttribute("aria-hidden", "true");
    const s = Math.max(w / img.naturalWidth, h / img.naturalHeight), sw = w / s, sh = h / s, [px, py] = getComputedStyle(img).objectPosition.split(" ").map((v) => parseFloat(v) / 100), sx = (img.naturalWidth - sw) * px, sy = (img.naturalHeight - sh) * py;
    const draw = (n) => { c.width = n; c.height = Math.max(1, Math.round((n * h) / w)); x.imageSmoothingQuality = "low"; x.drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height); };
    draw(STEPS[0]); box.append(c); let i = 0;
    const t = setInterval(() => { if (++i >= STEPS.length) { clearInterval(t); c.remove(); } else draw(STEPS[i]); }, 95);
  };
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); show(e.target); } }), { threshold: 0.2 });
  $$("img[data-blocks]").forEach((i) => { i.loading = "eager"; io.observe(i); });
}

/* heavier parts load only on the pages that have them */
if (story) import("./story.js").then((m) => m.default(story, still));
const near = (el, fn) => { if (!el) return; const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); fn(); } }, { rootMargin: "900px" }); io.observe(el); };
near($("[data-try]"), () => import("./builder.js").then((m) => m.default($("[data-try]"))));
if ($("[data-domain]")) import("./domain.js").then((m) => m.default($("[data-domain]")));
if ($("[data-form]")) import("./forms.js").then((m) => $$("[data-form]").forEach(m.default));

/* how it works: the picture follows the text */
const walk = $("[data-walk]");
if (walk) { const pics = $$(".walk-pics .pic", walk), io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) pics.forEach((p, i) => p.classList.toggle("now", i === +e.target.dataset.i)); }), { rootMargin: "-50% 0px -50% 0px" }); $$("li", walk).forEach((l) => io.observe(l)); }

/* work page */
$$("[data-dev]").forEach((g) => g.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; $$("button", g).forEach((x) => x.setAttribute("aria-pressed", x === b)); $("[data-stage]", g.closest(".case")).dataset.stage = b.value; }));
if (innerWidth < 700) $$('[data-dev] button[value="p"]').forEach((b) => b.click());
$$("[data-compare]").forEach((c) => { const i = $("input", c), set = () => c.style.setProperty("--p", i.value + "%"); i.addEventListener("input", set); set(); });

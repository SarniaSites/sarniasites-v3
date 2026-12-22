// Both forms email the team through formsubmit.co. To send them somewhere else, change URL.
import { recall, forget } from "./store.js";
import { MAIL, wa } from "../site.config.mjs";
const URL_ = `https://formsubmit.co/ajax/${MAIL}`, NAMES = { name: "Name", business: "Business", contact: "Contact", link: "Page", mockup: "Mock-up", message: "Message" };
export default function form(f) {
  const $ = (s) => f.querySelector(s), kind = f.dataset.form, draft = kind === "Free draft", msg = $("[data-msg]"), send = $("[type=submit]"), label = send.textContent, saved = draft ? recall() : {};
  if (draft) { if (saved.name) f.business.value = saved.name; const l = new URLSearchParams(location.search).get("link"); if (l) f.link.value = l; if (saved.words) { const n = $("[data-from-mock]"); n.hidden = false; n.textContent = `We'll start from the mock-up you made: ${saved.words}.`; } }
  const say = (t, ok) => { msg.textContent = t; msg.classList.toggle("ok", !!ok); };
  const data = () => ({ ...Object.fromEntries([...new FormData(f)].filter(([k, v]) => v && k[0] !== "_")), ...(saved.words ? { mockup: saved.words } : {}) });
  const valid = () => { let bad = null; f.querySelectorAll("[required]").forEach((i) => { const b = !i.value.trim(); i.closest(".f").classList.toggle("bad", b); i.setAttribute("aria-invalid", b); if (b && !bad) bad = i; }); if (bad) { bad.focus(); say("Please fill in the boxes marked in red."); } return !bad; };
  f.addEventListener("input", (e) => { e.target.closest(".f")?.classList.remove("bad"); e.target.removeAttribute("aria-invalid"); });
  $("[data-wa]").addEventListener("click", () => window.open(wa([draft ? "Hi, I'd like a free draft." : "Hi,", ...Object.entries(data()).map(([k, v]) => `${NAMES[k] || k}: ${v}`)].join("\n")), "_blank", "noopener"));
  f.addEventListener("submit", async (e) => {
    e.preventDefault(); if (f._honey.value || !valid()) return; send.disabled = true; send.textContent = "Sending"; say("");
    try {
      const d = data(), r = await fetch(URL_, { method: "POST", headers: { "content-type": "application/json", accept: "application/json" }, body: JSON.stringify({ ...d, _subject: `${kind} from ${d.business || d.name}`, ...(/@/.test(d.contact) ? { _replyto: d.contact } : {}) }), signal: AbortSignal.timeout(15000) }), j = await r.json();
      if (!r.ok || String(j.success) !== "true") throw 0; f.reset(); forget(); say("Thanks, we've got it. We'll reply within a working day.", true);
    } catch { say("That didn't send. Use the WhatsApp button and it'll come straight to us."); }
    send.disabled = false; send.textContent = label;
  });
}

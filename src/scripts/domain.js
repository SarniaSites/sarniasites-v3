// Looks up whether an address is switched on, using Cloudflare's public DNS.
const ENDS = ["gg", "com", "co.uk"];
const clean = (v) => v.toLowerCase().normalize("NFD").replace(/^(https?:\/\/)?(www\.)?/, "").replace(/\.(gg|com|co\.uk|co\.gg|uk|net|org)$/, "").replace(/&/g, "and").replace(/[^a-z0-9-]/g, "").replace(/^-+|-+$/g, "").slice(0, 50);
export default function domain(form) {
  const out = [...document.querySelectorAll("[data-out] li")]; let run = 0;
  const name = (n) => out.forEach((l) => { l.querySelector("span").firstChild.textContent = n; });
  form.q.addEventListener("input", () => { run++; name(clean(form.q.value) || "yourbusiness"); out.forEach((l) => { const e = l.querySelector("em"); e.className = ""; e.textContent = ""; }); });
  form.addEventListener("submit", async (e) => {
    e.preventDefault(); const n = clean(form.q.value); if (!n) return form.q.focus(); const id = ++run; name(n);
    await Promise.all(ENDS.map(async (t, i) => {
      const em = out[i].querySelector("em"); em.className = "no"; em.textContent = "Checking"; let r = null;
      try { const j = await (await fetch(`https://cloudflare-dns.com/dns-query?name=${n}.${t}&type=NS`, { headers: { accept: "application/dns-json" }, signal: AbortSignal.timeout(7000) })).json(); r = j.Status === 3 ? "free" : j.Status === 0 ? "taken" : null; } catch {}
      if (id !== run) return; em.className = r || "no"; em.textContent = r === "free" ? "Looks free" : r === "taken" ? "Taken" : "Couldn't check";
    }));
  });
}

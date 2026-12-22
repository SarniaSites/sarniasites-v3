// The only file to change when this goes on the real domain:
//   origin: "https://sarniasites.com", base: "/", draft: false
export const SITE = {
  origin: "https://sarniasites.github.io",
  base: "/sarniasites-v3",
  draft: true, // adds noindex so Google ignores the preview
  login: "https://sarniasites.com/login",
};
export const TEL = "+447781326938", PHONE = "07781 326938", MAIL = "hello@sarnia.site";
export const wa = (t = "Hi, I'd like a website for my business.") => `https://wa.me/447781326938?text=${encodeURIComponent(t)}`;
export const u = (p = "") => { const b = SITE.base.replace(/\/$/, ""); return p ? `${b}/${p}/` : `${b}/`; };

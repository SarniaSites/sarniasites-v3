# Handoff

This is only the public site. It shares no code with the live site or the dashboard. "Client login" links to sarniasites.com/login.

## The idea
The logo is blocks, so the home page is St Peter Port built out of blocks. It's black, white and grey, and the only green building is the customer's shop. As you scroll, the shop gets built and then opens in the morning. The same model makes the pictures on How it works, Contact, Free draft and the last section of every page, and the white edge under each photo is Town's real skyline from the sea.

## Where things are
| What | File |
|---|---|
| Phone, email, web address, draft on/off | `src/site.config.mjs` |
| Prices, questions, client work, Vicki's review | `src/content.mjs` |
| Page words | `src/pages/*.astro` |
| Colours, type, spacing | `src/styles/site.css` |
| 3D Town | `src/scripts/town/` (camera stops are at the top of `engine.js`) |
| Builder, domain checker, forms | `src/scripts/` |
| Photos (all free Unsplash) | `src/photos/` |

## Design rules
- Black `#0b0d0b`, white, mist `#eef1ed`, one green `#35e06b`. Other colours only come from client sites.
- Green is a fill with black text on it. Never green text on white.
- No gradients, pills, tickers, stat counters, label text above headings, icon cards or fade-ups on every section.
- One font, Host Grotesk. Archivo and Young Serif are only for the mock-ups in the builder.
- Short plain headings. No slogans, no dashes, nothing we can't back up.

## The 3D Town
- `tools/town.py` turns OpenStreetMap building outlines and open terrain heights into `src/data/town.js` (58 KB). 804 of the buildings are real footprints. Streets on the hill that nobody has mapped are filled with plain houses, and most building heights are estimates.
- OpenStreetMap needs a credit. It's in the footer, so keep it.
- It loads after the text, stops when it's off screen, and lowers its own resolution on slow devices.
- With no WebGL, or with "reduce motion" on, people get the same story as pictures.
- To re-render the pictures, see `tools/stills.py`.

## Before it replaces the live site
1. In `src/site.config.mjs` set `origin` to `https://sarniasites.com`, `base` to `/` and `draft` to `false`, then build. That turns off noindex and adds a sitemap.
2. Forms post to formsubmit.co for hello@sarnia.site. Send one test. The first one sends an activation email that someone has to click. If you'd rather use the dashboard, change `URL_` in `src/scripts/forms.js`.
3. The privacy policy is copied from the live site and talks about Google Analytics and a cookie banner. This build has neither, so either add them or cut that section.
4. Put a real photo of Toby and Tom on the About page.
5. Keep /login, /examples and the client preview links working when you switch over. They live in the old project.

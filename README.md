# Sarnia Sites website (v3)

The front end for sarniasites.com. Built with [Astro](https://astro.build) and three.js. Preview: https://sarniasites.github.io/sarniasites-v3/

    npm install
    npm run dev      # work on it at http://localhost:4321/sarniasites-v3/
    npm run build    # writes the finished site into docs/, which GitHub Pages serves

Commit `docs/` as well as your changes. There's no build step on GitHub.

Read `HANDOFF.md` first.

## Home page styles (waiting for a choice)
`/styles/` shows four home page styles. Each is one file in `src/pages/styles/`, with shared styling in `src/styles/looks.css` and shared words in `src/looks.mjs`. Once one is picked it replaces `src/pages/index.astro`, and the others, plus the 3D town, get deleted.
The photos with our clients' sites on the screens are in `src/scenes/`, made by `tools/screens.py` and `tools/hand.py` from Unsplash photos.

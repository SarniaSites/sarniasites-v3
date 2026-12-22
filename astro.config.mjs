import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { SITE } from "./src/site.config.mjs";

export default defineConfig({
  site: SITE.origin,
  base: SITE.base,
  outDir: "./docs",
  trailingSlash: "always",
  integrations: SITE.draft ? [] : [sitemap()],
  build: { assets: "_a", inlineStylesheets: "never" },
  devToolbar: { enabled: false },
  vite: { build: { assetsInlineLimit: 0, chunkSizeWarningLimit: 900 } },
});

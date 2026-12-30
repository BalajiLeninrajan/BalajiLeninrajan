import { defineConfig } from "astro/config";
import shrink from "./build/shrink";

export default defineConfig({
  site: "https://www.balajileninrajan.dev",
  // dist/art/salt.html rather than dist/art/salt/index.html, so the frame's
  // /art/salt loads without a redirect.
  build: { format: "file", inlineStylesheets: "always" },
  integrations: [shrink()],
  // shrink() minifies. Vite's own minifier, Lightning CSS, rejects a
  // ::part:state selector in catppuccin-neu.
  vite: {
    build: {
      cssMinify: false,
      // Scripts go in the page, which saves a request. Everything else keeps
      // Vite's default of inlining files under 4 KB.
      assetsInlineLimit: (file) => (/\.[jt]s$/.test(file) ? true : undefined),
    },
  },
});

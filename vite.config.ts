import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
import { readdirSync, readFileSync } from "node:fs";

// Set by the Pages workflow to "/<repo>/". Locally it's "/".
const base = process.env.GRINDNOW_BASE ?? "/";

/**
 * Production-only Content-Security-Policy: the app may load its own files
 * and nothing else. This is what makes "nothing ever reaches out" enforceable.
 */
const csp = (): Plugin => ({
  name: "grindnow-csp",
  apply: "build",
  transformIndexHtml: (html) =>
    html.replace(
      "<head>",
      `<head>\n    <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'" />`,
    ),
});

/**
 * `virtual:examples-index`: id, title and planId of each built-in example, so
 * the app can list them without bundling every plan into the main chunk.
 */
const examplesIndex = (): Plugin => {
  const ID = "virtual:examples-index";
  return {
    name: "grindnow-examples-index",
    resolveId: (id) => (id === ID ? `\0${ID}` : undefined),
    load(id) {
      if (id !== `\0${ID}`) return;
      const dir = new URL("./examples/", import.meta.url);
      const list = readdirSync(dir)
        .filter((f) => f.endsWith(".plan.json"))
        .map((f) => {
          this.addWatchFile(new URL(f, dir).pathname);
          const plan = JSON.parse(readFileSync(new URL(f, dir), "utf8"));
          return { id: f.replace(/\.plan\.json$/, ""), title: plan.title, planId: plan.planId };
        });
      return `export default ${JSON.stringify(list)};`;
    },
  };
};

export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    csp(),
    examplesIndex(),
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: "script-defer",
      pwaAssets: { image: "public/logo.svg", preset: "minimal-2023", overrideManifestIcons: true },
      manifest: {
        name: "GrindNow",
        short_name: "GrindNow",
        description: "Your workout and nutrition plan, offline on your phone.",
        theme_color: "#141C2B",
        background_color: "#F2F4F1",
        display: "standalone",
        orientation: "portrait",
        start_url: base,
        scope: base,
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,jpg,ico,woff2,webmanifest}"],
        globIgnores: ["exercises/**"],
        navigateFallback: `${base}index.html`,
        runtimeCaching: [
          {
            // Exercise photos: cached the first time a plan uses them.
            urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.includes("/exercises/"),
            handler: "CacheFirst",
            options: { cacheName: "exercise-library", expiration: { maxEntries: 600 } },
          },
        ],
      },
    }),
  ],
});

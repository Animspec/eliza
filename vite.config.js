import { defineConfig } from "vite";
import { resolve } from "node:path";
// Use the installed AnimSpec interpreter and registry unchanged. Only the
// browser Canvas and font bindings differ. No filesystem or Node CLI imports.
export default defineConfig({
  base: "./",
  build: { outDir: "docs", assetsInlineLimit: 400000, modulePreload: false },
  optimizeDeps: { exclude: ["animspec"] },
  plugins: [
    {
      name: "animspec-web-host",
      enforce: "pre",
      resolveId(id, importer) {
        if (id === "animspec") return resolve("src/browser.ts");
        if (importer?.replaceAll("\\", "/").includes("/animspec/dist/")) {
          if (id === "@napi-rs/canvas" || id.endsWith("/fonts/index.js"))
            return resolve("src/platform.ts");
        }
      },
    },
  ],
});

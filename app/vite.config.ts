import { cpSync, mkdirSync } from "node:fs";
import path from "node:path";
import { defineConfig } from "vite";

export default defineConfig({
  root: path.resolve(__dirname),
  base: "./",
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      "/api": { target: "http://127.0.0.1:8787", changeOrigin: true },
    },
  },
  build: {
    outDir: path.resolve(__dirname, "../public"),
    emptyOutDir: true,
    rollupOptions: {
      input: path.resolve(__dirname, "index.html"),
    },
  },
  plugins: [
    {
      name: "copy-locales",
      closeBundle() {
        const dest = path.resolve(__dirname, "../public/locales");
        mkdirSync(dest, { recursive: true });
        cpSync(path.resolve(__dirname, "../locales"), dest, { recursive: true });
      },
    },
  ],
});
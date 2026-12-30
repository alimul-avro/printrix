import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

const rootDir = path.resolve(import.meta.dirname);
const projectRoot = path.resolve(rootDir, "..");

// `--mode static` builds the public website: no server, served from a sub-folder on GitHub Pages.
export default defineConfig(({ mode }) => ({
  root: rootDir,
  base: mode === "static" ? process.env.SITE_BASE ?? "/printrix/" : "/",
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@shared": path.resolve(projectRoot, "shared"),
      "@": path.resolve(rootDir, "src"),
    },
  },
  server: {
    port: 5173,
    proxy: {
      "/api": "http://127.0.0.1:4000",
      "/assets": "http://127.0.0.1:4000",
    },
  },
  build: {
    outDir: mode === "static" ? path.resolve(projectRoot, "site-dist") : path.resolve(rootDir, "dist"),
    emptyOutDir: true,
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ["react", "react-dom"],
          icons: ["lucide-react"],
        },
      },
    },
  },
}));

import { defineConfig } from "vite";

// Output build diarahkan ke "www" agar siap dikemas oleh Nitron
// (nitron.config.json -> entry: "www/index.html").
export default defineConfig({
  build: {
    outDir: "www",
    emptyOutDir: true,
  },
});

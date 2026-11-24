import { fileURLToPath, URL } from "node:url"
import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Relative output URLs work at / and /any-github-repository/.
  base: "./",
  build: {
    rolldownOptions: {
      output: { codeSplitting: { groups: [
        {name:"three",test:/[\\/]node_modules[\\/]three[\\/]/},
        {name:"gsap",test:/[\\/]node_modules[\\/]gsap[\\/]/},
        {name:"lenis",test:/[\\/]node_modules[\\/]lenis[\\/]/},
      ] } },
      input: {
        main: fileURLToPath(new URL("./index.html", import.meta.url)),
        catalogo: fileURLToPath(new URL("./catalogo.html", import.meta.url)),
      },
    },
  },
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  server: { host: "127.0.0.1", port: 5173 },
  preview: { host: "127.0.0.1", port: 4173 },
})

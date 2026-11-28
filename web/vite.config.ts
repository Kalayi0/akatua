import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Served from https://kalayi0.github.io/akatua/, so assets live under /akatua/.
export default defineConfig({
  base: "/akatua/",
  plugins: [react(), tailwindcss()],
});

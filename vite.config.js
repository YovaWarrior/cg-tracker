import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base: nombre del repo, necesario para que los assets resuelvan en GitHub Pages
export default defineConfig({
  plugins: [react()],
  base: "/cg-tracker/",
  test: {
    environment: "node",
    include: ["src/**/*.test.{js,jsx}"],
  },
});

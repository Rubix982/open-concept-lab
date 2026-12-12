import { readFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { Compiler } from "inkjs/full";

/** Compiles .ink files at build time, so the page ships the ink runtime without its compiler. */
function ink(): Plugin {
  return {
    name: "ink",
    load(id) {
      if (!id.endsWith(".ink")) return null;
      const compiler = new Compiler(readFileSync(id, "utf8"));
      const story = compiler.Compile();
      if (compiler.errors.length) this.error(`${id}\n${compiler.errors.join("\n")}`);
      return { code: `export default ${JSON.stringify(story.ToJson())};`, moduleType: "js" };
    },
  };
}

export default defineConfig({
  plugins: [ink(), react()],
  base: "./",
});

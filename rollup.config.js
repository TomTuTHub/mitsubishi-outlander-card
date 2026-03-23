import resolve from "@rollup/plugin-node-resolve";
import typescript from "@rollup/plugin-typescript";
import image from "@rollup/plugin-image";

export default {
  input: "src/mitsubishi-outlander-card.ts",
  output: {
    file: "dist/mitsubishi-outlander-card.js",
    format: "es",
  },
  plugins: [
    resolve(),
    typescript(),
    image(),
  ],
};

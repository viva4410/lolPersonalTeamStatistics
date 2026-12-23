import { build } from "esbuild";
await build({
  entryPoints: ["./src/main.tsx"],
  external: ["/img/*"],
  bundle: true,
  outfile: "public/app.js",
  minify: true,
  jsx: "automatic",
  target: "es2022",
  legalComments: "inline",
});

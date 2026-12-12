import { registerHooks } from "node:module";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { resolve } from "node:path";
import swc from "next/dist/build/swc/index.js";
await swc.loadBindings();

// Render real source hooks/components in the in-memory runtime tests. Styles
// are irrelevant here; browser layout continues to be checked in the browser.
const sourceRoot = new URL("../../src/", import.meta.url);
registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "next/cache") return next("next/cache.js", context);
    let url;
    if (specifier.startsWith("@/"))
      url = new URL(specifier.slice(2), sourceRoot);
    else if (
      specifier.startsWith(".") &&
      context.parentURL?.startsWith(sourceRoot.href)
    )
      url = new URL(specifier, context.parentURL);
    if (url) {
      for (const extension of ["", ".ts", ".tsx"]) {
        const filename = fileURLToPath(url) + extension;
        if (existsSync(filename))
          return next(pathToFileURL(resolve(filename)).href, context);
      }
    }
    return next(specifier, context);
  },
  load(url, context, next) {
    if (url.startsWith(sourceRoot.href)) {
      if (url.endsWith(".css"))
        return {
          format: "module",
          source: "export default {};",
          shortCircuit: true,
        };
      if (/\.tsx?$/.test(url))
        return {
          format: "module",
          shortCircuit: true,
          source: swc.transformSync(readFileSync(new URL(url), "utf8"), {
            filename: fileURLToPath(url),
            jsc: {
              parser: { syntax: "typescript", tsx: url.endsWith(".tsx") },
              target: "es2022",
              transform: { react: { runtime: "automatic" } },
            },
            module: { type: "es6" },
          }).code,
        };
    }
    return next(url, context);
  },
});

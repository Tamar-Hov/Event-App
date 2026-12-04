import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const projectRoot = fileURLToPath(new URL("../../", import.meta.url));
const stubDir = fileURLToPath(new URL("./stubs/", import.meta.url));

const STUBS = {
  "next/cache": path.join(stubDir, "next-cache.mjs"),
  "next/navigation": path.join(stubDir, "next-navigation.mjs"),
};

function candidates(base) {
  return [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    `${base}.mjs`,
    `${base}.js`,
    path.join(base, "index.ts"),
    path.join(base, "index.tsx"),
  ];
}

function firstExisting(base) {
  for (const candidate of candidates(base)) {
    if (existsSync(candidate)) return candidate;
  }
  return null;
}

export function resolve(specifier, context, nextResolve) {
  const parentIsDependency =
    typeof context.parentURL === "string" && context.parentURL.includes("/node_modules/");
  if (parentIsDependency) {
    return nextResolve(specifier, context);
  }

  if (STUBS[specifier]) {
    return nextResolve(pathToFileURL(STUBS[specifier]).href, context);
  }

  if (specifier.startsWith("@/")) {
    const target = firstExisting(path.join(projectRoot, specifier.slice(2)));
    if (target) return nextResolve(pathToFileURL(target).href, context);
  }

  if (
    (specifier.startsWith("./") || specifier.startsWith("../")) &&
    path.extname(specifier) === ""
  ) {
    const parent = context.parentURL
      ? path.dirname(fileURLToPath(context.parentURL))
      : projectRoot;
    const target = firstExisting(path.resolve(parent, specifier));
    if (target) return nextResolve(pathToFileURL(target).href, context);
  }

  return nextResolve(specifier, context);
}

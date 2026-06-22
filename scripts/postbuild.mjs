// Cross-platform replacement for the POSIX `cp -r` steps in the build script.
// Copies the static assets and public/ folder into the Next standalone output
// so the standalone server can serve them. Works on Windows, macOS and Linux.
import { cpSync, existsSync } from "node:fs";

function copy(src, dest) {
  if (!existsSync(src)) {
    console.warn(`[postbuild] skip: ${src} does not exist`);
    return;
  }
  cpSync(src, dest, { recursive: true });
  console.log(`[postbuild] copied ${src} -> ${dest}`);
}

copy(".next/static", ".next/standalone/.next/static");
copy("public", ".next/standalone/public");

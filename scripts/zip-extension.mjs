// @ts-check
/** Zip extension/ into public/downloads/notes-newtab-extension.zip (skips dotfiles). */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { createZip } from "./zip.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const source = join(root, "extension");
const target = join(root, "public", "downloads", "notes-newtab-extension.zip");

/** @param {string} dir @returns {string[]} */
function files(dir) {
  return readdirSync(dir, { withFileTypes: true })
    .filter((d) => !d.name.startsWith("."))
    .sort((a, b) => a.name.localeCompare(b.name))
    .flatMap((d) => (d.isDirectory() ? files(join(dir, d.name)) : [join(dir, d.name)]));
}

const entries = files(source).map((path) => ({ name: relative(source, path).split(sep).join("/"), data: readFileSync(path) }));
mkdirSync(join(root, "public", "downloads"), { recursive: true });
writeFileSync(target, createZip(entries));
console.log(`Zipped ${entries.length} files into ${relative(root, target)}`);

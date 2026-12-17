import { readFileSync, writeFileSync } from "node:fs";

/** Body for a GitHub release: the CHANGELOG section whose heading is `## [tag]`. */
export function changelogSection(markdown, tag) {
  const lines = markdown.split(/\r?\n/);
  const heading = `## [${tag}]`;
  const start = lines.findIndex((line) => line.startsWith(heading));
  if (start === -1) {
    throw new Error(`CHANGELOG.md has no section ${heading}`);
  }
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    if (lines[i].startsWith("## ")) {
      end = i;
      break;
    }
  }
  return `${lines.slice(start, end).join("\n").trim()}\n`;
}

const invokedDirectly = process.argv[1]?.endsWith("release-notes.mjs");
if (invokedDirectly) {
  const tag = process.argv[2];
  const outPath = process.argv[3];
  if (!tag || !outPath) {
    console.error("usage: node scripts/release-notes.mjs <tag> <out-file>");
    process.exit(1);
  }
  const markdown = readFileSync(new URL("../CHANGELOG.md", import.meta.url), "utf8");
  writeFileSync(outPath, changelogSection(markdown, tag));
}

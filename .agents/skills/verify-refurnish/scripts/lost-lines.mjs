#!/usr/bin/env node
import * as NodeFS from "node:fs";
import { customisedFiles, git, readSync, webSource } from "./sync.mjs";

const refs = readSync(process.argv[2]);
const normalise = (line) => line.trim().replace(/\s+/g, " ");
const isNoise = (line) => line.length <= 8 || /^import |^\/\/|^\/?\*|^\} from/.test(line);

const files = customisedFiles(refs, "AM");
const diffs = new Map(
  git("diff", "-U0", "-w", "--no-renames", refs.base, refs.ours, "--", webSource)
    .split(/^diff --git /m)
    .map((diff) => [diff.match(/^\+\+\+ b\/(.+?)\t?$/m)?.[1], diff]),
);
const rows = files.flatMap((file) => {
  const added = (diffs.get(file) ?? "")
    .split("\n")
    .filter((line) => line.startsWith("+") && !line.startsWith("+++"))
    .map((line) => normalise(line.slice(1)))
    .filter((line) => !isNoise(line));
  const deleted = !NodeFS.existsSync(file);
  const present = new Set(
    deleted ? [] : NodeFS.readFileSync(file, "utf8").split("\n").map(normalise),
  );
  const lost = added.filter((line) => !present.has(line)).length;
  return lost ? [{ file: file.replace(webSource, ""), added: added.length, lost, deleted }] : [];
});
rows.sort((a, b) => b.lost - a.lost);

console.log(`sync ${refs.sync.slice(0, 10)}, before it ${refs.ours.slice(0, 10)}`);
console.log(`${files.length} customised files, ${rows.length} with lost lines`);
for (const { file, added, lost, deleted } of rows) {
  console.log(`${lost}/${added}\t${deleted ? "DELETED " : ""}${file}`);
}

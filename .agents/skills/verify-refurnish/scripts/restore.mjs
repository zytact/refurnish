#!/usr/bin/env node
import * as NodeFS from "node:fs";
import * as NodePath from "node:path";
import * as NodeURL from "node:url";
import { customisedFiles, gitAsync, readSync, webSource } from "./sync.mjs";

const out = ".t3/verify-restore";
const mergedPath = (name) =>
  NodePath.join(out, `${`${webSource}${name}`.replaceAll("/", "__")}.merged`);

const splitConflicts = (text) => {
  const parts = [];
  let part = { kind: "text", lines: [] };
  let side = "text";
  for (const line of text.split("\n")) {
    if (side === "text" && line.startsWith("<<<<<<< ")) {
      parts.push(part);
      part = { kind: "conflict", now: [], base: [], before: [] };
      side = "now";
    } else if (side === "now" && line.startsWith("||||||| ")) {
      side = "base";
    } else if (side === "base" && line === "=======") {
      side = "before";
    } else if (side === "before" && line.startsWith(">>>>>>> ")) {
      parts.push(part);
      part = { kind: "text", lines: [] };
      side = "text";
    } else {
      (side === "text" ? part.lines : part[side]).push(line);
    }
  }
  return [...parts, part];
};

const mergeFile = (...paths) =>
  gitAsync("merge-file", "-p", "--diff3", ...paths).then(
    (stdout) => ({ stdout, conflicts: 0 }),
    (error) => {
      if (!(error.code > 0 && error.code < 128)) throw error;
      return { stdout: error.stdout, conflicts: error.code };
    },
  );

const merge = async (commit) => {
  const refs = readSync(commit);
  NodeFS.mkdirSync(out, { recursive: true });
  const clean = [];
  const conflicted = [];
  const queue = customisedFiles(refs, "M").filter((path) => NodeFS.existsSync(path));
  const mergeOne = async (file) => {
    const name = file.replace(webSource, "");
    const target = mergedPath(name);
    const [basePath, beforePath] = ["base", "before"].map((side) =>
      target.replace(/merged$/, side),
    );
    const [baseText, beforeText] = await Promise.all(
      [refs.base, refs.ours].map((ref) => gitAsync("show", `${ref}:${file}`)),
    );
    NodeFS.writeFileSync(basePath, baseText);
    NodeFS.writeFileSync(beforePath, beforeText);
    const { stdout, conflicts } = await mergeFile(file, basePath, beforePath);
    if (stdout === NodeFS.readFileSync(file, "utf8")) return;
    NodeFS.writeFileSync(target, stdout);
    if (conflicts === 0) clean.push(name);
    else conflicted.push({ name, conflicts });
  };
  const worker = async () => {
    for (let file = queue.shift(); file; file = queue.shift()) await mergeOne(file);
  };
  await Promise.all(Array.from({ length: 8 }, worker));
  clean.sort();
  conflicted.sort((a, b) => b.conflicts - a.conflicts);
  console.log(`${clean.length} merge cleanly`);
  for (const name of clean) console.log(`  ${name}`);
  console.log(`${conflicted.length} need decisions`);
  for (const { name, conflicts } of conflicted) console.log(`  ${conflicts}\t${name}`);
};

const show = (names) => {
  for (const name of names) {
    console.log(`\n######## ${name}`);
    splitConflicts(NodeFS.readFileSync(mergedPath(name), "utf8"))
      .filter((part) => part.kind === "conflict")
      .forEach(({ now, base, before }, index) => {
        console.log(`--- #${index + 1}\n[NOW]\n${now.join("\n")}`);
        console.log(`[BASE] ${base.length} lines\n[BEFORE SYNC]\n${before.join("\n")}`);
      });
  }
};

const choose = (pick, { now, before }) => {
  if (pick === "now") return now;
  if (pick === "before") return before;
  if (pick === "both") return [...now, ...before];
  if (typeof pick?.text === "string") return pick.text.split("\n");
  throw new Error(`Unknown decision ${JSON.stringify(pick)}`);
};

const apply = async (decisionsPath) => {
  const { default: decisions } = await import(
    NodeURL.pathToFileURL(NodePath.resolve(decisionsPath)).href
  );
  for (const [name, picks] of Object.entries(decisions)) {
    const parts = splitConflicts(NodeFS.readFileSync(mergedPath(name), "utf8"));
    const conflicts = parts.filter((part) => part.kind === "conflict").length;
    if (picks.length !== conflicts) {
      throw new Error(`${name}: ${picks.length} decisions for ${conflicts} conflicts`);
    }
    const remaining = [...picks];
    const lines = parts.flatMap((part) =>
      part.kind === "text" ? part.lines : choose(remaining.shift(), part),
    );
    NodeFS.writeFileSync(`${webSource}${name}`, lines.join("\n"));
    console.log(`wrote ${name}`);
  }
};

const [command, ...args] = process.argv.slice(2);
if (command === "merge") await merge(args[0]);
else if (command === "show" && args.length > 0) show(args);
else if (command === "apply" && args.length === 1) await apply(args[0]);
else {
  console.error("restore.mjs merge [sync-commit] | show <file...> | apply <decisions.mjs>");
  process.exitCode = 1;
}

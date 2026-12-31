#!/usr/bin/env node
import * as NodeChildProcess from "node:child_process";
import * as NodeFS from "node:fs";
import * as NodePath from "node:path";

const [source, name, start = "0", end] = process.argv.slice(2);
if (!source || !name) {
  console.error("keep.mjs <capture.png|capture.mp4> <name> [start-seconds] [end-seconds]");
  process.exit(1);
}
const input = NodePath.resolve(source);
await import("./sync.mjs");

const evidence = NodePath.resolve(".t3/verify-evidence");
NodeFS.mkdirSync(evidence, { recursive: true });

const encode = (output) => {
  const range = ["-ss", start, ...(end ? ["-to", end] : [])];
  const filter = "scale=trunc(iw/2)*2:trunc(ih/2)*2:out_range=tv,format=yuv420p";
  const encoders = [
    ["-c:v", "h264_nvenc", "-cq", "28"],
    ["-c:v", "libx264", "-preset", "fast", "-crf", "24"],
  ];
  const encoded = encoders.some((encoder) => {
    const video = ["-vf", filter, "-color_range", "tv", ...encoder, "-an"];
    const args = ["-v", "error", "-y", ...range, "-i", input, ...video];
    return (
      NodeChildProcess.spawnSync("ffmpeg", [...args, "-movflags", "+faststart", output]).status ===
      0
    );
  });
  if (!encoded) throw new Error("ffmpeg could not encode the clip. Is ffmpeg installed?");
};

const isImage = NodePath.extname(input) === ".png";
const output = NodePath.join(evidence, `${name}${isImage ? ".png" : ".mp4"}`);
if (isImage) NodeFS.copyFileSync(input, output);
else encode(output);

const megabytes = NodeFS.statSync(output).size / 1e6;
console.log(`${output} ${megabytes.toFixed(1)} MB`);
if (megabytes > 10) throw new Error("Over GitHub's 10 MB limit. Pass a shorter start and end.");

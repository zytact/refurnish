#!/usr/bin/env node
import * as NodeChildProcess from "node:child_process";
import * as NodeFS from "node:fs";
import * as NodePath from "node:path";
import { git } from "./sync.mjs";

const home = ".t3/verify";
const project = NodePath.join(home, "sample-project");
const evidence = ".t3/verify-evidence";
const settingsPath = NodePath.join(home, "userdata", "settings.json");
const runtimePath = NodePath.join(home, "userdata", "server-runtime.json");
const paidProviders = ["codex", "claudeAgent"];

const readJson = (path) => JSON.parse(NodeFS.readFileSync(path, "utf8"));

const isRunning = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code === "EPERM";
  }
};

const readServer = () => {
  if (!NodeFS.existsSync(runtimePath)) return undefined;
  const runtime = readJson(runtimePath);
  return isRunning(runtime.pid) ? runtime : undefined;
};

const prepare = () => {
  if (NodeFS.existsSync(home)) throw new Error(`${home} already exists. Run doctor, then clean.`);
  NodeFS.mkdirSync(NodePath.join(home, "userdata"), { recursive: true });
  NodeFS.mkdirSync(evidence, { recursive: true });
  const providerInstances = Object.fromEntries(
    paidProviders.map((driver) => [driver, { driver, enabled: false }]),
  );
  NodeFS.writeFileSync(settingsPath, JSON.stringify({ telemetryTier: "off", providerInstances }));
  NodeFS.mkdirSync(project);
  NodeFS.writeFileSync(NodePath.join(project, "README.md"), "# Sample project\n");
  const inProject = (...args) => NodeChildProcess.execFileSync("git", ["-C", project, ...args]);
  inProject("init", "-q", "-b", "main");
  inProject("add", ".");
  const identity = ["-c", "user.name=Sample", "-c", "user.email=sample@example.com"];
  inProject(...identity, "-c", "commit.gpgsign=false", "commit", "-q", "-m", "init");
  console.log(`home ${home}\nproject ${project}\nevidence ${evidence}`);
};

const doctor = async () => {
  const server = readServer();
  const settings = NodeFS.existsSync(settingsPath) ? readJson(settingsPath) : undefined;
  const remotes = git("remote").split("\n");
  const responds = server
    ? await fetch(`http://127.0.0.1:${server.port}/`).then(
        () => true,
        () => false,
      )
    : false;
  const checks = {
    "upstream remote exists": remotes.includes("upstream"),
    "sandbox exists": settings !== undefined,
    "paid providers are off": paidProviders.every(
      (id) => settings?.providerInstances?.[id]?.enabled === false,
    ),
    "Replay provider is ready": settings?.providerInstances?.devReplay !== undefined,
    "server is running": server !== undefined,
    "server responds": responds,
  };
  console.log(
    `branch ${git("branch", "--show-current").trim()} ${git("rev-parse", "--short", "HEAD").trim()}`,
  );
  if (server) console.log(`server pid ${server.pid} port ${server.port}`);
  for (const [name, passed] of Object.entries(checks)) {
    console.log(`${passed ? "ok  " : "FAIL"} ${name}`);
  }
  if (Object.values(checks).includes(false)) process.exitCode = 1;
};

const clean = () => {
  const server = readServer();
  if (server) throw new Error(`Stop the dev server first (pid ${server.pid}).`);
  NodeFS.rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
  console.log(`removed ${home}, kept ${evidence}`);
};

const commands = { prepare, doctor, clean };
const command = commands[process.argv[2]];
if (command) await command();
else {
  console.error("sandbox.mjs prepare | doctor | clean");
  process.exitCode = 1;
}

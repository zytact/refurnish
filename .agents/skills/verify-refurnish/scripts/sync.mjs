import * as NodeChildProcess from "node:child_process";
import * as NodeUtil from "node:util";

const options = { encoding: "utf8", maxBuffer: 1 << 28 };
const execFileAsync = NodeUtil.promisify(NodeChildProcess.execFile);
export const git = (...args) => NodeChildProcess.execFileSync("git", args, options);
export const gitAsync = async (...args) => (await execFileAsync("git", args, options)).stdout;

process.chdir(git("rev-parse", "--show-toplevel").trim());

export const webSource = "apps/web/src/";

const isAncestor = (commit, ref) => {
  try {
    git("merge-base", "--is-ancestor", commit, ref);
    return true;
  } catch {
    return false;
  }
};

const findLatestSync = () => {
  const merges = git("log", "--first-parent", "--merges", "--format=%H %P", "HEAD")
    .trim()
    .split("\n")
    .map((line) => line.split(" "));
  const sync = merges.find(([, , theirs]) => theirs && isAncestor(theirs, "upstream/main"));
  if (!sync) throw new Error("No upstream sync merge found. Fetch upstream or pass the commit.");
  return sync[0];
};

export const readSync = (commit = findLatestSync()) => {
  const sync = git("rev-parse", commit).trim();
  const ours = git("rev-parse", `${sync}^1`).trim();
  const upstream = git("rev-parse", `${sync}^2`).trim();
  const base = git("merge-base", ours, upstream).trim();
  return { sync, ours, upstream, base };
};

export const customisedFiles = ({ base, ours }, filter) =>
  git("diff", "--name-only", "--no-renames", `--diff-filter=${filter}`, base, ours, "--", webSource)
    .split("\n")
    .filter((file) => file && !/\.test\.|translations\/|classicIcons/.test(file));

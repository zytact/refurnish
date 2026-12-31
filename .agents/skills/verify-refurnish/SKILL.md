---
name: verify-refurnish
description: Verify that Refurnish's web interface still looks and works right in this T3 Code fork. Use after every upstream sync, when an upstream merge may have dropped Refurnish's design, or to prove a change to the composer, activity pill, thread menus or settings in the real app.
---

# Verify Refurnish

Refurnish is T3 Code with its own web interface. An upstream sync can drop that interface without a
conflict or a failing test. Compare the code first, then use the app.

Run everything from the repo root. This skill covers the web app, which desktop also shows. It does
not cover Electron's own windows, `apps/mobile` or `apps/mobile-nitro`.

## Remotes

A clone only has `origin`. Syncing and comparing need `upstream`:

```sh
git remote add upstream https://github.com/pingdotgg/t3code.git
git fetch upstream main
```

The design's original source is optional:

```sh
git remote add refurnish https://github.com/maria-rcks/refurnish.git
```

With `upstream` present, `gh` can pick the wrong repo. Pass `-R zytact/refurnish` every time.

## After a sync, compare the code

```sh
node .agents/skills/verify-refurnish/scripts/lost-lines.mjs
```

It finds the latest upstream merge and lists each file whose Refurnish lines are gone. Pass a commit
to check another merge. A listed file is a lead, not a bug, because some lines were replaced on
purpose. Look first at `DELETED` files and files that lost most of their lines.

To restore files, keep Refurnish's look and upstream's newer behavior:

```sh
node .agents/skills/verify-refurnish/scripts/restore.mjs merge
node .agents/skills/verify-refurnish/scripts/restore.mjs show components/ChatView.tsx
node .agents/skills/verify-refurnish/scripts/restore.mjs apply .t3/verify-restore/decisions.mjs
```

`merge` only writes to `.t3/verify-restore/`. `show` prints conflicts and `apply` overwrites source
files. Commit first. A decisions file has one entry per conflict, in order, and an empty list takes a
clean merge:

```js
export default {
  "components/ChatView.tsx": ["now", "before", "both", { text: "const merged = true;" }],
  "components/CommandBlock.tsx": [],
};
```

Import icons from `lucide-react`, never `~/classicIcons`. The build swaps in Refurnish's icons.

## Launch

```sh
node .agents/skills/verify-refurnish/scripts/sandbox.mjs prepare
vp run dev --home-dir .t3/verify
```

Keep the second command in a terminal session you can stop. It is ready when it prints `pairingUrl:`,
usually within 30 seconds. Then add the sample project:

```sh
node apps/server/src/bin.ts project add .t3/verify/sample-project --base-dir .t3/verify
```

`prepare` turns Codex and Claude off, so a new thread can only use the free `Replay (dev)` provider.
Don't turn them on. Never use `~/.t3/userdata`, which is the user's live app.

## Doctor

```sh
node .agents/skills/verify-refurnish/scripts/sandbox.mjs doctor
```

It changes nothing. Every line must say `ok` before you drive the app. Run it again when anything
looks wrong.

## Drive

Use T3's `preview_*` tools. The [test-t3-app](../test-t3-app/SKILL.md) skill covers recovery.

1. `preview_open` with `open=false`, `reuseExistingTab=false` and `profileId="incognito"`. Pass the
   returned `tabId` to every later call.
2. `preview_resize` to 1440x900.
3. `preview_navigate` to the `pairingUrl`. It works once. For another, run
   `node apps/server/src/bin.ts pair --base-dir .t3/verify`.
4. `preview_wait_for` the selector `[data-testid="composer-editor"]`.

Follow the [feature map](features/README.md). Use exact accessible names. A loose match on "Open" can
hit `Open in VS Code` and launch an editor on the user's screen.

`preview_evaluate` stops after 15 seconds, so use `preview_wait_for` for longer waits. Snapshots are
large. Read small facts with `preview_evaluate`.

## Evidence

Record flows with `preview_recording_start` and `preview_recording_stop`. Save still states with
`preview_snapshot` and `save=true`. Copy what you need before cleanup:

```sh
node .agents/skills/verify-refurnish/scripts/keep.mjs <returned-path> pill-approval 5 25
```

It writes to `.t3/verify-evidence/`, turns videos into H.264 `yuv420p` and rejects files over 10 MB.
The two numbers are optional start and end seconds. Videos need `ffmpeg`.

Look at each capture. The repo is public, so never post one that shows the user's real threads.
Never commit captures.

## Cleanup

1. Close your tab with `t3_preview_close`.
2. Stop the dev server through the terminal session that started it.
3. Remove the sandbox:

```sh
node .agents/skills/verify-refurnish/scripts/sandbox.mjs clean
```

`clean` refuses while the server runs and prints its PID. Stop only that PID, never by name.
Evidence stays in `.t3/verify-evidence/`.

## Machines

Proven on Windows 11 with PowerShell and Git Bash.

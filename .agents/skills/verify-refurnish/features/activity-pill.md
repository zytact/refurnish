# Activity pill

A small pill above the composer that shows what the agent is doing and what it needs from the user.

## Sub-features

- "Working" with a timer during a turn.
- Approvals, with `Decline`, `Approve` and `More approval options`.
- "Running a command" with a terminal icon when a command outlives its turn.
- Questions, voice input, usage limits and notices.

## How to get to it (user POV)

- Send a message and look above the composer.
- Under `Supervised` permissions, wait for an approval and click the pill to open it.

## Driving it with preview tools

1. Click `role=button[name="Permissions: Full access"]`, then `role=menuitemradio[name=/^Supervised/]`.
2. Type into `[data-testid="composer-editor"]` and press Enter.
3. Wait for the text `File change approval`. The sidebar thread moves under "Needs you".
4. Click `[data-activity="summary"]`, then `role=button[name="Approve"]`.
5. Wait for the text `Worked for`.

Proof: the pill shows the file path and both buttons, the turn continues after `Approve`, and
`[data-activity="anchor"]` has no text once the turn ends.

## Gotchas

- The approval starts folded. `Approve` isn't in the page until you click the pill.
- Replay only pretends to edit files, so `git status` in the sample project stays clean.
- Replay can't trigger questions, usage limits or a leftover command. Tests cover the leftover command
  in `apps/web/src/components/ChatView.browser.test.tsx`.
- "Working" on an idle thread is a bug, even if a background command is still running.

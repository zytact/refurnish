# Threads

The conversation, the details card beside it, and the menus that act on a thread.

## Sub-features

- A finished turn folds its steps under "Worked for" and leaves the answer visible.
- One details card holds the machine, checkout, branch, changes, actions and context.
- The header menu and sidebar menu have an icon on every item.

## How to get to it (user POV)

- Finish a turn, then click "Worked for".
- Look at the card on the right, or click `Toggle thread details panel`.
- Click the thread title in the header.
- Right-click the thread in the sidebar.

## Driving it with preview tools

Finish the turn in [activity-pill.md](activity-pill.md) first.

1. Click the button that starts with `Worked for`. `aria-expanded` becomes `true` and the steps show.
2. Count `role=region[name="Thread details"]`.
3. Click `role=button[name="Thread actions for <title>"]`, read `[role="menuitem"]`, press Escape.
4. Right-click `[data-sidebar-row]:has-text("<title>")` and read the items again.

Proof: there is one details card. Every menu item contains an `svg`, and each menu has exactly one
`New thread on main`.

## Gotchas

- Folds close again after a reload.
- The section headings in the sidebar are also `[data-sidebar-row]`, so match the thread's title.
- `Settle`, `Archive` and `Delete…` act on the thread. Leave them until your other checks are done.

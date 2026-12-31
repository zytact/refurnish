# Settings

Full-page settings with one narrow column. Providers open as their own step instead of expanding in
place.

## Sub-features

- The provider list has a row for each provider and an `Add provider` row.
- A provider's page has its own URL, and Escape returns to the list.
- Voice has a "Show words while dictating" switch.

## How to get to it (user POV)

- Click the gear at the bottom of the sidebar, then pick a page.
- Open `/settings/providers` or `/settings/voice` directly.

## Driving it with preview tools

1. Click `role=button[name="Settings"]` and go to Providers. Repeat by opening `/settings/providers`.
2. Click `role=button[name=/^Open Codex/]` and wait for `[data-provider-detail]`.
3. Press Escape.
4. Open `/settings/voice` and look for "Show words while dictating".

Proof: the provider step's URL is `/settings/providers?instanceId=codex`. After Escape the URL is
`/settings/providers`, `[data-provider-detail]` is gone and `Open Codex`, `Open Claude`,
`Open Replay (dev)` and `Add provider` are listed.

## Gotchas

- `[data-settings-pane]` fills the space beside the sidebar. Judge the narrow column from a screenshot.
- Codex and Claude show as off because the sandbox disables them. Leave them off.
- Dictation needs a downloaded speech model, so check the switch only.

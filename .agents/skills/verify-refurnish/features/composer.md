# Composer

The message box. Its menus, attachments and quotes all belong to one card.

## Sub-features

- The `/` and `@` menu opens as part of the card, not as a separate popup.
- Attachments sit in a row under the text, next to `+`, and survive a reload.
- A quote shows as a line inside the composer, with room for a comment below it.

## How to get to it (user POV)

- Type `/` or `@` in an empty composer.
- Paste a file, or click `+`.
- Select text in a reply and click `Cite selection in composer`.

## Driving it with preview tools

Menu: type `/` into `[data-testid="composer-editor"]`, then compare the boxes of
`[data-composer-command-drawer]` and `[data-chat-composer-main-surface="true"]`. Clear it and repeat
with `@`, which lists `README.md`.

Attachment: paste a file with `preview_evaluate`, then reload the page.

```js
const editor = document.querySelector('[data-testid="composer-editor"]');
const clipboardData = new DataTransfer();
clipboardData.items.add(new File(["one"], "notes.txt", { type: "text/plain" }));
editor.focus();
editor.dispatchEvent(
  new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true }),
);
```

Quote: click a paragraph in a reply with `clickCount: 3`, then click
`role=button[name="Cite selection in composer"]` and type.

Proof: the menu and card share left edge and width, and the menu's bottom meets the card's top.
`[data-composer-chip-name]` says `notes.txt` before and after the reload, with a `Remove notes.txt`
button. The quote and the typed comment both show in the composer.

## Gotchas

- Wait 1.5 seconds after pasting before you reload, so the draft is saved.
- Clicking a quote jumps to its source. It doesn't open a comment.

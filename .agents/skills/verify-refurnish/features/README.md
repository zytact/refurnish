# Feature map

These are the parts of Refurnish that differ most from upstream T3 Code, so a sync is most likely to
break them. Each file says how a user reaches the feature, how to drive it and what proves it works.

| Feature       | File                                 | Entry points                                                   |
| ------------- | ------------------------------------ | -------------------------------------------------------------- |
| Activity pill | [activity-pill.md](activity-pill.md) | Send a message, answer an approval                             |
| Composer      | [composer.md](composer.md)           | `/` and `@` menus, paste or `+`, cite selected text            |
| Threads       | [threads.md](threads.md)             | Finished turns, details card, header menu, sidebar right-click |
| Settings      | [settings.md](settings.md)           | Sidebar gear, `/settings/<page>` URL                           |

A proof covers every entry point its feature lists. After a sync, check all four at 1440x900, then
check the open thread at 390x844. At phone width `document.documentElement.scrollWidth` must equal
`innerWidth`.

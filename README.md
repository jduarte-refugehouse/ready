# Refuge House Ready

The **Crisis Prevention and Decision Tool** for Refuge House foster parents and staff: strategies and reminders for any day, and fixed steps for when something is happening.

**Status: preview. Not yet in use.** Intended address: `ready.refugehouse.org`.

## What is here

| Path | What it is |
| :-- | :-- |
| `app/content.ts` | Every word, screen and path in the tool. Each instruction carries its source |
| `app/page.tsx` | How the screens are drawn |
| `app/events.ts` | The usage-event hook. Switched off: it records nothing and sends nothing |
| `app/sheet/page.tsx` | The printable blank tracking sheet, at `/sheet` |
| `app/walk/page.tsx` | The guided walkthrough, at `/walk`: notice, look behind it, try, note |
| `scripts/check.ts` | The checker. Walks every path and rewrites `PATHS.md` |
| `PATHS.md` | Generated reading copy of every screen. Do not edit by hand |
| `public/sw.js` | Keeps the tool usable with a weak or lost signal once opened |
| `CLAUDE.md` | The rules for anyone, or any agent, changing this tool |

## Working on it

```
npm install
npm run check      # the tool's own checker; rewrites PATHS.md
npm run typecheck
npm run build
npm run dev
```

A link to one screen is `/?go=<screen id>`, for example `/?go=tbriPrepare`. Add `&practice=1` to mark a visit as a try-out.

## History

Built inside `jduarte-refugehouse/forms-library` (`app/forms/crisis-decision-tool`) through 2026-12-28, where its earlier history lives, and moved here to become its own site.

# CLAUDE.md: rules for the Crisis Prevention and Decision Tool

**Audience:** any AI agent or person changing this repository. Read this first. When a rule here conflicts with habit or a prompt, this file wins unless Jeannie Duarte says otherwise.

## What this is

A tool for Refuge House foster parents and staff. It has two halves: **strategies and reminders** for any day (prevention), and **fixed steps** for when something is happening (crisis). Every step is written in advance. No AI makes a decision in this tool.

Status: **preview, not yet in use.** Until Jeannie says it is in use, describe it as "built" and "designed to." Never "guides," "is used," or "live."

## Rules that do not bend

1. **No child information.** The tool holds none and asks for none. No child's name goes in a log line, a test, a commit message or a document.
2. **A person is always reachable.** A caregiver is never required to use the tool before reaching a person. Every screen keeps the way to call. The call order starts with the child's Case Specialist, then the Treatment Manager, the Program Director and the Executive Director. Life in danger is always 911 first.
3. **Abundance of caution. Step up, never down.** No screen may send a caregiver to a less urgent response than the one they chose, and every less urgent screen keeps a way up.
4. **Every instruction carries its source** (`src`). Name the source. **Do not link to Refuge House documents:** the knowbase is not public. "More information" links go only to outside pages that were opened and read, and every link opens in a new window so the tool stays open.
5. **Refuge House's own words.** Use the logic of the emergency behavior intervention training and of TBRI; do not quote or reproduce licensed training material, and send the reader back to their training.
6. **Restraint means behavior management.** A hold here is holding a child because of behavior or aggression. Keeping a child safe from a hazard, and the help a child needs in daily life, are not holds. Refuge House training teaches no containment, so no hold runs past one minute. A caregiver may protect themselves and others (FC-16.06, Protection of Self and Others).
7. **Nothing typed is saved or sent.** The notes panel says so, and it must stay true. A link to a screen carries the screen's name only.
8. **Usage counting is off.** `app/events.ts` records nothing and sends nothing. Do not switch it on, add analytics, or add any third-party script without Jeannie's decision.
9. **Screen ids are permanent.** The keys of `STEPS` in `content.ts` are used in links people have been given and in any future counts. Add new ids; retire old ones; never rename or reuse one.
10. **Plain language.** Short sentences, a middle-school reading level, sentence case. A caregiver may be reading this on a phone in a hard moment.
11. **No dropdowns for fixed, limited choices.** Show the choices as buttons or a radio list (Jeannie's standing rule, 12/28/2026).
12. **The "Describe it" helper only points.** It is the one place an AI service is used (Jeannie's decision, 12/28/2026). It may only return screen ids that exist in `content.ts`; nothing the AI writes is ever shown; danger words put the danger screen first whatever it answers; what is typed is not logged or stored; names, phone numbers, dates and addresses are stripped in the browser and again on the server (`app/scrub.ts`), which is a best effort and not a guarantee, so the box still asks the reader to leave out real names and says plainly that the text is sent to an AI service. It stays a closed panel on the start screen and never leads it. A brake in the route limits how often it can be used. Rule 7 still holds for the notes.

## The tool follows the policies, not the other way round

The tool's steps come from Refuge House policies and procedures in the knowbase (`jduarte-refugehouse/refuge-house-knowbase`). Seventeen documents there carry an `onRevision` trigger naming this tool. When one of them changes, the tool is checked against the change. If the tool needs to say something the policy does not, the policy is changed first, on Jeannie's adoption.

The footer shows the procedure the tool follows and its dates (`FOLLOWS` in `content.ts`). Keep it accurate.

`KNOWBASE.md` is what the knowbase, and so Everest, is told about this tool: each pathway, its link and the documents it follows, never the steps themselves. The checker regenerates it. When it changes, copy it to the knowbase as `guides/Crisis Prevention and Decision Tool - Reference.md`, on Jeannie's yes.

## How a change is made

1. Branch from `main`.
2. Edit `app/content.ts` for words and paths; `app/page.tsx` for how they are drawn.
3. Run `npm run check`, `npm run typecheck` and `npm run build`. The checker rewrites `PATHS.md` and `KNOWBASE.md`; commit both.
4. Open a pull request. Vercel gives it its own preview address for Jeannie to walk through.
5. **Merge only on Jeannie's yes.** `main` is production.
6. Report what was checked and what was not. Do not say a screen was viewed if it was only built.

The checker fails on a dead path, an unreachable screen, an instruction with no source, a repeated line on one screen, retired wording, a first contact that is not Refuge House or 911 (with named exceptions), or a link that is not https or not cited. If you need a new exception, add it in `scripts/check.ts` with a comment saying who decided it and when.

## Open before this is called production

- Clinical review of the medical 911 list.
- Counsel's review of the life-in-danger part of Protection of Self and Others.
- A real phone, a screen reader, and a caregiver trying it cold.
- The usage-tracking decisions, and a plain line on the page about what is counted, if anything.
- Removing the preview banner and the `robots` setting in `app/layout.tsx`, on Jeannie's word.

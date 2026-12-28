import { readFileSync } from "node:fs"
// Walks every path of the Crisis Prevention and Decision Tool for every package.
// Run:  npx tsx scripts/check.ts
// Fails on a dead link, an unreachable screen, a missing source, or retired wording.
// On success it rewrites PATHS.md, the reading copy of every screen.

import { writeFileSync } from "node:fs"
import { join } from "node:path"
import { BABY, RESOURCES, CALL_ORDER, CONTACTS, FOLLOWS, HOLDS, PACKAGES, PREVENT_OPTIONS, START, START_OPTIONS, STEPS, TALK, TRIGGERS, TRIGGER_HELP, WALK_ALWAYS, type Item } from "../app/content"

const errors: string[] = []
const fail = (m: string) => errors.push(m)

// 1. Links resolve, and every screen can be reached from the start.
const seen = new Set<string>()
const queue = ["danger", ...START.map((o) => o.to)]
while (queue.length) {
  const id = queue.shift() as string
  if (seen.has(id)) continue
  seen.add(id)
  const step = STEPS[id]
  if (!step) {
    fail(`Link to a screen that does not exist: ${id}`)
    continue
  }
  queue.push(...(step.kind === "question" ? step.options : step.next ?? []).map((o) => o.to))
}
for (const id of Object.keys(STEPS)) if (!seen.has(id)) fail(`Screen cannot be reached: ${id}`)

// 2. Every instruction names its source. No screen repeats a line. Retired wording is gone.
const RETIRED = [/ICMP/, /Individual Crisis Management/, /\bRadius\b/, /273-?TALK/i, /within 1 hour, call/, /SAMHSA/, /Refuge House On-Call|\bcall On-Call|tell On-Call|or On-Call/i]
const checkItems = (where: string, items: Item[]) => {
  const texts = new Set<string>()
  for (const i of items) {
    if (!i.src?.trim()) fail(`${where}: no source for "${i.text}"`)
    if (texts.has(i.text)) fail(`${where}: repeated line "${i.text}"`)
    texts.add(i.text)
    for (const r of RETIRED) if (r.test(i.text)) fail(`${where}: retired wording ${r} in "${i.text}"`)
  }
}
for (const [id, s] of Object.entries(STEPS)) {
  if (s.kind === "question") {
    checkItems(id, [...(s.notes ?? []), ...(s.signs?.items ?? []), ...(s.moreSigns?.items ?? []), ...(s.soonSigns?.items ?? [])])
  } else {
    checkItems(`${id}/first`, s.first?.items ?? [])
    checkItems(`${id}/now`, s.now)
    checkItems(`${id}/after`, s.after)
    checkItems(`${id}/staff`, s.staff)
    if (!s.contacts.length) fail(`${id}: no contact`)
    for (const c of s.contacts) if (!CONTACTS[c]) fail(`${id}: unknown contact ${c}`)
    if (/911 now/.test(s.title) && s.contacts[0] !== "911") fail(`${id}: says 911 but does not lead with it`)
  }
}
checkItems("holds", HOLDS)

// 2b. The guided walkthrough: every possible cause has something to try, and every line is sourced.
checkItems("walk/always", WALK_ALWAYS)
for (const trigger of TRIGGERS) {
  const help = TRIGGER_HELP[trigger]
  if (!help?.length) fail(`walk: no suggestion for the cause "${trigger}"`)
  else checkItems(`walk/${trigger}`, help)
}
for (const key of Object.keys(TRIGGER_HELP)) if (!TRIGGERS.includes(key)) fail(`walk: suggestion for an unknown cause "${key}"`)

// 3. Package rules that must hold on every crisis screen.
const has = (items: Item[], p: string, re: RegExp) => items.some((i) => (!i.only || i.only.includes(p as never)) && re.test(i.text))
const NOT_A_CRISIS = new Set(["level12", "medicalRoutine", "home911", "homeProblem", "tbriConnect", "tbriPrepare", "tbriCorrect", "tbriRepair", "tbriCaregiver"])
for (const [id, s] of Object.entries(STEPS)) {
  if (s.kind !== "outcome" || NOT_A_CRISIS.has(id)) continue
  if (!has(s.now, "tffc", /Licensed Therapist/)) fail(`${id}: TFFC must bring in the On-Call Licensed Therapist`)
}

// Every first call goes to the Refuge House call order. Three exceptions (the third: Poison Help leads when a child
// swallowed something and has no symptoms; Jeannie, 12/28/2026):
//   911 leads in a true emergency; the Abuse Hotline leads because the caregiver must report directly and immediately.
for (const [id, s] of Object.entries(STEPS)) {
  if (s.kind !== "outcome") continue
  if (s.contacts[0] !== "rh" && s.contacts[0] !== "911" && id !== "abuse" && id !== "poisonHelp") fail(`${id}: first call must be the Case Specialist`)
  if (!s.contacts.includes("rh")) fail(`${id}: Refuge House is missing`)
}
if (CALL_ORDER[0].role !== "The child's Case Specialist") fail("The call order must start with the Case Specialist")

// 4. Count complete routes (no screen visited twice) to a result, per package.
let routes = 0
const walk = (id: string, visited: string[]) => {
  if (visited.includes(id)) return
  const s = STEPS[id]
  if (s.kind === "outcome") routes++
  for (const o of s.kind === "question" ? s.options : s.next ?? []) walk(o.to, [...visited, id])
}
for (const s of ["danger", ...START.map((o) => o.to)]) walk(s, [])

// No dropdowns for fixed, limited choices (Jeannie's standing rule, 12/28/2026).
for (const f of ["app/page.tsx", "app/walk/page.tsx", "app/sheet/page.tsx", "app/result-picker.tsx"]) {
  if (/<select[\s>]/.test(readFileSync(f, "utf8"))) fail(`${f}: uses a dropdown. Show the choices as buttons or a radio list.`)
}

if (errors.length) {
  console.error(errors.join("\n"))
  process.exit(1)
}

// 5. Reading copy.
const tag = (i: Item) => (i.only ? ` **[${i.only.map((p) => (p === BABY.id ? BABY.tag : PACKAGES.find((x) => x.id === p)?.label)).join("; ")}]**` : "")
const lines = (items: Item[]) => items.map((i) => `- ${i.text}${tag(i)}  \n  _${i.src}_`)
const out: string[] = [
  "# Crisis Prevention and Decision Tool: every screen",
  "",
  "Generated by `scripts/check.ts` from `content.ts`. Do not edit by hand.",
  "",
  `Follows ${FOLLOWS.procedure}, last updated ${FOLLOWS.updated}, effective ${FOLLOWS.effective}.`,
  "A name in brackets means the line shows only for that package.",
  "",
  "## Start",
  "",
  "- Someone is in danger right now → `danger`",
  ...START.map((o) => `- **${o.label}** (${o.detail}) → \`${o.to}\``),
  ...PREVENT_OPTIONS.map((o) => `- Stay ready: ${o.label} → \`${o.to}\``),
  ...START_OPTIONS.map((o) => `- Respond now: ${o.label} → \`${o.to}\``),
  "",
  "## On the start screen and every question screen",
  "",
  `**${TALK.title}.** ${TALK.short} ${TALK.caregiver}`,
  "",
  `${TALK.staff}  \n  _${TALK.src}_`,
  "",
  "## Contacts",
  "",
  ...Object.values(CONTACTS).map((c) => `- ${c.name}: ${c.display ?? (c.order ?? []).map((o, n) => `${n + 1}. ${o.role}${o.display ? ` ${o.display}` : ""}`).join("; ")}${c.dial ? ` (${c.dial})` : ""}  \n  _${c.src}_`),
]
for (const [id, s] of Object.entries(STEPS)) {
  out.push("", `## \`${id}\`: ${s.title}`, "")
  if (s.kind === "question") {
    if (s.intro) out.push(s.intro, "")
    if (s.notes) out.push(...lines(s.notes), "")
    if (s.signs) out.push(`${s.signs.heading}:`, "", ...lines(s.signs.items), "")
    if (s.moreSigns) out.push(`${s.moreSigns.heading} (shown closed):`, "", ...lines(s.moreSigns.items), "")
    if (s.soonSigns) out.push(`${s.soonSigns.heading} (shown closed):`, "", ...lines(s.soonSigns.items), "")
    out.push(...s.options.map((o) => `- [ ] ${o.label}${o.detail ? ` (${o.detail})` : ""} → \`${o.to}\``))
  } else {
    out.push(`Call${s.stepsFirst ? " (shown after the steps)" : ""}: ${s.contacts.map((c) => CONTACTS[c].name).join(", ")}`, "", "**Do this now**", "", ...lines(s.now))
    out.push("", "**When everyone is safe**", "", ...lines(s.after))
    if (s.staff.length) out.push("", "**What Refuge House staff do next**", "", ...lines(s.staff))
    if (s.next) out.push("", "**Then**", "", ...s.next.map((o) => `- [ ] ${o.label} → \`${o.to}\``))
  }
}
out.push("", "## Rules for a physical hold", "", ...lines(HOLDS), "")
out.push("## Guided walkthrough (/walk)", "", "**Always shown on the Try this step**", "", ...lines(WALK_ALWAYS), "")
for (const trigger of TRIGGERS) out.push(`**If ticked: ${trigger}**`, "", ...lines(TRIGGER_HELP[trigger] ?? []), "")
writeFileSync(join(__dirname, "../PATHS.md"), out.join("\n"))

// 6. The knowbase reference: what Everest and staff are told about this tool.
// It names each pathway, its screen link and the documents it follows. It does not
// repeat the steps, so there is one place the steps are written: this tool.
const SITE = "https://ready.refugehouse.org"
const [READY, RESPOND] = START as [(typeof START)[number], (typeof START)[number]]
const docsOf = (items: Item[]) => {
  const seen: string[] = []
  for (const i of items)
    for (const part of i.src.split(";")) {
      let d = part.trim().replace(/\s*[,§(].*$/, "").trim()
      d = d.replace(/\s+(p\.\s*\d+.*|\d[A-Z]?-\d+.*|Module.*)$/, "")
      if (/^TAC\b/.test(d)) d = "26 TAC Chapter 749"
      if (d && !seen.includes(d)) seen.push(d)
    }
  return seen
}
const itemsOf = (id: string): Item[] => {
  const s = STEPS[id]
  if (!s) return []
  return s.kind === "question"
    ? [...(s.notes ?? []), ...(s.signs?.items ?? []), ...(s.moreSigns?.items ?? []), ...(s.soonSigns?.items ?? [])]
    : [...(s.first?.items ?? []), ...s.now, ...s.after, ...s.staff]
}
const row = (label: string, id: string) =>
  `| ${label.replace(/\|/g, "/")} | ${STEPS[id]?.title ?? ""} | ${SITE}/?go=${id} | ${docsOf(itemsOf(id)).join("; ") || "asks a question; see the screens it leads to"} |`
const kb: string[] = [
  "---",
  "access: staff",
  'title: "Crisis Prevention and Decision Tool: reference"',
  "status: active",
  "generated:",
  '  from: "jduarte-refugehouse/ready, scripts/check.ts"',
  '  note: "Generated from the tool. Do not edit by hand. Regenerate in the tool repository and copy the new file here."',
  "---",
  "",
  "# Crisis Prevention and Decision Tool: reference",
  "",
  "**Status: preview. The tool is built and is not yet in use.** Say so when you mention it. This line changes only on Jeannie Duarte's word.",
  "",
  "## What it is",
  "",
  `A tool for Refuge House foster parents and staff, at ${SITE}. It is available to caregivers and staff. No policy or procedure requires its use.`,
  "",
  `- **${READY.label}**: ${(READY.detail ?? "").toLowerCase()}. Reminders and a guided walkthrough (${SITE}/walk).`,
  `- **${RESPOND.label}**: fixed steps for when something is happening.`,
  `- A printable sheet for a caregiver's own tracking (${SITE}/sheet). It is not an incident report.`,
  "",
  `It follows ${FOLLOWS.procedure}, last updated ${FOLLOWS.updated}, effective ${FOLLOWS.effective}. Every step in it is written in advance and names its source. It holds no information about any child.`,
  "",
  "## How to refer to it (Everest and staff)",
  "",
  "- **A life may be in danger: 911 first.** Never send a person to the tool before 911.",
  `- **A person is always reachable.** No one must use the tool before calling. The call order is ${CALL_ORDER.map((c) => c.role).join(", then ")}.`,
  "- **Point; do not paraphrase.** For something happening now, give the link to the screen below, or tell the person to call. Do not restate the tool's steps in your own words. The policies and procedures remain the authority; the tool presents them.",
  "- **When unsure between two pathways, give the more urgent one.**",
  "- **No child information.** Do not put a child's name in a link or a question about the tool.",
  "",
  "## Pathways",
  "",
  "A link opens that screen directly. \"Follows\" lists the documents named as sources on that screen.",
  "",
  "### Danger",
  "",
  "| Choice | Screen | Link | Follows |",
  "| :-- | :-- | :-- | :-- |",
  row("Someone is in danger right now", "danger"),
  "",
  `### ${READY.label}`,
  "",
  "| Choice | Screen | Link | Follows |",
  "| :-- | :-- | :-- | :-- |",
  ...PREVENT_OPTIONS.map((o) => row(o.label, o.to)),
  "",
  `### ${RESPOND.label}`,
  "",
  "| Choice | Screen | Link | Follows |",
  "| :-- | :-- | :-- | :-- |",
  ...START_OPTIONS.map((o) => row(o.label, o.to)),
  "",
  "### Every other screen",
  "",
  "Reached from the choices above.",
  "",
  "| Reached by | Screen | Link | Follows |",
  "| :-- | :-- | :-- | :-- |",
  ...Object.keys(STEPS)
    .filter((id) => !["danger", "stayReady", "respondNow"].includes(id) && ![...PREVENT_OPTIONS, ...START_OPTIONS].some((o) => o.to === id))
    .map((id) => {
      const from = Object.values(STEPS).flatMap((st) => (st && st.kind === "question" ? st.options : st?.kind === "outcome" ? st.next ?? [] : [])).filter((o) => o.to === id).map((o) => o.label)
      return row([...new Set(from)].slice(0, 2).join(" / ") || "another screen", id)
    }),
  "",
  "## Keeping this current",
  "",
  "- The knowbase documents the tool follows carry an `onRevision` trigger naming it. When one is revised, the tool is checked before the revision is adopted.",
  "- When the tool changes, this file is regenerated and copied here. The tool's automatic check fails if the two differ in the tool repository.",
  "",
]
writeFileSync(join(process.cwd(), "KNOWBASE.md"), kb.join("\n"))

const outcomes = Object.values(STEPS).filter((s) => s.kind === "outcome").length
const allSrc: string[] = []
for (const st of Object.values(STEPS) as any[]) for (const k of ["now", "after", "staff", "notes"]) for (const i of (st[k] ?? []) as Item[]) allSrc.push(i.src)
for (const st of Object.values(STEPS) as any[]) for (const k of ["signs", "moreSigns", "soonSigns"]) for (const i of (st[k]?.items ?? []) as Item[]) allSrc.push(i.src)
for (const i of HOLDS) allSrc.push(i.src)
for (const r of RESOURCES) {
  if (!r.href.startsWith("https://")) fail(`More information: not an https link: ${r.href}`)
  if (!allSrc.some((x) => x.includes(r.match))) fail(`More information: nothing cites "${r.match}"`)
}
console.log(`OK: ${Object.keys(STEPS).length} screens (${outcomes} results), ${routes} routes x ${PACKAGES.length} package choices = ${routes * PACKAGES.length} walks.`)
const missing = CALL_ORDER.filter((o) => !o.tel).map((o) => o.role)
if (missing.length) console.log(`No phone number on screen for: ${missing.join(", ")}.`)

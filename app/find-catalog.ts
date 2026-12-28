// The list of screens the "Describe it" helper may point to. It is built from content.ts,
// so the helper can never name a screen, or say a word, that is not already in the tool.
import { PREVENT_OPTIONS, START_OPTIONS, STEPS, type Tone } from "./content"

export interface Found {
  id: string
  title: string
  /** A second line, when the title alone would be unclear. */
  detail?: string
  tone: Tone
}

/** Words that mean life may be in danger. Any of them puts the danger screen first, whatever the AI says. */
export const DANGER_WORDS =
  /\b(not breathing|can'?t breathe|cannot breathe|stopped breathing|turning blue|unconscious|unresponsive|passed out|won'?t wake|overdos\w*|seizure|choking|bleeding|gun|knife|weapon|stab\w*|shot|kill\w*|suicid\w*|hang\w*|jump\w*|fire|drown\w*|poison\w*|swallowed)\b/i

export function found(id: string): Found | null {
  const s = STEPS[id]
  if (!s) return null
  if (s.kind === "outcome") return { id, title: s.title, tone: s.tone }
  // A question's title ("What are you seeing?") says little on its own, so a question
  // reached from the first choices is shown by that choice's own words.
  const o = [...START_OPTIONS, ...PREVENT_OPTIONS].find((x) => x.to === id)
  return o ? { id, title: o.label, detail: o.detail, tone: "plain" } : { id, title: s.title, tone: "plain" }
}

/** One line per screen: its id, its title, and every choice label that leads to it. */
export function catalog(): string {
  const labels: Record<string, Set<string>> = {}
  const add = (to: string, text: string) => (labels[to] ??= new Set()).add(text)
  for (const o of [...PREVENT_OPTIONS, ...START_OPTIONS]) add(o.to, o.detail ? `${o.label} (${o.detail})` : o.label)
  for (const s of Object.values(STEPS)) {
    for (const o of s.kind === "question" ? s.options : s.next ?? []) add(o.to, o.detail ? `${o.label} (${o.detail})` : o.label)
  }
  return Object.entries(STEPS)
    .filter(([id]) => id !== "stayReady" && id !== "respondNow")
    .map(([id, s]) => `${id} | ${s.kind === "outcome" ? "steps" : "question"} | ${s.title} | reached by: ${[...(labels[id] ?? [])].join("; ")}`)
    .join("\n")
}

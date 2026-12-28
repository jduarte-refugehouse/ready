"use client"

// The guided walkthrough: notice, look behind it, try, note.
//
// It asks a few questions and then shows the reminders that fit the answers.
// Every line it can show is written in advance in content.ts (TRIGGER_HELP,
// WALK_ALWAYS) and carries its source. Nothing is generated, and nothing a
// person ticks or types is saved or sent.
//
// Step up, never down: the first question is about danger, and a child at
// Level 4 or 5 is sent to the steps for that level, not kept here.

import { useEffect, useRef, useState } from "react"
import { AlertTriangle, ArrowLeft, ArrowRight, ChevronRight, ClipboardCopy, Phone, Printer, RotateCcw, Shield } from "lucide-react"
import { CALL_ORDER, CONTACTS, SIGNS, STRATEGY_RESULTS, TALK, TRIGGERS, TRIGGER_HELP, WALK, WALK_ALWAYS, type Item } from "../content"
import { record } from "../events"

const FOCUS = "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#5E3989]"
const PRIMARY = `inline-flex min-h-12 items-center gap-2 rounded-lg bg-[#5E3989] px-5 py-3 text-lg font-semibold text-white hover:bg-[#4c2e70] ${FOCUS}`
const SECONDARY = `inline-flex min-h-11 items-center gap-2 rounded-lg border-2 border-gray-400 bg-white px-4 py-2 font-semibold text-gray-900 hover:bg-gray-100 ${FOCUS}`
const CHOICE = `flex w-full items-center justify-between gap-3 rounded-lg border-2 p-4 text-left text-gray-900 ${FOCUS}`

const STEP_NAMES = ["safety", "notice", "behind", "level", "try", "notes"] as const
type StepName = (typeof STEP_NAMES)[number]

type Level = "12" | "3" | "4" | "5"
const LEVELS: { id: Level; label: string; detail: string; cls: string }[] = [
  { id: "12", label: "Level 1 or 2: Calm, or A Little Unsure", detail: "Thinking is clear or mostly clear", cls: "border-green-700 bg-green-50 hover:bg-green-100" },
  { id: "3", label: "Level 3: Getting Big", detail: "Tense, thinking is scattered, can still use coping skills with help", cls: "border-yellow-600 bg-yellow-50 hover:bg-yellow-100" },
  { id: "4", label: "Level 4: Very Upset", detail: "Very tense, crying or yelling, cannot focus or reason", cls: "border-orange-600 bg-orange-50 hover:bg-orange-100" },
  { id: "5", label: "Level 5: Overwhelming", detail: "Out of control, in survival mode, cannot respond to you", cls: "border-red-700 bg-red-50 hover:bg-red-100" },
]

const clock = (d: Date) => d.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })

export default function Walkthrough() {
  const [step, setStep] = useState<StepName>("safety")
  const [signs, setSigns] = useState<string[]>([])
  const [triggers, setTriggers] = useState<string[]>([])
  const [level, setLevel] = useState<Level | null>(null)
  const [tried, setTried] = useState<Record<string, string>>({})
  const [text, setText] = useState("")
  const [status, setStatus] = useState("")
  const [showSources, setShowSources] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const first = useRef(true)

  // Move focus to the new step's heading so a screen reader announces it.
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    heading.current?.focus()
    window.scrollTo({ top: 0 })
  }, [step])

  const dirty = signs.length > 0 || triggers.length > 0 || Object.keys(tried).length > 0 || text.length > 0
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty])

  const goTo = (next: StepName) => {
    record({ type: "answer", from: `walk/${step}`, to: `walk/${next}` })
    setStatus("")
    setStep(next)
  }
  const index = STEP_NAMES.indexOf(step)
  const back = () => index > 0 && goTo(STEP_NAMES[index - 1])
  const startOver = () => {
    if (dirty && !window.confirm("Start over? Your notes will be erased.")) return
    setSigns([])
    setTriggers([])
    setLevel(null)
    setTried({})
    setText("")
    goTo("safety")
  }
  const toggle = (list: string[], set: (v: string[]) => void, v: string) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

  const source = (src: string) => (showSources ? <span className="mt-0.5 block text-xs text-gray-600">Source: {src}</span> : null)

  const checks = (legend: string, help: string, values: string[], picked: string[], set: (v: string[]) => void) => (
    <fieldset>
      <legend className="sr-only">{legend}</legend>
      <p className="mb-3 text-base text-gray-800">{help}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {values.map((v) => (
          <label key={v} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border-2 border-gray-300 bg-white px-3 py-2 text-base text-gray-900 has-[:checked]:border-[#5E3989] has-[:checked]:bg-purple-50">
            <input type="checkbox" className={`h-5 w-5 accent-[#5E3989] ${FOCUS}`} checked={picked.includes(v)} onChange={() => toggle(picked, set, v)} />
            {v}
          </label>
        ))}
      </div>
    </fieldset>
  )

  const tryRow = (i: Item) => (
    <li key={i.text} className="rounded-lg border border-gray-300 bg-white p-3">
      <p className="text-base text-gray-900">{i.text}</p>
      {source(i.src)}
      <label className="mt-2 flex flex-wrap items-center gap-2 text-sm text-gray-800">
        <span className="sr-only">Result for: {i.text}</span>
        <select
          className={`min-h-11 rounded border border-gray-500 bg-white px-2 text-base ${FOCUS}`}
          value={tried[i.text] ?? ""}
          onChange={(e) =>
            setTried((t) => {
              const next = { ...t }
              if (e.target.value) next[i.text] = e.target.value
              else delete next[i.text]
              return next
            })
          }
        >
          <option value="">Not tried</option>
          {STRATEGY_RESULTS.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </label>
    </li>
  )

  const summary = () => {
    const lines = ["WHAT I NOTICED AND WHAT HELPED (preview tool, not a filed report)", `Prepared: ${clock(new Date())}`]
    if (signs.length) lines.push("", `What I noticed: ${signs.join(", ")}`)
    if (triggers.length) lines.push(`What may be behind it: ${triggers.join(", ")}`)
    if (level) lines.push(`Where the child was: ${LEVELS.find((l) => l.id === level)?.label}`)
    const rows = Object.entries(tried)
    if (rows.length) lines.push("", "What I tried:", ...rows.map(([k, v]) => `- ${k} (${v})`))
    if (text) lines.push("", "Notes:", text)
    return lines.join("\n")
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(summary())
      setStatus("Notes copied. Paste them into a message or document.")
    } catch {
      setStatus("Your browser blocked copying. Use Print instead.")
    }
  }

  const title: Record<StepName, string> = {
    safety: WALK.safety,
    notice: WALK.notice,
    behind: WALK.behind,
    level: WALK.level,
    try: WALK.tryTitle,
    notes: WALK.notesTitle,
  }
  const madeWorse = Object.values(tried).includes("Made it worse")

  return (
    <div className="min-h-screen bg-gray-50 pb-10 text-gray-900">
      <div role="note" className="bg-gray-900 px-4 py-3 text-center text-sm text-white">
        <strong>Preview.</strong> This tool is in testing and is not yet in use. Do not enter a child&apos;s name or other identifying details.
      </div>

      <header className="bg-gradient-to-br from-[#5E3989] to-[#A90533] px-4 py-2 text-white sm:py-5">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3">
          <h1 className="flex items-center gap-2 text-lg font-bold sm:text-2xl">
            <Shield aria-hidden="true" /> {WALK.title}
          </h1>
          <div className="flex gap-2 print:hidden">
            <a href="/" className="inline-flex min-h-11 items-center gap-2 rounded-lg border-2 border-white px-4 py-2 font-semibold hover:bg-white/10 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-white">
              All choices
            </a>
            {step !== "safety" && (
              <button type="button" onClick={startOver} className="inline-flex min-h-11 items-center gap-2 rounded-lg border-2 border-white px-4 py-2 font-semibold hover:bg-white/10 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-white">
                <RotateCcw size={18} aria-hidden="true" /> Start over
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="sticky top-0 z-10 border-b-2 border-red-800 bg-red-700 px-4 py-2 text-white print:hidden">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <p className="flex items-center gap-2 font-semibold">
            <AlertTriangle size={20} aria-hidden="true" /> Life in danger? Call first.
          </p>
          <a href="tel:911" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-white px-4 py-2 text-lg font-bold text-red-800 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-white">
            <Phone size={18} aria-hidden="true" /> Call 911
          </a>
        </div>
      </div>

      <main className="mx-auto max-w-3xl px-4 pt-6">
        <div className="space-y-6 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="print:hidden">
            {step !== "safety" && (
              <p className="text-sm font-semibold text-[#5E3989]">
                Step {index} of {STEP_NAMES.length - 1}
              </p>
            )}
            <h2 ref={heading} tabIndex={-1} className="text-2xl font-bold text-gray-900 outline-none">
              {title[step]}
            </h2>
          </div>

          {step === "safety" && (
            <div className="space-y-3">
              <a href="/?go=danger" className={`${CHOICE} border-red-700 bg-red-50 hover:bg-red-100`}>
                <span>
                  <span className="block text-lg font-semibold">Yes, or I am not sure</span>
                  <span className="mt-0.5 block text-base text-gray-700">Go to the danger steps now</span>
                </span>
                <ChevronRight className="shrink-0" aria-hidden="true" />
              </a>
              <button type="button" onClick={() => goTo("notice")} className={`${CHOICE} border-green-700 bg-green-50 hover:bg-green-100`}>
                <span>
                  <span className="block text-lg font-semibold">No. Everyone is safe</span>
                  <span className="mt-0.5 block text-base text-gray-700">Walk me through what to notice and what to try</span>
                </span>
                <ChevronRight className="shrink-0" aria-hidden="true" />
              </button>
            </div>
          )}

          {step === "notice" && checks(WALK.notice, WALK.noticeHelp, SIGNS, signs, setSigns)}
          {step === "behind" && checks(WALK.behind, WALK.behindHelp, TRIGGERS, triggers, setTriggers)}

          {step === "level" && (
            <div className="space-y-3">
              <p className="text-base text-gray-800">These are the five levels on the Feelings Thermometer. If you are between two, pick the higher one.</p>
              {LEVELS.map((l) =>
                l.id === "4" || l.id === "5" ? (
                  <a key={l.id} href={`/?go=level${l.id}`} className={`${CHOICE} ${l.cls}`}>
                    <span>
                      <span className="block text-lg font-semibold">{l.label}</span>
                      <span className="mt-0.5 block text-base text-gray-700">{l.detail}. Go to the steps for this level</span>
                    </span>
                    <ChevronRight className="shrink-0" aria-hidden="true" />
                  </a>
                ) : (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => {
                      setLevel(l.id)
                      goTo("try")
                    }}
                    className={`${CHOICE} ${l.cls}`}
                  >
                    <span>
                      <span className="block text-lg font-semibold">{l.label}</span>
                      <span className="mt-0.5 block text-base text-gray-700">{l.detail}</span>
                    </span>
                    <ChevronRight className="shrink-0" aria-hidden="true" />
                  </button>
                ),
              )}
            </div>
          )}

          {step === "try" && (
            <div className="space-y-5">
              <p className="text-base text-gray-800">{WALK.tryHelp}</p>
              <section>
                <h3 className="mb-2 text-lg font-semibold">Start here</h3>
                <ul className="space-y-2">{WALK_ALWAYS.map(tryRow)}</ul>
              </section>
              {triggers.map((t) => (
                <section key={t}>
                  <h3 className="mb-2 text-lg font-semibold">{t}</h3>
                  <ul className="space-y-2">{(TRIGGER_HELP[t] ?? []).map(tryRow)}</ul>
                </section>
              ))}
              {triggers.length === 0 && <p className="rounded-lg bg-purple-50 p-3 text-base">You did not tick a cause. Go back a step to see what fits, or start with the three above.</p>}
              {madeWorse && (
                <a href="/?go=level" className={`${CHOICE} border-orange-600 bg-orange-50 hover:bg-orange-100`}>
                  <span>
                    <span className="block text-lg font-semibold">Something made it worse</span>
                    <span className="mt-0.5 block text-base text-gray-700">Check the child&apos;s level again and follow those steps</span>
                  </span>
                  <ChevronRight className="shrink-0" aria-hidden="true" />
                </a>
              )}
            </div>
          )}

          {step === "notes" && (
            <div className="space-y-5">
              <p className="rounded-lg bg-purple-50 p-3 text-base print:hidden">{WALK.notesHelp}</p>
              <div className="print:hidden">
                <label htmlFor="walk-notes" className="mb-2 block font-semibold">
                  Anything to add, in your own words
                </label>
                <textarea id="walk-notes" rows={4} className={`w-full rounded border border-gray-500 p-3 text-base ${FOCUS}`} value={text} onChange={(e) => setText(e.target.value)} />
                <p className="mt-1 text-sm text-gray-700">Describe what you saw. &quot;Struggling to calm down&quot; says more than &quot;defiant.&quot;</p>
              </div>
              <section>
                <h3 className="mb-2 text-lg font-semibold">Your notes so far</h3>
                <pre className="whitespace-pre-wrap rounded-lg border border-gray-300 bg-gray-50 p-3 font-sans text-base">{summary()}</pre>
              </section>
              <div className="flex flex-wrap gap-2 print:hidden">
                <button type="button" onClick={copy} className={SECONDARY}>
                  <ClipboardCopy size={18} aria-hidden="true" /> Copy notes
                </button>
                <button type="button" onClick={() => window.print()} className={SECONDARY}>
                  <Printer size={18} aria-hidden="true" /> Print
                </button>
              </div>
              <p className="text-base text-gray-900">Tell the Case Specialist what set it off and what helped, so it goes into the child&apos;s plan.</p>
              {source("FC-04.1 §7.1, §1.2")}
              <section className="space-y-3 print:hidden">
                <h3 className="text-lg font-semibold">What next?</h3>
                <a href="/?go=tbriRepair" className={`${CHOICE} border-green-700 bg-green-50 hover:bg-green-100`}>
                  <span className="text-lg font-semibold">It has settled. Show me how to repair and plan</span>
                  <ChevronRight className="shrink-0" aria-hidden="true" />
                </a>
                <a href="/?go=level" className={`${CHOICE} border-orange-600 bg-orange-50 hover:bg-orange-100`}>
                  <span className="text-lg font-semibold">It is getting bigger</span>
                  <ChevronRight className="shrink-0" aria-hidden="true" />
                </a>
              </section>
            </div>
          )}

          {step !== "safety" && (
            <div className="space-y-3 border-t border-gray-200 pt-4 print:hidden">
              <div className="flex flex-wrap justify-between gap-2">
                <button type="button" onClick={back} className={SECONDARY}>
                  <ArrowLeft size={18} aria-hidden="true" /> Back
                </button>
                {step !== "notes" && step !== "level" && (
                  <button type="button" onClick={() => goTo(STEP_NAMES[index + 1])} className={PRIMARY}>
                    Next <ArrowRight size={18} aria-hidden="true" />
                  </button>
                )}
              </div>
              <p role="status" className="text-base font-semibold text-green-800">
                {status}
              </p>
            </div>
          )}

          <details className="group rounded-lg border-2 border-[#5E3989] bg-purple-50 p-4 print:hidden">
            <summary className={`-m-4 min-h-11 cursor-pointer rounded-lg p-4 text-lg font-semibold text-[#5E3989] group-open:mb-0 ${FOCUS}`}>
              {TALK.title}
              <span className="mt-0.5 block text-base font-normal text-gray-900">{TALK.short}</span>
            </summary>
            <div className="mt-3 space-y-2 text-base">
              <p>{TALK.caregiver}</p>
              <p className="font-semibold">Refuge House: call in this order</p>
              <ol className="ml-6 list-decimal space-y-1">
                {CALL_ORDER.map((c) => (
                  <li key={c.role}>{c.role}</li>
                ))}
              </ol>
              <p>{CONTACTS.rh.note}</p>
            </div>
          </details>
        </div>
      </main>

      <footer className="mx-auto mt-6 max-w-3xl space-y-2 px-4 text-center text-sm text-gray-700 print:hidden">
        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2">
          <input type="checkbox" className={`h-5 w-5 accent-[#5E3989] ${FOCUS}`} checked={showSources} onChange={(e) => setShowSources(e.target.checked)} />
          Show the source of each suggestion
        </label>
        <p>Every suggestion is fixed in advance. No AI makes decisions in this tool.</p>
        <p>TBRI® is a registered trademark of the Karyn Purvis Institute of Child Development at Texas Christian University.</p>
      </footer>
    </div>
  )
}

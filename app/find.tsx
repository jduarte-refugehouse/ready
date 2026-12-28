"use client"

// "Describe it": a small, closed panel on the start screen. It is easy to open and does
// not lead the screen. It only points to screens that are already in the tool.
import { useState } from "react"
import { ChevronRight, Search } from "lucide-react"
import type { Found } from "./find-catalog"
import { scrub } from "./scrub"

const FOCUS = "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#5E3989]"

export const FIND = {
  open: "Not sure where to go? Describe it",
  label: "What is happening, in a few words",
  rule: "Leave out real names. Names, phone numbers, dates and addresses are taken out before this is sent, but that cannot catch everything.",
  notice: "This box uses an AI service only to point you to a screen. What you type is sent to that service to do that. Refuge House does not keep it. Every step you will read was written in advance.",
  button: "Find the screen",
  none: "No screen was found for that. Choose Stay ready or Respond now, or talk to a person.",
  down: "The helper is not available right now. Choose Stay ready or Respond now, or talk to a person.",
  busy: "The helper has been used a lot in the last few minutes. Choose Stay ready or Respond now, or talk to a person.",
  results: "These may fit. If you are not sure, pick the more serious one.",
}

export function Find({ onPick, onDanger }: { onPick: (f: Found) => void; onDanger: () => void }) {
  const [q, setQ] = useState("")
  const [busy, setBusy] = useState(false)
  const [screens, setScreens] = useState<Found[] | null>(null)
  const [message, setMessage] = useState("")

  const run = async () => {
    if (q.trim().length < 3 || busy) return
    setBusy(true)
    setMessage("")
    setScreens(null)
    try {
      const res = await fetch("/api/find", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ q: scrub(q) }) })
      const data = (await res.json()) as { ok: boolean; why?: string; screens: Found[] }
      if (data.why) console.warn("Describe it:", data.why)
      setScreens(data.screens ?? [])
      if (!data.screens?.length) setMessage(data.ok ? FIND.none : data.why === "busy" ? FIND.busy : FIND.down)
    } catch {
      setScreens([])
      setMessage(FIND.down)
    }
    setBusy(false)
  }

  return (
    <details data-panel="find" className="group rounded-lg border border-gray-300 p-4">
      <summary className={`flex min-h-11 cursor-pointer list-none items-center gap-2 rounded text-lg font-semibold text-[#5E3989] ${FOCUS}`}>
        <Search size={20} aria-hidden="true" /> {FIND.open}
      </summary>
      <form
        className="mt-3 space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          run()
        }}
      >
        <label htmlFor="find-q" className="block text-base font-semibold text-gray-900">
          {FIND.label}
        </label>
        <p id="find-rule" className="text-base text-gray-800">
          {FIND.rule}
        </p>
        <textarea
          id="find-q"
          aria-describedby="find-rule find-notice"
          rows={3}
          maxLength={300}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className={`w-full rounded-lg border-2 border-gray-500 p-3 text-base text-gray-900 ${FOCUS}`}
        />
        <button
          type="submit"
          disabled={busy || q.trim().length < 3}
          className={`inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#5E3989] px-4 py-2 text-lg font-bold text-white hover:bg-[#4c2e70] disabled:bg-gray-500 ${FOCUS}`}
        >
          {busy ? "Looking…" : FIND.button}
        </button>
        <div aria-live="polite" className="space-y-3">
          {screens && screens.length > 0 && (
            <>
              <p className="text-base font-semibold text-gray-900">{FIND.results}</p>
              {screens.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onPick(f)}
                  className={`flex w-full items-center justify-between gap-3 rounded-lg border-2 p-4 text-left text-lg font-semibold text-gray-900 ${
                    f.tone === "red" ? "border-red-700 bg-red-50" : "border-gray-300 bg-white hover:border-[#5E3989] hover:bg-purple-50"
                  } ${FOCUS}`}
                >
                  <span>
                    <span className="block">{f.title}</span>
                    {f.detail && <span className="mt-0.5 block text-base font-normal text-gray-700">{f.detail}</span>}
                  </span>
                  <ChevronRight className="shrink-0" aria-hidden="true" />
                </button>
              ))}
            </>
          )}
          {message && <p className="text-base text-gray-900">{message}</p>}
          {screens && !screens.some((f) => f.id === "danger") && (
            <button type="button" onClick={onDanger} className={`w-full rounded-lg bg-red-700 p-3 text-left text-lg font-bold text-white hover:bg-red-800 ${FOCUS}`}>
              Someone is in danger right now
            </button>
          )}
        </div>
        <p id="find-notice" className="text-sm text-gray-700">
          {FIND.notice}
        </p>
      </form>
    </details>
  )
}

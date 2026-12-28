// How a strategy went: three buttons, never a dropdown (Jeannie's standing rule for
// fixed, limited choices). Tapping the chosen one again clears it, which means "not tried".
import { STRATEGY_RESULTS } from "./content"

const FOCUS = "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#5E3989]"

export function ResultPicker({ name, value, onChange }: { name: string; value: string | undefined; onChange: (v: string | null) => void }) {
  return (
    <div role="group" aria-label={`How it went: ${name}`} className="flex flex-wrap gap-2">
      {STRATEGY_RESULTS.map((r) => {
        const on = value === r
        return (
          <button
            key={r}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? null : r)}
            className={`min-h-11 rounded-full border-2 px-3 text-base font-semibold ${
              on ? "border-[#5E3989] bg-[#5E3989] text-white" : "border-gray-500 bg-white text-gray-900 hover:bg-purple-50"
            } ${FOCUS}`}
          >
            {r}
          </button>
        )
      })}
    </div>
  )
}

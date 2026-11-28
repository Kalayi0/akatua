import { ArrowUp } from "lucide-react";
import { useState } from "react";
import { basicForNet, lastDayOf, type Inputs } from "../../lib/pay";
import { AmountInput, Cedis } from "../ui";

export function ReversePanel({ inputs, onUse }: { inputs: Inputs; onUse: (basic: number) => void }) {
  const [want, setWant] = useState(500000);
  let basic = 0;
  try {
    basic = want > 0 ? basicForNet(want, lastDayOf(inputs.month)) : 0;
  } catch {
    basic = 0;
  }
  return (
    <div className="grid items-end gap-8 lg:grid-cols-2">
      <div className="max-w-sm">
        <AmountInput label="I want to take home, each month" value={want} onChange={setWant} size="xl" />
        <p className="mt-3 text-sm text-ink-3">No allowances, bonus or overtime assumed. Exact to the pesewa.</p>
      </div>
      <div>
        <p className="text-sm text-ink-2">So ask for a basic salary of</p>
        <p className="font-display text-5xl font-extrabold tracking-tight text-ink sm:text-6xl" aria-live="polite">
          {basic ? <Cedis value={basic} /> : "—"}
        </p>
        {basic > 0 && (
          <button
            type="button"
            onClick={() => onUse(basic)}
            className="press lift mt-4 inline-flex items-center gap-2 rounded-full bg-marigold px-5 py-3 text-sm font-bold text-forest"
          >
            <ArrowUp className="h-4 w-4" /> Put it in the calculator
          </button>
        )}
      </div>
    </div>
  );
}

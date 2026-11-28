import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import type { Slip } from "../../lib/akatua.js";
import { Cedis } from "../ui";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function PayrollPanel({ slip }: { slip: Slip }) {
  const [n, setN] = useState(10);
  const [y, m] = slip.pay.pay_date.split("-").map(Number);
  const due = `15 ${MONTHS[m % 12]}${m === 12 ? ` ${y + 1}` : ""}`;
  const tiles = [
    { label: "Payroll cost", value: slip.employer_cost * n, note: "gross pay plus 13% employer SSNIT", big: true },
    { label: "PAYE to GRA", value: slip.total_tax * n, note: `due by ${due}` },
    { label: "Tier 1 to SSNIT", value: slip.tier1 * n, note: "13.5% of basic" },
    { label: "Tier 2 to your trustee", value: slip.tier2 * n, note: "5% of basic" },
  ];
  const step = (d: number) => setN((v) => Math.max(1, Math.min(9999, v + d)));
  return (
    <div>
      <div className="flex flex-wrap items-center gap-4">
        <p className="font-medium text-ink">Staff on this payslip</p>
        <div className="flex items-center gap-1 rounded-full bg-well p-1">
          <button type="button" onClick={() => step(-1)} aria-label="One fewer" className="press grid h-10 w-10 place-items-center rounded-full bg-card text-ink shadow-sm">
            <Minus className="h-4 w-4" />
          </button>
          <input
            type="number"
            min={1}
            max={9999}
            value={n}
            aria-label="Number of staff"
            onChange={(e) => setN(Math.max(1, Math.min(9999, Number(e.target.value) || 1)))}
            className="tnum w-16 bg-transparent text-center font-display text-xl font-bold text-ink outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
          />
          <button type="button" onClick={() => step(1)} aria-label="One more" className="press grid h-10 w-10 place-items-center rounded-full bg-card text-ink shadow-sm">
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.label} className={t.big ? "rounded-3xl bg-forest p-5 text-on-forest" : "rounded-3xl bg-well p-5"}>
            <p className={t.big ? "text-sm text-on-forest/70" : "text-sm text-ink-2"}>{t.label}</p>
            <p className={t.big ? "mt-1 font-display text-2xl font-extrabold text-marigold" : "mt-1 font-display text-2xl font-extrabold text-ink"}>
              <Cedis value={t.value} />
            </p>
            <p className={t.big ? "mt-1 text-xs text-on-forest/60" : "mt-1 text-xs text-ink-3"}>{t.note}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

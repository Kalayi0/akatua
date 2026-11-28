import { ArrowRight, Sparkles } from "lucide-react";
import { useState } from "react";
import { parseCedis } from "../lib/akatua.js";
import { basicForNet, lastDayOf, type Inputs } from "../lib/pay";
import { Card, Money, SectionHeading } from "./ui";

export function Reverse({ inputs, onUse }: { inputs: Inputs; onUse: (basic: number) => void }) {
  const [text, setText] = useState("5,000");
  let target = 0;
  let bad = false;
  try {
    target = text.trim() ? parseCedis(text) : 0;
    if (target < 0 || target > 5_000_000_00) bad = true;
  } catch {
    bad = true;
  }
  const date = lastDayOf(inputs.month);
  let basic = 0;
  try {
    basic = !bad && target > 0 ? basicForNet(target, date) : 0;
  } catch {
    bad = true;
  }

  return (
    <section id="reverse" aria-labelledby="rev-title" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <SectionHeading id="rev-title" eyebrow="Negotiating a salary?" title="Start from what you want to take home.">
        Tell Akatua the take-home pay you need, and it works backwards to the basic salary to ask for.
      </SectionHeading>
      <Card className="relative overflow-hidden">
        <div
          className="pointer-events-none absolute -right-24 -bottom-24 h-72 w-72 rounded-full opacity-25 blur-3xl"
          style={{ background: "radial-gradient(circle, var(--gold), transparent 65%)" }}
          aria-hidden="true"
        />
        <div className="relative grid items-center gap-8 md:grid-cols-[1fr_auto_1fr]">
          <div>
            <label htmlFor="want" className="mb-1.5 block text-sm font-semibold text-ink">
              I want to take home, per month
            </label>
            <div className="flex items-center rounded-xl border border-line bg-sunk focus-within:border-gold focus-within:bg-surface">
              <span className="pl-3.5 text-sm font-medium text-faint">GH₵</span>
              <input
                id="want"
                inputMode="decimal"
                autoComplete="off"
                value={text}
                onChange={(e) => setText(e.target.value)}
                aria-invalid={bad}
                className="tabular w-full min-w-0 bg-transparent px-2.5 py-3 font-serif text-2xl font-semibold text-ink outline-none"
              />
            </div>
            {bad && <p className="mt-1.5 text-sm text-tax" role="alert">Type an amount like 5,000.</p>}
          </div>
          <ArrowRight className="mx-auto h-8 w-8 rotate-90 text-gold md:rotate-0" aria-hidden="true" />
          <div aria-live="polite">
            <p className="text-sm text-faint">Ask for a basic salary of</p>
            <p className="font-serif text-3xl font-semibold whitespace-nowrap text-ink sm:text-4xl">
              {basic ? <Money value={basic} symbol /> : "—"}
            </p>
            {basic > 0 && (
              <button
                type="button"
                onClick={() => onUse(basic)}
                className="mt-3 inline-flex items-center gap-2 rounded-xl bg-gold px-4 py-2.5 text-sm font-semibold text-navy transition-transform duration-300 hover:-translate-y-0.5"
              >
                <Sparkles className="h-4 w-4" /> Open this payslip
              </button>
            )}
          </div>
        </div>
        <p className="relative mt-5 text-sm text-faint">
          Assumes no allowances, bonus or overtime, for the month chosen above. Exact to the pesewa.
        </p>
      </Card>
    </section>
  );
}

import { useState } from "react";
import { parseCedis } from "../lib/akatua.js";
import { basicForNet, lastDayOf, type Inputs } from "../lib/pay";
import { Money, Section, inputClass, cx } from "./ui";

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
  let basic = 0;
  try {
    basic = !bad && target > 0 ? basicForNet(target, lastDayOf(inputs.month)) : 0;
  } catch {
    bad = true;
  }

  return (
    <Section
      id="reverse"
      n={3}
      title="Work backwards"
      lede="Negotiating a salary? Start from what you need to take home."
    >
      <p className="flex flex-wrap items-center gap-x-2 gap-y-3 text-lg text-ink">
        <label htmlFor="want">To take home</label>
        <span className="relative inline-block">
          <span className="num pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-faint">GH₵</span>
          <input
            id="want"
            inputMode="decimal"
            autoComplete="off"
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-invalid={bad}
            className={cx(inputClass, "w-40 pl-12", bad && "border-tax")}
          />
        </span>
        <span>a month, the basic salary needs to be</span>
        <strong aria-live="polite" className="text-xl">
          {basic ? <Money value={basic} symbol className="marked" /> : "—"}
        </strong>
      </p>
      {bad && <p className="mt-2 text-sm text-tax" role="alert">Use figures only, like 5,000.</p>}
      <p className="mt-4 text-sm text-faint">
        Assumes no allowances, bonus or overtime, for {inputs.month === "" ? "this month" : "the pay month chosen above"}.
        Exact to the pesewa.{" "}
        {basic > 0 && (
          <button type="button" onClick={() => onUse(basic)} className="text-soft underline underline-offset-4 hover:text-ink">
            Put this salary in the payslip
          </button>
        )}
      </p>
    </Section>
  );
}

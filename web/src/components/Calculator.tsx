import { useId, useState, type ReactNode } from "react";
import { parseCedis, type Slip } from "../lib/akatua.js";
import { cedisToSlider, formatCedis, monthName, sliderToCedis, type Inputs } from "../lib/pay";
import { Field, Money, cx, inputClass } from "./ui";

type AmountKey = "basic" | "allowances" | "bonus" | "bonusEarlier" | "overtime" | "tier3";

/** A cedi field that keeps what the person typed, and reports a value upward
 * only once it parses. */
function AmountField({
  label,
  hint,
  value,
  onChange,
  large = false,
}: {
  label: string;
  hint?: string;
  value: number;
  onChange: (pesewas: number) => void;
  large?: boolean;
}) {
  const id = useId();
  const [text, setText] = useState(value ? formatCedis(value) : "");
  const [error, setError] = useState("");
  const [lastValue, setLastValue] = useState(value);
  if (value !== lastValue) {
    setLastValue(value);
    let current: number | null = null;
    try {
      current = text.trim() ? parseCedis(text) : 0;
    } catch {
      current = null;
    }
    if (current !== value) setText(value ? formatCedis(value) : "");
  }

  return (
    <Field id={id} label={label} hint={error ? undefined : hint}>
      <div className="relative">
        <span className="num pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-faint">GH₵</span>
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0.00"
          value={text}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-e` : undefined}
          onChange={(e) => {
            const t = e.target.value;
            setText(t);
            if (!t.trim()) {
              setError("");
              setLastValue(0);
              onChange(0);
              return;
            }
            try {
              const v = parseCedis(t);
              if (v < 0) throw new Error();
              if (v > 10_000_000_00) {
                setError("That is more than this calculator handles.");
                return;
              }
              setError("");
              setLastValue(v);
              onChange(v);
            } catch {
              setError("Use figures only, like 2,500 or 2500.50.");
            }
          }}
          className={cx(inputClass, "w-full pl-12", large && "py-2.5 text-xl font-medium", error && "border-tax")}
        />
      </div>
      {error && (
        <p id={`${id}-e`} className="mt-1 text-xs text-tax" role="alert">
          {error}
        </p>
      )}
    </Field>
  );
}

function Check({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint: string }) {
  return (
    <label className="flex cursor-pointer gap-3 py-1">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-1 h-4 w-4 shrink-0 accent-[var(--ink)]"
      />
      <span className="text-sm">
        <span className="text-ink">{label}</span> <span className="text-faint">— {hint}</span>
      </span>
    </label>
  );
}

function Line({ label, note, children, bold = false }: { label: string; note?: string; children: ReactNode; bold?: boolean }) {
  return (
    <div className={cx("py-1.5", bold && "font-semibold")}>
      <div className="flex items-baseline">
        <span className="shrink-0 text-ink">{label}</span>
        <span className="leader" aria-hidden="true" />
        <span className="shrink-0 text-right text-ink">{children}</span>
      </div>
      {note && <p className="text-xs text-faint">{note}</p>}
    </div>
  );
}

function payslipText(slip: Slip): string {
  const p = slip.pay;
  const line = (label: string, amount: number, neg = false) =>
    `${label.padEnd(22)}${((neg && amount ? "-" : "") + formatCedis(amount)).padStart(14)}`;
  const out = [`Payslip, ${monthName(p.pay_date)}`, ""];
  out.push(line("Basic salary", p.basic));
  if (p.allowances) out.push(line("Allowances", p.allowances));
  if (p.bonus) out.push(line("Bonus", p.bonus));
  if (p.overtime) out.push(line("Overtime", p.overtime));
  out.push(line("Gross pay", slip.gross));
  out.push(line("SSNIT 5.5%", slip.ssnit_employee, true));
  if (p.tier3) out.push(line("Tier 3", p.tier3, true));
  out.push(line("PAYE", slip.paye, true));
  if (slip.bonus_tax) out.push(line("Tax on bonus", slip.bonus_tax, true));
  if (slip.overtime_tax) out.push(line("Tax on overtime", slip.overtime_tax, true));
  out.push(line("NET PAY", slip.net));
  out.push("", `Worked out with Akatua: ${location.origin}${location.pathname}`);
  return out.join("\n");
}

export function Calculator({
  inputs,
  set,
  slip,
  error,
}: {
  inputs: Inputs;
  set: (patch: Partial<Inputs>) => void;
  slip: Slip | null;
  error: string | null;
}) {
  const [more, setMore] = useState(!!(inputs.bonus || inputs.overtime || inputs.tier3 || inputs.junior || inputs.nonResident));
  const [copied, setCopied] = useState("");
  const sliderPos = cedisToSlider(inputs.basic / 100);
  const amount = (k: AmountKey) => (v: number) => set({ [k]: v } as Partial<Inputs>);

  const copy = async () => {
    if (!slip) return;
    try {
      await navigator.clipboard.writeText(payslipText(slip));
      setCopied("Copied — paste it into WhatsApp or an email.");
    } catch {
      setCopied("Copying was blocked by the browser.");
    }
    setTimeout(() => setCopied(""), 3500);
  };

  const deductions = slip ? slip.gross - slip.net : 0;
  const per100 = (v: number) => (slip && slip.gross ? (v / slip.gross) * 100 : 0);
  const parts = slip
    ? [
        { key: "keep", label: "you keep", value: slip.net, bar: "bg-keep", text: "text-keep" },
        { key: "paye", label: "PAYE", value: slip.paye, bar: "bg-tax", text: "text-tax" },
        { key: "flat", label: "tax on bonus and overtime", value: slip.bonus_tax + slip.overtime_tax, bar: "bg-other", text: "text-other" },
        { key: "ssnit", label: "SSNIT", value: slip.ssnit_employee, bar: "bg-pension", text: "text-pension" },
        { key: "tier3", label: "Tier 3", value: slip.pay.tier3, bar: "bg-pension/50", text: "text-pension" },
      ].filter((p) => p.value > 0)
    : [];

  return (
    <div id="payslip" className="grid gap-10 pb-14 lg:grid-cols-[340px_1fr] lg:gap-14">
      {/* The form */}
      <form className="space-y-5" onSubmit={(e) => e.preventDefault()} aria-label="Pay for the month">
        <div>
          <AmountField label="Basic salary (monthly)" value={inputs.basic} onChange={amount("basic")} large />
          <input
            type="range"
            min={0}
            max={1000}
            value={sliderPos}
            aria-label="Basic salary"
            aria-valuetext={`GH₵ ${formatCedis(inputs.basic)}`}
            onChange={(e) => set({ basic: sliderToCedis(Number(e.target.value)) * 100 })}
            className="slider mt-2"
            style={{ ["--fill" as string]: `${sliderPos / 10}%` }}
          />
          <div className="num flex justify-between text-xs text-faint">
            <span>300</span>
            <span>5,000</span>
            <span>100,000</span>
          </div>
        </div>
        <AmountField
          label="Allowances"
          hint="Taxable cash allowances: transport, rent, fuel and so on."
          value={inputs.allowances}
          onChange={amount("allowances")}
        />
        <Field id="month" label="Pay month" hint="Decides which GRA table applies.">
          <input
            id="month"
            type="month"
            value={inputs.month}
            min="2025-01"
            onChange={(e) => e.target.value && set({ month: e.target.value })}
            className={cx(inputClass, "w-full")}
          />
        </Field>

        <div className="border-t border-rule pt-3">
          <button
            type="button"
            onClick={() => setMore((m) => !m)}
            aria-expanded={more}
            className="text-sm text-soft underline underline-offset-4 hover:text-ink"
          >
            {more ? "Hide" : "Add"} bonus, overtime, Tier 3 or non-resident
          </button>
          {more && (
            <div className="mt-4 space-y-4">
              <AmountField label="Bonus this month" value={inputs.bonus} onChange={amount("bonus")} />
              <AmountField
                label="Bonus already paid this year"
                hint="The 5% bonus rate only covers 15% of a year's basic, in total."
                value={inputs.bonusEarlier}
                onChange={amount("bonusEarlier")}
              />
              <AmountField label="Overtime" value={inputs.overtime} onChange={amount("overtime")} />
              <AmountField label="Tier 3 contribution" hint="Relieved up to 16.5% of basic." value={inputs.tier3} onChange={amount("tier3")} />
              <div>
                <Check label="Junior staff" hint="overtime taxed at 5% or 10%" checked={inputs.junior} onChange={(v) => set({ junior: v })} />
                <Check label="Non-resident" hint="flat 25%" checked={inputs.nonResident} onChange={(v) => set({ nonResident: v })} />
              </div>
            </div>
          )}
        </div>
      </form>

      {/* The payslip */}
      <div aria-live="polite" className="min-w-0">
        {!slip ? (
          <p className="border border-dashed border-rule-strong p-6 text-soft">
            {error?.includes("table") || error?.includes("SSNIT")
              ? `There is no published table in this calculator for ${monthName(`${inputs.month}-01`)}. Choose another month.`
              : "Enter a basic salary to see the payslip."}
          </p>
        ) : (
          <>
            <div className="perforated print-hide" aria-hidden="true" />
            <article className="bg-sheet px-5 pt-5 pb-6 shadow-[0_1px_2px_rgb(0_0_0/0.06)] sm:px-8" aria-label="Payslip">
              <header className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-ink pb-2">
                <h3 className="num text-sm font-semibold tracking-[0.2em] text-ink">PAYSLIP</h3>
                <p className="num text-sm text-soft">
                  {monthName(slip.pay.pay_date).toUpperCase()}
                  {!slip.pay.resident && " · NON-RESIDENT"}
                </p>
              </header>

              <div className="grid gap-x-10 sm:grid-cols-2">
                <div className="pt-3">
                  <p className="num mb-1 text-xs tracking-widest text-faint">EARNINGS</p>
                  <Line label="Basic salary"><Money value={slip.pay.basic} /></Line>
                  {slip.pay.allowances > 0 && <Line label="Allowances"><Money value={slip.pay.allowances} /></Line>}
                  {slip.pay.bonus > 0 && <Line label="Bonus"><Money value={slip.pay.bonus} /></Line>}
                  {slip.pay.overtime > 0 && <Line label="Overtime"><Money value={slip.pay.overtime} /></Line>}
                  <div className="mt-1 border-t border-rule">
                    <Line label="Gross pay" bold><Money value={slip.gross} /></Line>
                  </div>
                </div>
                <div className="pt-3">
                  <p className="num mb-1 text-xs tracking-widest text-faint">DEDUCTIONS</p>
                  <Line label="SSNIT (5.5%)"><Money value={slip.ssnit_employee} /></Line>
                  {slip.pay.tier3 > 0 && <Line label="Tier 3"><Money value={slip.pay.tier3} /></Line>}
                  <Line
                    label="PAYE"
                    note={slip.pay.resident ? `on ${formatCedis(slip.chargeable)} chargeable` : `25% of ${formatCedis(slip.chargeable)}`}
                  >
                    <Money value={slip.paye} />
                  </Line>
                  {slip.bonus_tax > 0 && (
                    <Line label="Tax on bonus" note={slip.pay.resident ? "5% flat" : "20% flat"}><Money value={slip.bonus_tax} /></Line>
                  )}
                  {slip.overtime_tax > 0 && (
                    <Line label="Tax on overtime" note={slip.pay.resident ? "5%, then 10% past half of basic" : "20% flat"}>
                      <Money value={slip.overtime_tax} />
                    </Line>
                  )}
                  <div className="mt-1 border-t border-rule">
                    <Line label="Total deductions" bold><Money value={deductions} /></Line>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-baseline justify-between gap-2 border-y-2 border-ink py-3">
                <span className="num text-sm font-semibold tracking-[0.2em] text-ink">NET PAY</span>
                <span className="num text-3xl font-semibold text-ink sm:text-4xl">
                  <span className="marked">
                    <Money value={slip.net} symbol />
                  </span>
                </span>
              </div>

              <p className="num mt-3 text-xs leading-relaxed text-faint">
                Employer SSNIT 13%: {formatCedis(slip.ssnit_employer)} · Tier 1 to SSNIT: {formatCedis(slip.tier1)} · Tier 2:{" "}
                {formatCedis(slip.tier2)}
                {slip.table && <> · {slip.table.name}</>}
              </p>
            </article>

            <div className="print-hide mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
              <button type="button" onClick={copy} className="text-soft underline underline-offset-4 hover:text-ink">
                Copy as text
              </button>
              <button type="button" onClick={() => window.print()} className="text-soft underline underline-offset-4 hover:text-ink">
                Print
              </button>
              <span className="text-faint" role="status">{copied}</span>
            </div>

            {/* Where it goes */}
            <div className="print-hide mt-8">
              <p className="text-ink">
                Of every <span className="num">GH₵ 100</span> of gross pay,{" "}
                {parts.map((p, i) => (
                  <span key={p.key}>
                    <span className={cx("num font-medium", p.text)}>{per100(p.value).toFixed(2)}</span> {p.key === "keep" ? "is yours" : `goes to ${p.label}`}
                    {i < parts.length - 2 ? ", " : i === parts.length - 2 ? " and " : "."}
                  </span>
                ))}
              </p>
              <div className="mt-3 flex h-2.5 w-full gap-px overflow-hidden" role="img" aria-label="Share of gross pay by where it goes">
                {parts.map((p) => (
                  <div key={p.key} className={cx(p.bar, "transition-[width] duration-300 ease-out")} style={{ width: `${per100(p.value)}%` }} />
                ))}
              </div>
            </div>

            {(slip.lines.length > 0 || slip.warnings.length > 0) && (
              <ul className="print-hide mt-6 space-y-1.5 border-l-2 border-other pl-4 text-sm text-soft">
                {slip.lines.map((l) => (
                  <li key={l.label}>
                    {l.label}: <span className="num">GH₵ {formatCedis(l.amount)}</span>, {l.note}.
                  </li>
                ))}
                {slip.warnings.map((w) => (
                  <li key={w}>{w} Treat that figure as close, not certain.</li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  );
}

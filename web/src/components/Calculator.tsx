import { Check, ChevronDown, Copy, Share2, TriangleAlert } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { parseCedis, type Slip } from "../lib/akatua.js";
import {
  cedisToSlider,
  formatCedis,
  monthName,
  rates,
  sliderToCedis,
  type Inputs,
} from "../lib/pay";
import { Card, Money, Pill, SectionHeading, cx } from "./ui";

type AmountKey = "basic" | "allowances" | "bonus" | "bonusEarlier" | "overtime" | "tier3";

/** A cedi field that keeps what the person typed, and only reports a value
 * upward once it parses. */
function AmountField({
  label,
  hint,
  value,
  onChange,
  big = false,
}: {
  label: string;
  hint?: string;
  value: number;
  onChange: (pesewas: number) => void;
  big?: boolean;
}) {
  const id = useId();
  const [text, setText] = useState(value ? formatCedis(value) : "");
  const [error, setError] = useState("");
  const [lastValue, setLastValue] = useState(value);
  // Follow changes made elsewhere (the slider, "use this salary").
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
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ink">
        {label}
      </label>
      <div
        className={cx(
          "flex items-center rounded-xl border bg-sunk transition-all duration-200 focus-within:border-gold focus-within:bg-surface focus-within:shadow-[0_0_0_4px_color-mix(in_srgb,var(--gold)_18%,transparent)]",
          error ? "border-tax" : "border-line",
        )}
      >
        <span className="pl-3.5 text-sm font-medium text-faint">GH₵</span>
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0"
          value={text}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-e` : hint ? `${id}-h` : undefined}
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
                setError("That is more than Akatua handles.");
                return;
              }
              setError("");
              setLastValue(v);
              onChange(v);
            } catch {
              setError("Type an amount like 2,500 or 2500.50.");
            }
          }}
          className={cx(
            "tabular w-full min-w-0 bg-transparent px-2.5 py-3 text-ink outline-none placeholder:text-faint",
            big ? "font-serif text-2xl font-semibold" : "text-lg",
          )}
        />
      </div>
      {error ? (
        <p id={`${id}-e`} className="mt-1.5 text-sm text-tax" role="alert">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-h`} className="mt-1.5 text-sm text-faint">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

function Toggle({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  hint: string;
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl px-1 py-2">
      <span>
        <span className="block text-sm font-semibold text-ink">{label}</span>
        <span className="block text-sm text-faint">{hint}</span>
      </span>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input
          type="checkbox"
          role="switch"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="peer sr-only"
        />
        <span className="h-7 w-12 rounded-full bg-line transition-colors duration-300 peer-checked:bg-take peer-focus-visible:ring-4 peer-focus-visible:ring-gold/40" />
        <span className="absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow transition-transform duration-300 ease-[var(--ease-spring)] peer-checked:translate-x-5" />
      </span>
    </label>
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

function Row({
  label,
  note,
  children,
  strong = false,
  dot,
}: {
  label: string;
  note?: string;
  children: ReactNode;
  strong?: boolean;
  dot?: string;
}) {
  return (
    <div
      className={cx(
        "flex items-start justify-between gap-4 py-2.5",
        strong ? "border-t-2 border-ink/80 font-semibold" : "border-t border-line",
      )}
    >
      <div className="min-w-0">
        <span className="flex items-center gap-2 text-ink">
          {dot && <span className={cx("h-2 w-2 shrink-0 rounded-full", dot)} />}
          {label}
        </span>
        {note && <span className="block text-sm text-faint">{note}</span>}
      </div>
      <div className="shrink-0 text-right text-ink">{children}</div>
    </div>
  );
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
  const [more, setMore] = useState(
    !!(inputs.bonus || inputs.overtime || inputs.tier3 || inputs.junior || inputs.nonResident),
  );
  const [shared, setShared] = useState("");
  const sliderPos = cedisToSlider(inputs.basic / 100);
  const amount = (k: AmountKey) => (v: number) => set({ [k]: v } as Partial<Inputs>);

  const share = async () => {
    if (!slip) return;
    const text = payslipText(slip);
    try {
      if (navigator.share && matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ title: "My payslip", text });
        setShared("Shared.");
      } else {
        await navigator.clipboard.writeText(text);
        setShared("Copied. Paste it into WhatsApp or an email.");
      }
    } catch {
      setShared("");
    }
    setTimeout(() => setShared(""), 3500);
  };

  const parts = slip
    ? [
        { key: "take", label: "Take-home", value: slip.net, color: "bg-take" },
        { key: "paye", label: "PAYE", value: slip.paye, color: "bg-tax" },
        { key: "flat", label: "Bonus & overtime tax", value: slip.bonus_tax + slip.overtime_tax, color: "bg-flat" },
        { key: "ssnit", label: "SSNIT", value: slip.ssnit_employee, color: "bg-ssnit" },
        { key: "tier3", label: "Tier 3", value: slip.pay.tier3, color: "bg-tier3" },
      ].filter((p) => p.value > 0)
    : [];
  const pct = (v: number) => (slip && slip.gross ? (v / slip.gross) * 100 : 0);

  return (
    <section id="calculator" aria-labelledby="calc-title" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <SectionHeading id="calc-title" eyebrow="Calculator" title="Your payslip, as you type.">
        Start with the basic salary. Everything below updates as you type or drag.
      </SectionHeading>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,400px)_1fr] lg:items-start">
        {/* Inputs */}
        <Card className="lg:sticky lg:top-24">
          <div className="space-y-5">
            <AmountField label="Basic salary, per month" value={inputs.basic} onChange={amount("basic")} big />
            <div>
              <input
                type="range"
                min={0}
                max={1000}
                value={sliderPos}
                aria-label="Basic salary"
                aria-valuetext={`GH₵ ${formatCedis(inputs.basic)}`}
                onChange={(e) => set({ basic: sliderToCedis(Number(e.target.value)) * 100 })}
                className="slider"
                style={{ ["--fill" as string]: `${sliderPos / 10}%` }}
              />
              <div className="mt-1 flex justify-between text-xs text-faint">
                <span>GH₵ 300</span>
                <span>GH₵ 5,000</span>
                <span>GH₵ 100,000</span>
              </div>
            </div>
            <AmountField
              label="Taxable allowances"
              hint="Transport, rent, fuel and the like, paid in cash."
              value={inputs.allowances}
              onChange={amount("allowances")}
            />
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-ink" htmlFor="month">
                Month
              </label>
              <input
                id="month"
                type="month"
                value={inputs.month}
                min="2025-01"
                onChange={(e) => e.target.value && set({ month: e.target.value })}
                className="w-full rounded-xl border border-line bg-sunk px-3.5 py-3 text-ink outline-none focus:border-gold"
              />
            </div>

            <div className="border-t border-line pt-3">
              <button
                type="button"
                onClick={() => setMore((m) => !m)}
                aria-expanded={more}
                className="flex w-full items-center justify-between py-2 text-left text-sm font-semibold text-ink"
              >
                Bonus, overtime, Tier 3, non-resident
                <ChevronDown className={cx("h-5 w-5 text-faint transition-transform duration-300", more && "rotate-180")} />
              </button>
              <div
                className={cx(
                  "grid transition-all duration-500 ease-[var(--ease-out-soft)]",
                  more ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
                )}
              >
                <div className="min-h-0 overflow-hidden" inert={!more}>
                  <div className="space-y-4 pt-3">
                    <AmountField label="Bonus this month" value={inputs.bonus} onChange={amount("bonus")} />
                    <AmountField
                      label="Bonus already paid this year"
                      hint="Only 15% of a year's basic gets the 5% rate, across the year."
                      value={inputs.bonusEarlier}
                      onChange={amount("bonusEarlier")}
                    />
                    <AmountField label="Overtime" value={inputs.overtime} onChange={amount("overtime")} />
                    <AmountField
                      label="Tier 3, voluntary pension"
                      hint="Tax relief up to 16.5% of basic."
                      value={inputs.tier3}
                      onChange={amount("tier3")}
                    />
                    <Toggle
                      label="Junior staff"
                      hint="Overtime may be taxed at 5–10% instead."
                      checked={inputs.junior}
                      onChange={(v) => set({ junior: v })}
                    />
                    <Toggle
                      label="Non-resident"
                      hint="Taxed at a flat 25%."
                      checked={inputs.nonResident}
                      onChange={(v) => set({ nonResident: v })}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* Results */}
        <div className="space-y-6" aria-live="polite">
          {!slip ? (
            <Card reveal={false}>
              <p className="text-soft">
                {error?.includes("table") || error?.includes("SSNIT")
                  ? `Akatua has no published table for ${monthName(`${inputs.month}-01`)}. Pick another month.`
                  : "Type a basic salary to see the payslip."}
              </p>
            </Card>
          ) : (
            <>
              <div className="reveal is-in relative overflow-hidden rounded-2xl bg-navy p-6 text-white sm:p-8">
                <div className="weave pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
                <div className="relative">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm text-white/65">Take-home pay · {monthName(slip.pay.pay_date)}</p>
                    {slip.table && <Pill tone="gold">{slip.table.name.replace("Resident individuals, ", "")}</Pill>}
                  </div>
                  <p className="mt-2 font-serif text-4xl font-semibold whitespace-nowrap text-gold sm:text-5xl xl:text-6xl">
                    <Money value={slip.net} symbol />
                  </p>
                  <p className="mt-2 text-white/65">
                    That is <strong className="text-white">{pct(slip.net).toFixed(1)}%</strong> of{" "}
                    <Money value={slip.gross} symbol className="text-white" /> gross. Over a year:{" "}
                    <Money value={slip.net * 12} symbol className="text-white" />.
                  </p>

                  <p className="mt-7 mb-2 text-xs font-semibold tracking-[0.14em] text-white/55 uppercase">
                    Where every cedi goes
                  </p>
                  <div className="flex h-4 gap-0.5 overflow-hidden rounded-full bg-white/10" role="img" aria-label={parts.map((p) => `${p.label} ${pct(p.value).toFixed(1)}%`).join(", ")}>
                    {parts.map((p) => (
                      <div
                        key={p.key}
                        className={cx(p.color, "transition-[width] duration-700 ease-[var(--ease-out-soft)] first:rounded-l-full last:rounded-r-full")}
                        style={{ width: `${pct(p.value)}%` }}
                      />
                    ))}
                  </div>
                  <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
                    {parts.map((p) => (
                      <li key={p.key} className="text-sm">
                        <span className="flex items-center gap-1.5 text-white/60">
                          <span className={cx("h-2 w-2 rounded-full", p.color)} />
                          {p.label}
                        </span>
                        <span className="mt-0.5 block font-medium text-white">
                          <Money value={p.value} /> <span className="text-white/45">· {pct(p.value).toFixed(1)}%</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <Card>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <h3 className="font-serif text-xl font-semibold text-ink">Payslip</h3>
                  <span className="text-sm text-faint">
                    {monthName(slip.pay.pay_date)}
                    {!slip.pay.resident && " · non-resident"}
                  </span>
                </div>
                <div>
                  <Row label="Basic salary"><Money value={slip.pay.basic} /></Row>
                  {slip.pay.allowances > 0 && <Row label="Allowances"><Money value={slip.pay.allowances} /></Row>}
                  {slip.pay.bonus > 0 && <Row label="Bonus"><Money value={slip.pay.bonus} /></Row>}
                  {slip.pay.overtime > 0 && <Row label="Overtime"><Money value={slip.pay.overtime} /></Row>}
                  <Row label="Gross pay" strong><Money value={slip.gross} /></Row>
                  <Row label="SSNIT, employee 5.5%" dot="bg-ssnit">
                    <Money value={slip.ssnit_employee} sign="-" className="text-soft" />
                  </Row>
                  {slip.pay.tier3 > 0 && (
                    <Row label="Tier 3 contribution" dot="bg-tier3">
                      <Money value={slip.pay.tier3} sign="-" className="text-soft" />
                    </Row>
                  )}
                  <Row
                    label="PAYE"
                    dot="bg-tax"
                    note={
                      slip.pay.resident
                        ? `on GH₵ ${formatCedis(slip.chargeable)} chargeable income`
                        : `25% of GH₵ ${formatCedis(slip.chargeable)}`
                    }
                  >
                    <Money value={slip.paye} sign="-" className="text-soft" />
                  </Row>
                  {slip.bonus_tax > 0 && (
                    <Row label="Tax on bonus" dot="bg-flat" note={slip.pay.resident ? "5% flat" : "20% flat, non-resident"}>
                      <Money value={slip.bonus_tax} sign="-" className="text-soft" />
                    </Row>
                  )}
                  {slip.overtime_tax > 0 && (
                    <Row label="Tax on overtime" dot="bg-flat" note={slip.pay.resident ? "5% up to half of basic, 10% beyond" : "20% flat, non-resident"}>
                      <Money value={slip.overtime_tax} sign="-" className="text-soft" />
                    </Row>
                  )}
                  <Row label="Net pay" strong dot="bg-take"><Money value={slip.net} /></Row>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={share}
                    className="inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-paper transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg"
                  >
                    {shared ? <Check className="h-4 w-4" /> : matchMedia("(pointer: coarse)").matches ? <Share2 className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    {matchMedia("(pointer: coarse)").matches ? "Share payslip" : "Copy payslip"}
                  </button>
                  <span className="text-sm text-faint" role="status">{shared}</span>
                </div>
              </Card>

              {(slip.lines.length > 0 || slip.warnings.length > 0) && (
                <div className="space-y-2">
                  {slip.lines.map((l) => (
                    <p key={l.label} className="rounded-xl border border-line bg-surface px-4 py-3 text-sm text-soft">
                      <strong className="text-ink">{l.label}:</strong> GH₵ {formatCedis(l.amount)}, {l.note}.
                    </p>
                  ))}
                  {slip.warnings.map((w) => (
                    <p key={w} className="flex gap-2.5 rounded-xl border border-flat/30 bg-flat/8 px-4 py-3 text-sm text-ink">
                      <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-flat" />
                      <span>{w} {rates.insurable_caps.length > 0 && "Treat it as close, not certain."}</span>
                    </p>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}

import { ChevronDown } from "lucide-react";
import { useEffect, useState, type CSSProperties } from "react";
import type { Slip } from "../lib/akatua.js";
import { usePrefersReducedMotion, useScrollProgress } from "../lib/hooks";
import { cedisToSlider, formatCedis, monthName, sliderToCedis, type Inputs } from "../lib/pay";
import { AmountInput, Cedis, Percent, cx } from "./ui";

const QUICK = [1500, 3000, 5000, 10000, 25000];

// How far each letter of "everything." spins as it falls, in degrees.
const SPIN = [-28, 18, -12, 34, -40, 22, -16, 30, -24, 12, 48];

/** The word the page is about, coming apart one letter at a time as you
 * scroll away. Screen readers get the plain word. */
function FallingWord({ word }: { word: string }) {
  return (
    <span className="text-gold">
      <span className="sr-only">{word}</span>
      <span aria-hidden="true" className="inline-block whitespace-nowrap">
        {[...word].map((ch, i) => (
          <span key={i} className="fall" style={{ "--i": i, "--r": SPIN[i % SPIN.length] } as CSSProperties}>
            {ch}
          </span>
        ))}
      </span>
    </span>
  );
}

/** The where-it-goes bar. Segments move with transform only: each is the
 * full width, scaled down and slid along, so nothing reflows as you drag. */
function Breakdown({ slip }: { slip: Slip }) {
  const parts = [
    { key: "keep", label: "You keep", value: slip.net, color: "bg-keep" },
    { key: "paye", label: "PAYE", value: slip.paye, color: "bg-paye" },
    { key: "flat", label: "Bonus/overtime tax", value: slip.bonus_tax + slip.overtime_tax, color: "bg-flat" },
    { key: "ssnit", label: "SSNIT", value: slip.ssnit_employee, color: "bg-ssnit" },
    { key: "tier3", label: "Tier 3", value: slip.pay.tier3, color: "bg-tier3" },
  ];
  const total = slip.gross || 1;
  let offset = 0;
  return (
    <div>
      <div
        className="relative h-4 overflow-hidden rounded-full bg-well"
        role="img"
        aria-label={parts.filter((p) => p.value).map((p) => `${p.label} ${((p.value / total) * 100).toFixed(1)}%`).join(", ")}
      >
        {parts.map((p) => {
          const frac = p.value / total;
          const style = {
            transform: `translateX(${offset * 100}%) scaleX(${frac})`,
            transition: "transform 0.55s var(--ease-spring)",
          };
          offset += frac;
          return <div key={p.key} className={cx("absolute inset-y-0 left-0 w-full origin-left", p.color)} style={style} />;
        })}
      </div>
      <dl className="mt-4 grid grid-cols-3 gap-3">
        {parts
          .filter((p) => p.key === "keep" || p.key === "paye" || p.key === "ssnit" || p.value > 0)
          .slice(0, 3)
          .map((p) => (
            <div key={p.key}>
              <dt className="flex items-center gap-1.5 text-xs font-medium whitespace-nowrap text-ink-3">
                <span className={cx("h-2.5 w-2.5 rounded-full", p.color)} />
                {p.label}
              </dt>
              <dd className="mt-0.5 font-display text-base font-semibold text-ink sm:text-lg">
                <Cedis value={p.value} symbol={false} />
              </dd>
              <dd className="text-xs text-ink-3">
                <Percent value={(p.value / total) * 100} />
              </dd>
            </div>
          ))}
      </dl>
    </div>
  );
}

export function Hero({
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
  const reduced = usePrefersReducedMotion();
  const sectionRef = useScrollProgress<HTMLElement>("leave", !reduced);
  // On first visit the figure rolls up from zero, once.
  const [intro, setIntro] = useState(!reduced);
  useEffect(() => {
    const t = setTimeout(() => setIntro(false), 450);
    return () => clearTimeout(t);
  }, []);
  const [more, setMore] = useState(false);
  const pos = cedisToSlider(inputs.basic / 100);

  return (
    <section ref={sectionRef} id="top" className="relative overflow-hidden bg-night pb-16 sm:pb-24">
      {/* A big soft ring behind the card: flat shapes, no glow. */}
      <div aria-hidden="true" className="pointer-events-none absolute -right-40 -bottom-56 h-[640px] w-[640px] rounded-full border-[90px] border-on-night/[0.04]" />
      <div className="relative mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-10 px-4 pt-6 sm:px-6 sm:pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,500px)] lg:items-center lg:gap-14">
        <div className="stagger min-w-0 text-on-night">
          <p className="text-sm font-semibold">For pay from 1 September 2026 onwards</p>
          <h1 className="mt-3 font-display text-[2.9rem] leading-[0.95] font-extrabold tracking-[-0.035em] sm:text-7xl">
            Your salary,
            <br />
            minus <FallingWord word="everything." />
          </h1>
          <p className="mt-5 max-w-md text-lg text-on-night/75">
            PAYE on GRA's new bands and SSNIT at 5.5% of basic, worked out to the pesewa. Type your pay and see what
            actually lands in your account.
          </p>
          <p className="mt-6 flex flex-wrap gap-x-5 gap-y-1 text-sm font-medium text-on-night/65">
            <span>✓ Free</span>
            <span>✓ Nothing leaves your phone</span>
            <span>✓ Tested against 400 payslips</span>
          </p>
        </div>

        <div className="stagger min-w-0">
          <div className="rounded-[28px] bg-card p-5 shadow-[0_30px_60px_-30px_rgb(0_0_0/0.7)] sm:p-7">
            <AmountInput id="basic" label="Monthly basic salary" value={inputs.basic} onChange={(v) => set({ basic: v })} size="xl" />
            <input
              type="range"
              min={0}
              max={1000}
              value={pos}
              aria-label="Basic salary"
              aria-valuetext={`GH₵ ${formatCedis(inputs.basic)}`}
              onChange={(e) => set({ basic: sliderToCedis(Number(e.target.value)) * 100 })}
              className="slider mt-3"
              style={{ ["--fill" as string]: `${pos / 10}%` }}
            />
            <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
              {QUICK.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => set({ basic: c * 100 })}
                  className={cx(
                    "press tnum shrink-0 rounded-full border-2 px-3.5 py-1.5 text-sm font-semibold",
                    inputs.basic === c * 100 ? "border-ink bg-ink text-card" : "border-line text-ink-2 hover:border-ink-3",
                  )}
                >
                  {c.toLocaleString("en-GB")}
                </button>
              ))}
            </div>

            <div className="mt-6 border-t-2 border-dashed border-line pt-5" aria-live="polite">
              {slip ? (
                <>
                  <p className="text-sm font-medium text-ink-2">You take home</p>
                  <p className="font-display text-[2.75rem] leading-none font-extrabold tracking-[-0.03em] text-ink sm:text-6xl">
                    <Cedis value={intro ? 0 : slip.net} />
                  </p>
                  <p className="mt-2 text-sm text-ink-3">
                    a month in {monthName(slip.pay.pay_date)} · <Cedis value={slip.net * 12} className="font-medium text-ink-2" /> a year
                  </p>
                  <div className="mt-5">
                    <Breakdown slip={slip} />
                  </div>
                </>
              ) : (
                <p className="py-6 text-ink-2">
                  {error?.includes("table") || error?.includes("SSNIT")
                    ? `No published table for ${monthName(`${inputs.month}-01`)} yet. Pick another month below.`
                    : "Type your basic salary above."}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMore((m) => !m)}
              aria-expanded={more}
              className="press mt-5 flex w-full items-center justify-between rounded-2xl bg-well px-4 py-3 text-left text-sm font-semibold text-ink"
            >
              Allowances, bonus, overtime, month…
              <ChevronDown className={cx("h-5 w-5 transition-transform duration-500 ease-[var(--ease-spring)]", more && "rotate-180")} />
            </button>
            <div className={cx("grid transition-[grid-template-rows,opacity] duration-500 ease-[var(--ease-out-quint)]", more ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
              <div className="min-h-0 overflow-hidden" inert={!more}>
                <div className="grid gap-4 pt-4 sm:grid-cols-2">
                  <AmountInput label="Allowances" hint="Taxable cash: transport, rent, fuel…" value={inputs.allowances} onChange={(v) => set({ allowances: v })} />
                  <div>
                    <label htmlFor="month" className="mb-1.5 block text-sm font-medium text-ink-2">
                      Pay month
                    </label>
                    <input
                      id="month"
                      type="month"
                      value={inputs.month}
                      min="2025-01"
                      onChange={(e) => e.target.value && set({ month: e.target.value })}
                      className="w-full rounded-2xl border-2 border-transparent bg-well px-3.5 py-2 text-base font-medium text-ink outline-none focus:border-ink"
                    />
                    <p className="mt-1.5 text-xs text-ink-3">Decides which GRA table applies.</p>
                  </div>
                  <AmountInput label="Bonus this month" value={inputs.bonus} onChange={(v) => set({ bonus: v })} />
                  <AmountInput label="Bonus paid earlier this year" hint="5% rate covers 15% of a year's basic." value={inputs.bonusEarlier} onChange={(v) => set({ bonusEarlier: v })} />
                  <AmountInput label="Overtime" value={inputs.overtime} onChange={(v) => set({ overtime: v })} />
                  <AmountInput label="Tier 3 contribution" hint="Relieved up to 16.5% of basic." value={inputs.tier3} onChange={(v) => set({ tier3: v })} />
                  <label className="flex cursor-pointer items-center gap-3 rounded-2xl bg-well px-3.5 py-3 text-sm">
                    <input type="checkbox" checked={inputs.junior} onChange={(e) => set({ junior: e.target.checked })} className="h-5 w-5 accent-[var(--keep)]" />
                    <span><strong className="font-semibold text-ink">Junior staff</strong> <span className="text-ink-3">· 5–10% overtime</span></span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-3 rounded-2xl bg-well px-3.5 py-3 text-sm">
                    <input type="checkbox" checked={inputs.nonResident} onChange={(e) => set({ nonResident: e.target.checked })} className="h-5 w-5 accent-[var(--keep)]" />
                    <span><strong className="font-semibold text-ink">Non-resident</strong> <span className="text-ink-3">· flat 25%</span></span>
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

import { ChevronDown, MessageCircle } from "lucide-react";
import { useEffect, useState } from "react";
import type { Slip } from "../lib/akatua.js";
import { usePrefersReducedMotion } from "../lib/hooks";
import { RATES_CHECKED, cedisToSlider, formatCedis, monthName, run, sliderToCedis, type Inputs } from "../lib/pay";
import { AmountInput, Cedis, Percent, cx, useAmountText } from "./ui";

const QUICK = [1500, 3000, 5000, 10000, 25000];

/** The where-it-goes bar, on the dark field. Segments move with transform
 * only: each is the full width, scaled down and slid along, so nothing
 * reflows as you drag. Colours mean the same everywhere: green is what you
 * keep, red goes to GRA, gold to SSNIT. */
function Breakdown({ slip }: { slip: Slip }) {
  const parts = [
    { key: "keep", label: "You keep", value: slip.net, color: "bg-kente-green" },
    { key: "paye", label: "PAYE, to GRA", value: slip.paye, color: "bg-kente-red" },
    { key: "flat", label: "Bonus and overtime tax", value: slip.bonus_tax + slip.overtime_tax, color: "bg-kente-red/70" },
    { key: "ssnit", label: "SSNIT", value: slip.ssnit_employee, color: "bg-gold" },
    { key: "tier3", label: "Tier 3", value: slip.pay.tier3, color: "bg-gold/70" },
  ];
  const total = slip.gross || 1;
  let offset = 0;
  return (
    <div>
      <div
        className="relative h-3 overflow-hidden rounded-full bg-well"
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
      <dl className="mt-3 grid gap-1.5 text-sm">
        {parts
          .filter((p) => p.key !== "keep" && p.value > 0)
          .map((p) => (
            <div key={p.key} className="flex items-center justify-between gap-3">
              <dt className="flex items-center gap-2 text-ink-2">
                <span className={cx("h-2.5 w-2.5 rounded-full", p.color)} />
                {p.label}
              </dt>
              <dd className="tnum text-ink">
                <Cedis value={p.value} /> <span className="text-ink-3">· <Percent value={(p.value / total) * 100} /></span>
              </dd>
            </div>
          ))}
      </dl>
    </div>
  );
}

const OLD_TABLE_DATE = "2026-08-31";

/** How this payslip compares with the bands GRA used until 31 August 2026.
 * Only shown for pay months the new bands apply to. */
function SeptemberLine({ inputs, slip }: { inputs: Inputs; slip: Slip }) {
  if (inputs.month < "2026-09" || !slip.pay.resident) return null;
  const before = run(inputs, OLD_TABLE_DATE).slip;
  if (!before) return null;
  const d = slip.net - before.net;
  return (
    <p className="text-sm text-ink-2">
      {d === 0 ? (
        <>The same as under the bands before 1 September.</>
      ) : (
        <>
          <strong className={cx("font-semibold", d > 0 ? "text-keep" : "text-paye")}>
            GH₵{formatCedis(Math.abs(d))} {d > 0 ? "more" : "less"}
          </strong>{" "}
          a month than under the bands before 1 September.
        </>
      )}
    </p>
  );
}

function shareLink(slip: Slip): string {
  const allow = slip.pay.allowances;
  const page = `${location.origin}${location.pathname}?basic=${slip.pay.basic / 100}${allow ? `&allowances=${allow / 100}` : ""}`;
  const pay = `a basic salary of GH₵${formatCedis(slip.pay.basic)}${allow ? ` plus GH₵${formatCedis(allow)} in allowances` : ""}`;
  const text =
    `On ${pay} I take home GH₵${formatCedis(slip.net)} a month ` +
    `after PAYE and SSNIT (${monthName(slip.pay.pay_date)}). Work out yours: ${page}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

/** An amount typed straight onto the page: the salary as the headline, and
 * allowances just under it in a smaller size. */
function PageAmount({
  id,
  label,
  hint,
  value,
  onChange,
  size,
}: {
  id: string;
  label: string;
  hint?: string;
  value: number;
  onChange: (pesewas: number) => void;
  size: "lg" | "md";
}) {
  const { text, error, change } = useAmountText(value, onChange);
  const lg = size === "lg";
  return (
    <div>
      <label htmlFor={id} className="text-sm font-semibold text-ink-3">
        {label}
      </label>
      <div
        className={cx(
          "mt-1 flex items-baseline gap-2 border-dashed pb-1 transition-colors duration-200 focus-within:border-solid",
          lg ? "border-b-2" : "border-b",
          error ? "border-paye" : "border-line focus-within:border-ink",
        )}
      >
        <span className={cx("font-display font-extrabold text-ink-3", lg ? "text-xl sm:text-3xl" : "text-base sm:text-xl")}>GH₵</span>
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0"
          value={text}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-e` : hint ? `${id}-h` : undefined}
          onChange={(e) => change(e.target.value)}
          className={cx(
            "page-amount tnum w-full min-w-0 bg-transparent font-display leading-none font-extrabold tracking-[-0.03em] text-ink outline-none placeholder:text-ink-3/60",
            lg ? "text-[2.1rem] sm:text-6xl" : "text-2xl sm:text-4xl",
          )}
        />
      </div>
      {error ? (
        <p id={`${id}-e`} role="alert" className="mt-1.5 text-sm text-paye">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-h`} className="mt-1.5 text-xs text-ink-3">
            {hint}
          </p>
        )
      )}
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
  // On first visit the take-home figure rolls up from zero, once.
  const [intro, setIntro] = useState(!reduced);
  useEffect(() => {
    const t = setTimeout(() => setIntro(false), 450);
    return () => clearTimeout(t);
  }, []);
  const [more, setMore] = useState(false);
  const pos = cedisToSlider(inputs.basic / 100);

  return (
    <section id="top" className="bg-cream pb-14 text-ink sm:pb-20">
      <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-10 px-4 pt-4 sm:px-6 sm:pt-12 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-16">
        <div className="min-w-0">
          <PageAmount id="basic" size="lg" label="Your basic salary, a month" value={inputs.basic} onChange={(v) => set({ basic: v })} />
          <input
            type="range"
            min={0}
            max={1000}
            value={pos}
            aria-label="Basic salary"
            aria-valuetext={`GH₵${formatCedis(inputs.basic)}`}
            onChange={(e) => set({ basic: sliderToCedis(Number(e.target.value)) * 100 })}
            className="slider mt-4"
            style={{ ["--fill" as string]: `${pos / 10}%` }}
          />
          <div className="mt-2 grid grid-cols-5 gap-1.5">
            {QUICK.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => set({ basic: c * 100 })}
                className={cx(
                  "press tnum rounded-lg border py-1.5 text-[13px] font-semibold sm:text-sm",
                  inputs.basic === c * 100 ? "border-ink bg-ink text-cream" : "border-line text-ink-2 hover:border-ink-3",
                )}
              >
                {c.toLocaleString("en-GB")}
              </button>
            ))}
          </div>

          <div className="mt-6">
            <PageAmount
              id="allowances"
              size="md"
              label="Plus allowances, a month"
              hint="Transport, rent, fuel and other cash allowances. They are taxed like salary, but SSNIT is only on basic."
              value={inputs.allowances}
              onChange={(v) => set({ allowances: v })}
            />
          </div>

          <div className="mt-8 sm:mt-10" aria-live="polite">
            {slip ? (
              <>
                <p className="font-display text-[3.1rem] leading-none font-extrabold tracking-[-0.035em] text-keep sm:text-8xl">
                  <Cedis value={intro ? 0 : slip.net} />
                </p>
                <p className="mt-2 text-lg font-bold sm:text-2xl">in your account, every month</p>
                <p className="mt-2 text-sm text-ink-3">
                  {monthName(slip.pay.pay_date)} · <Cedis value={slip.net * 12} /> a year
                  {slip.gross !== slip.pay.basic && (
                    <>
                      {" "}
                      · from <Cedis value={slip.gross} /> gross
                    </>
                  )}
                </p>
              </>
            ) : (
              <p className="text-ink-2">
                {error?.includes("table") || error?.includes("SSNIT")
                  ? `No published table for ${monthName(`${inputs.month}-01`)} yet. Pick another month below.`
                  : "Type your basic salary above."}
              </p>
            )}
          </div>
        </div>

        <div className="min-w-0 space-y-5 lg:pt-7">
          {slip && (
            <>
              <Breakdown slip={slip} />
              <SeptemberLine inputs={inputs} slip={slip} />
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <a
                  href={shareLink(slip)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="press inline-flex items-center gap-2 rounded-lg bg-[#1f9d55] px-4 py-2.5 text-sm font-semibold text-white"
                >
                  <MessageCircle className="h-4 w-4" /> Share on WhatsApp
                </a>
                <p className="text-xs text-ink-3">
                  Rates checked against GRA and SSNIT on {RATES_CHECKED}.{" "}
                  <a href="#sources" className="underline underline-offset-2 hover:text-ink">
                    Sources
                  </a>
                </p>
              </div>
            </>
          )}

          <div>
            <button
              type="button"
              onClick={() => setMore((m) => !m)}
              aria-expanded={more}
              className="press flex w-full items-center justify-between rounded-lg border border-line px-4 py-3 text-left text-sm font-semibold text-ink hover:border-ink-3"
            >
              Bonus, overtime, Tier 3, pay month
              <ChevronDown className={cx("h-5 w-5 shrink-0 transition-transform duration-500 ease-[var(--ease-spring)]", more && "rotate-180")} />
            </button>
            <div className={cx("grid transition-[grid-template-rows,opacity] duration-500 ease-[var(--ease-out-quint)]", more ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
              <div className="min-h-0 overflow-hidden" inert={!more}>
                <div className="mt-3 grid gap-4 rounded-xl border border-line bg-card p-4 text-ink sm:grid-cols-2">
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
                      className="w-full rounded-xl border-2 border-transparent bg-well px-3.5 py-2 text-base font-medium text-ink outline-none focus:border-ink"
                    />
                    <p className="mt-1.5 text-xs text-ink-3">Decides which GRA table applies.</p>
                  </div>
                  <AmountInput label="Bonus this month" value={inputs.bonus} onChange={(v) => set({ bonus: v })} />
                  <AmountInput label="Bonus paid earlier this year" hint="5% rate covers 15% of a year's basic." value={inputs.bonusEarlier} onChange={(v) => set({ bonusEarlier: v })} />
                  <AmountInput label="Overtime" value={inputs.overtime} onChange={(v) => set({ overtime: v })} />
                  <AmountInput label="Tier 3 contribution" hint="Relieved up to 16.5% of basic." value={inputs.tier3} onChange={(v) => set({ tier3: v })} />
                  <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-well px-3.5 py-3 text-sm">
                    <input type="checkbox" checked={inputs.junior} onChange={(e) => set({ junior: e.target.checked })} className="h-5 w-5 accent-[var(--keep)]" />
                    <span><strong className="font-semibold text-ink">Junior staff</strong> <span className="text-ink-3">· 5–10% overtime</span></span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-well px-3.5 py-3 text-sm">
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

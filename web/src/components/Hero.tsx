import { ChevronDown, MessageCircle } from "lucide-react";
import { useEffect, useState } from "react";
import type { Slip } from "../lib/akatua.js";
import { usePrefersReducedMotion } from "../lib/hooks";
import { RATES_CHECKED, cedisToSlider, formatCedis, monthName, run, sliderToCedis, type Inputs } from "../lib/pay";
import { AmountInput, Cedis, Percent, cx } from "./ui";

const QUICK = [1500, 3000, 5000, 10000, 25000];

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

const OLD_TABLE_DATE = "2026-08-31";

/** How this payslip compares with the bands GRA used until 31 August 2026.
 * Only shown for pay months the new bands apply to. */
function SeptemberLine({ inputs, slip }: { inputs: Inputs; slip: Slip }) {
  if (inputs.month < "2026-09" || !slip.pay.resident) return null;
  const before = run(inputs, OLD_TABLE_DATE).slip;
  if (!before) return null;
  const d = slip.net - before.net;
  return (
    <p className="mt-4 rounded-xl bg-well px-3.5 py-2.5 text-sm text-ink-2">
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
  const page = `${location.origin}${location.pathname}?basic=${slip.pay.basic / 100}`;
  const text =
    `On a basic salary of GH₵${formatCedis(slip.pay.basic)} I take home GH₵${formatCedis(slip.net)} a month ` +
    `after PAYE and SSNIT (${monthName(slip.pay.pay_date)}). Work out yours: ${page}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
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
    <section id="top" className="bg-night pb-12 sm:pb-20">
      <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-6 px-4 pt-3 sm:px-6 sm:pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,480px)] lg:items-center lg:gap-14">
        <div className="min-w-0 text-on-night">
          {/* The headline is the answer, and it changes as you type. */}
          <h1 className="font-display font-extrabold tracking-[-0.03em] [--number-flow-mask-height:0.06em]" aria-live="polite">
            {slip ? (
              <>
                <span className="block text-[2.6rem] leading-none text-on-night/55 sm:text-7xl">
                  <Cedis value={slip.gross} />
                </span>
                <span className="mt-1 block text-lg font-bold tracking-normal text-on-night/55 sm:text-2xl">on paper</span>
                <span className="mt-5 block text-[2.6rem] leading-none text-gold sm:mt-7 sm:text-7xl">
                  <Cedis value={intro ? 0 : slip.net} />
                </span>
                <span className="mt-1 block text-lg font-bold tracking-normal sm:text-2xl">in your account, every month</span>
              </>
            ) : (
              <span className="text-[2.6rem] leading-none sm:text-7xl">What lands in your account</span>
            )}
          </h1>
          <p className="mt-4 max-w-md text-base text-on-night/85 sm:mt-6 sm:text-lg">
            {slip ? (
              <>
                After PAYE and SSNIT for {monthName(slip.pay.pay_date)}, <Cedis value={slip.net * 12} /> a year. Worked out to the pesewa,
                on your phone, from the GRA bands in force that month.
              </>
            ) : (
              <>PAYE and SSNIT for Ghana, worked out to the pesewa from the GRA bands in force that month.</>
            )}
          </p>
        </div>

        <div className="min-w-0">
          <div className="rounded-2xl bg-card p-4 shadow-[0_30px_60px_-30px_rgb(0_0_0/0.7)] sm:p-6">
            <AmountInput id="basic" label="Monthly basic salary" value={inputs.basic} onChange={(v) => set({ basic: v })} size="xl" />
            <input
              type="range"
              min={0}
              max={1000}
              value={pos}
              aria-label="Basic salary"
              aria-valuetext={`GH₵${formatCedis(inputs.basic)}`}
              onChange={(e) => set({ basic: sliderToCedis(Number(e.target.value)) * 100 })}
              className="slider mt-3"
              style={{ ["--fill" as string]: `${pos / 10}%` }}
            />
            <div className="mt-2 grid grid-cols-5 gap-1.5">
              {QUICK.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => set({ basic: c * 100 })}
                  className={cx(
                    "press tnum rounded-lg border-2 py-1.5 text-[13px] font-semibold sm:text-sm",
                    inputs.basic === c * 100 ? "border-ink bg-ink text-card" : "border-line text-ink-2 hover:border-ink-3",
                  )}
                >
                  {c.toLocaleString("en-GB")}
                </button>
              ))}
            </div>

            <div className="mt-5 border-t border-line pt-4">
              {slip ? (
                <>
                  <Breakdown slip={slip} />
                  <SeptemberLine inputs={inputs} slip={slip} />
                  <p className="mt-3 text-xs text-ink-3">
                    Rates checked against GRA and SSNIT on {RATES_CHECKED}.{" "}
                    <a href="#sources" className="underline underline-offset-2 hover:text-ink">
                      Sources
                    </a>
                  </p>
                  <a
                    href={shareLink(slip)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="press mt-4 inline-flex items-center gap-2 rounded-lg bg-[#1f9d55] px-4 py-2.5 text-sm font-semibold text-white"
                  >
                    <MessageCircle className="h-4 w-4" /> Share on WhatsApp
                  </a>
                </>
              ) : (
                <p className="py-4 text-ink-2">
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
              className="press mt-4 flex w-full items-center justify-between rounded-xl bg-well px-4 py-3 text-left text-sm font-semibold text-ink"
            >
              Allowances, bonus, overtime, Tier 3, pay month
              <ChevronDown className={cx("h-5 w-5 shrink-0 transition-transform duration-500 ease-[var(--ease-spring)]", more && "rotate-180")} />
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

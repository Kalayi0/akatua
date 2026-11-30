import NumberFlow from "@number-flow/react";
import { ArrowDown } from "lucide-react";
import { useState, type CSSProperties } from "react";
import type { Slip } from "../lib/akatua.js";
import { formatCedis } from "../lib/pay";
import { usePrefersReducedMotion, useScrollProgress } from "../lib/hooks";
import { Cedis, cx } from "./ui";

/** "Follow your cedi": the reader's pay as 100 coins, one for each pesewa of
 * every cedi they earn. As they scroll, SSNIT's coins turn gold and hop into
 * the SSNIT pile, the tax-free ones light up, GRA's turn red and hop into the
 * GRA pile, and the rest turn green: what they keep. The page never takes
 * over the scroll, and scrolling back runs it in reverse. Every coin moves by
 * transform and opacity, driven by one CSS variable, --p. */

// Where each step starts, as a share of the way through the section. The
// coins for a step move inside its window, so words and picture agree.
const STEP_AT = [0, 0.1, 0.32, 0.46, 0.76];

// The field is 19 cells wide and 10 tall: the SSNIT pile (3 columns), a gap,
// the 10 by 10 coins, a gap, and the GRA pile (4 columns).
const COLS = 19;
const ROWS = 10;
const GRID_LEFT = 4;
const PENSION_COLS = 3;
const TAX_LEFT = 15;
const TAX_COLS = 4;

/** Split 100 coins in proportion to the amounts, by largest remainder, so
 * they always add up to exactly 100. */
function hundredths(amounts: number[]): number[] {
  const total = amounts.reduce((a, b) => a + b, 0) || 1;
  const raw = amounts.map((a) => (a / total) * 100);
  const out = raw.map(Math.floor);
  const order = raw.map((r, i) => [r - Math.floor(r), i] as const).sort((a, b) => b[0] - a[0]);
  const short = 100 - out.reduce((a, b) => a + b, 0);
  for (let k = 0; k < short; k++) out[order[k][1]] += 1;
  return out;
}

const v = (s: number, l: number, extra: Record<string, number> = {}) =>
  ({ "--s": s, "--l": l, ...extra }) as CSSProperties;

type Kind = "pension" | "tax" | "keep";

export function Journey({ slip }: { slip: Slip }) {
  const reduced = usePrefersReducedMotion();
  const [step, setStep] = useState(0);
  const ref = useScrollProgress<HTMLElement>("through", !reduced, (p) => {
    let s = 0;
    for (let i = 0; i < STEP_AT.length; i++) if (p >= STEP_AT[i]) s = i;
    setStep(s); // React skips the render when the step has not changed
  });

  if (slip.gross <= 0) return null;
  const pay = slip.pay;
  const pensionAmount = slip.ssnit_employee + pay.tier3;
  const taxAmount = slip.paye + slip.bonus_tax + slip.overtime_tax;
  const [P, T, K] = hundredths([pensionAmount, taxAmount, slip.net]);

  const firstBand = slip.bands[0];
  const freeWidth = pay.resident && firstBand && firstBand.perMille === 0 ? (firstBand.upper ?? 0) : 0;
  const freeAmount = Math.min(freeWidth, slip.chargeable);
  const F = Math.min(K, Math.round((freeAmount / slip.gross) * 100));
  const rates = slip.bands.filter((b) => b.taxed > 0 && b.perMille > 0).map((b) => `${b.perMille / 10}%`);

  // Coins in reading order: pension first (top rows), then tax, then what
  // you keep, so the kept coins end as one block at the bottom.
  const coins: { kind: Kind; n: number; free: boolean }[] = [];
  for (let i = 0; i < 100; i++) {
    if (i < P) coins.push({ kind: "pension", n: i, free: false });
    else if (i < P + T) coins.push({ kind: "tax", n: i - P, free: false });
    else {
      const n = i - P - T;
      coins.push({ kind: "keep", n, free: n >= K - F });
    }
  }
  const pStep = Math.min(0.012, 0.12 / Math.max(P, 1));
  const tStep = Math.min(0.01, 0.18 / Math.max(T, 1));
  const kStep = Math.min(0.004, 0.12 / Math.max(K, 1));

  const steps = [
    {
      title: "Every cedi, as 100 pesewas",
      body: <>Your GH₵{formatCedis(slip.gross)} as 100 coins, one for each pesewa of every cedi you earn. Keep scrolling to share them out.</>,
      left: 100,
      month: slip.gross,
    },
    {
      title: `SSNIT takes ${P}`,
      body: (
        <>
          5.5% of your basic, GH₵{formatCedis(slip.ssnit_employee)}, goes to your pension first{pay.tier3 > 0 ? ", with your Tier 3" : ""}. It is
          yours later, just not this month.
        </>
      ),
      left: 100 - P,
      month: slip.gross - pensionAmount,
    },
    {
      title: freeWidth ? `${F} are never taxed` : "No tax-free slice",
      body: freeWidth ? (
        <>The first GH₵{formatCedis(freeWidth).replace(".00", "")} of what is left is tax-free, whatever you earn.</>
      ) : (
        <>Non-residents pay a flat rate from the first cedi.</>
      ),
      left: 100 - P,
      month: slip.gross - pensionAmount,
    },
    {
      title: `GRA takes ${T}`,
      body: (
        <>
          PAYE of GH₵{formatCedis(slip.paye)}: {rates.length ? rates.join(", ") : "25% flat"}, each charged only on the slice of your pay inside
          its band.
        </>
      ),
      left: K,
      month: slip.net,
    },
    {
      title: `You keep ${K}`,
      body: <>GH₵{formatCedis(slip.net)} lands in your account each month: {K} pesewas of every cedi you earn.</>,
      left: K,
      month: slip.net,
    },
  ];

  const field = (
    <div className="relative mx-auto w-full max-w-[620px]">
      {/* Pile labels, there from the start so every coin has somewhere to go */}
      <div className="relative mb-2 h-10 text-xs font-bold sm:text-sm">
        <div className="absolute left-0 whitespace-nowrap">
          <p className="text-gold">To SSNIT</p>
          <p className="sv jv-fade tnum font-semibold text-on-night/80" style={v(0.2, 0.08)}>
            GH₵{formatCedis(pensionAmount)}
          </p>
        </div>
        <div className="absolute right-0 text-right whitespace-nowrap">
          <p className="text-kente-red">To GRA</p>
          <p className="sv jv-fade tnum font-semibold text-on-night/80" style={v(0.62, 0.08)}>
            GH₵{formatCedis(taxAmount)}
          </p>
        </div>
      </div>

      <div className="relative w-full" style={{ aspectRatio: `${COLS} / ${ROWS}` }}>
        {/* The two piles' trays */}
        <div
          className="absolute inset-y-0 left-0 rounded-lg border border-dashed border-gold/40"
          style={{ width: `${(PENSION_COLS / COLS) * 100}%` }}
        />
        <div
          className="absolute inset-y-0 right-0 rounded-lg border border-dashed border-kente-red/50"
          style={{ width: `${(TAX_COLS / COLS) * 100}%` }}
        />

        {coins.map((c, i) => {
          const col = GRID_LEFT + (i % 10);
          const row = Math.floor(i / 10);
          let fly: CSSProperties | undefined;
          if (c.kind === "pension") {
            const tc = c.n % PENSION_COLS;
            const tr = ROWS - 1 - Math.floor(c.n / PENSION_COLS);
            fly = v(0.16 + c.n * pStep, 0.08, { "--dx": tc - col, "--dy": tr - row });
          } else if (c.kind === "tax") {
            const tc = TAX_LEFT + (c.n % TAX_COLS);
            const tr = ROWS - 1 - Math.floor(c.n / TAX_COLS);
            fly = v(0.54 + c.n * tStep, 0.08, { "--dx": tc - col, "--dy": tr - row });
          }
          return (
            <div
              key={i}
              className="absolute"
              style={{ left: `${(col / COLS) * 100}%`, top: `${(row / ROWS) * 100}%`, width: `${100 / COLS}%`, height: `${100 / ROWS}%` }}
            >
              <div className={cx("absolute inset-0", fly && "sv jv-hop")} style={fly}>
                <div className={cx("absolute inset-0", fly && "jv-arc")}>
                  <div className="coin absolute inset-[12%] rounded-full">
                    {c.kind === "pension" && <div className="sv jv-fade absolute inset-0 rounded-full bg-gold" style={v(0.1 + c.n * 0.003, 0.04)} />}
                    {c.kind === "tax" && <div className="sv jv-fade absolute inset-0 rounded-full bg-kente-red" style={v(0.46 + c.n * 0.003, 0.05)} />}
                    {c.kind === "keep" && (
                      <div
                        className="sv jv-fade absolute inset-0 rounded-full bg-kente-green"
                        style={c.free ? v(0.32 + (c.n - (K - F)) * 0.004, 0.05) : v(0.76 + c.n * kStep, 0.05)}
                      />
                    )}
                    <span className="absolute inset-0 hidden place-items-center font-display text-[11px] font-extrabold text-black/25 sm:grid">₵</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  const skip = (className: string) => (
    <button
      type="button"
      onClick={() => document.getElementById("tools")?.scrollIntoView({ behavior: "smooth" })}
      className={cx(
        "press mt-5 items-center gap-2 rounded-lg border border-on-night/25 px-3 py-1.5 text-sm font-medium text-on-night/80 hover:bg-on-night/10",
        className,
      )}
    >
      <ArrowDown className="h-4 w-4" /> Skip to the payslip
    </button>
  );

  if (reduced) {
    return (
      <section className="bg-night px-4 py-16 text-on-night sm:px-6" aria-label="Where your pay goes" style={{ "--p": 1 } as CSSProperties}>
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-2 lg:items-center">
          <ol className="space-y-6">
            {steps.map((s) => (
              <li key={s.title}>
                <h3 className="font-display text-2xl font-bold">{s.title}</h3>
                <p className="mt-1 text-on-night/70">{s.body}</p>
              </li>
            ))}
          </ol>
          {field}
        </div>
      </section>
    );
  }

  return (
    <section ref={ref} className="relative h-[400vh] bg-night text-on-night" aria-label="Where your pay goes">
      <div className="sticky top-0 flex h-[100svh] items-center overflow-hidden">
        <div className="mx-auto grid w-full max-w-6xl grid-cols-[minmax(0,1fr)] gap-6 px-4 py-6 sm:px-6 lg:grid-cols-2 lg:items-center lg:gap-16 lg:py-16">
          <div className="min-w-0">
            <p className="tnum text-sm font-semibold text-on-night/50">
              {step + 1} of {steps.length}
            </p>
            <div className="relative mt-2 min-h-[8.5rem] sm:min-h-[11rem]" aria-live="polite">
              {steps.map((s, i) => (
                <div
                  key={s.title}
                  aria-hidden={i !== step}
                  className={cx(
                    "absolute inset-x-0 top-0 transition-[opacity,transform] duration-500 ease-[var(--ease-out-quint)]",
                    i === step ? "opacity-100" : i < step ? "-translate-y-6 opacity-0" : "translate-y-6 opacity-0",
                  )}
                >
                  <h2 className="font-display text-[2.1rem] leading-[0.95] font-extrabold tracking-[-0.03em] sm:text-6xl">{s.title}</h2>
                  <p className="mt-3 max-w-md text-base text-on-night/75 sm:text-lg">{s.body}</p>
                </div>
              ))}
            </div>
            <div className="mt-3 sm:mt-6">
              <p className="text-sm font-medium text-on-night/60">Left with you, of every cedi</p>
              <p className="font-display text-4xl leading-none font-extrabold tracking-[-0.03em] text-kente-green sm:text-6xl">
                <NumberFlow value={steps[step].left} className="tnum" /> <span className="text-2xl sm:text-3xl">pesewas</span>
              </p>
              <p className="mt-2 text-sm text-on-night/60">
                <Cedis value={steps[step].month} /> a month
              </p>
            </div>
            {skip("hidden lg:inline-flex")}
          </div>
          <div className="min-w-0">
            {field}
            {skip("inline-flex lg:hidden")}
          </div>
        </div>
      </div>
    </section>
  );
}

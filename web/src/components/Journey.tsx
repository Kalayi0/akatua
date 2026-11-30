import { ArrowDown } from "lucide-react";
import { useState, type CSSProperties } from "react";
import type { Slip } from "../lib/akatua.js";
import { formatCedis } from "../lib/pay";
import { usePrefersReducedMotion, useScrollProgress } from "../lib/hooks";
import { Cedis, cx } from "./ui";

/** "Follow your cedi": the reader's own pay as a stack of cash, taken apart as
 * they scroll. The page never takes over the scroll; scrolling back runs it
 * in reverse. Every movement is a transform or opacity driven by one CSS
 * variable, --p, so nothing re-renders while you scroll except the step. */

// Where each step starts, as a share of the way through the section.
const STEP_AT = [0, 0.14, 0.32, 0.48, 0.74];

type Kind = "ssnit" | "tier3" | "free" | "band" | "flat";
interface Slab {
  key: string;
  kind: Kind;
  label: string;
  amount: number; // pesewas
  tax: number; // pesewas, may be fractional
}

function slabsFor(slip: Slip): Slab[] {
  const p = slip.pay;
  const slabs: Slab[] = [];
  slabs.push({ key: "ssnit", kind: "ssnit", label: "SSNIT", amount: slip.ssnit_employee, tax: 0 });
  if (p.tier3 > 0) slabs.push({ key: "tier3", kind: "tier3", label: "Tier 3", amount: p.tier3, tax: 0 });

  const bands = slip.bands.filter((b) => b.taxed > 0);
  let inBands = 0;
  const bandSlabs: Slab[] = [];
  if (bands.length) {
    for (const b of bands) {
      inBands += b.taxed;
      bandSlabs.push({
        key: `b${b.lower}`,
        kind: b.perMille === 0 ? "free" : "band",
        label: b.perMille === 0 ? "Tax-free" : `${b.perMille / 10}%`,
        amount: b.taxed,
        tax: (b.taxed * b.perMille) / 1000,
      });
    }
  } else if (slip.chargeable > 0) {
    inBands = slip.chargeable;
    bandSlabs.push({ key: "flat25", kind: "band", label: "25% flat", amount: slip.chargeable, tax: slip.paye });
  }
  // Whatever is left (bonus and overtime taxed on their own) sits on top.
  const rest = slip.gross - slip.ssnit_employee - p.tier3 - inBands;
  if (rest > 0) {
    slabs.push({ key: "flat", kind: "flat", label: "Bonus & overtime", amount: rest, tax: slip.bonus_tax + slip.overtime_tax });
  }
  // Highest band on top, the tax-free slice at the bottom, like a pile of notes.
  return [...slabs, ...bandSlabs.reverse()];
}

const v = (s: number, l: number) => ({ "--s": s, "--l": l }) as CSSProperties;

export function Journey({ slip }: { slip: Slip }) {
  const reduced = usePrefersReducedMotion();
  const [step, setStep] = useState(0);
  const ref = useScrollProgress<HTMLElement>("through", !reduced, (p) => {
    let s = 0;
    for (let i = 0; i < STEP_AT.length; i++) if (p >= STEP_AT[i]) s = i;
    setStep(s); // React skips the render when the step has not changed
  });

  const p = slip.pay;
  const slabs = slabsFor(slip);
  const firstBand = slip.bands[0];
  const freeWidth = firstBand && firstBand.perMille === 0 ? firstBand.upper : null;
  const rates = slip.bands.filter((b) => b.taxed > 0 && b.perMille > 0).map((b) => `${b.perMille / 10}%`);
  const afterSsnit = slip.gross - slip.ssnit_employee - p.tier3;
  const perCedi = slip.gross ? Math.round((slip.net / slip.gross) * 100) : 0;
  const taxed = slabs.filter((s) => s.tax > 0);

  const steps = [
    {
      title: "Follow your cedi",
      body: <>This stack is your GH₵{formatCedis(slip.gross)}. Keep scrolling and watch it get shared out.</>,
      label: "Your pay",
      value: slip.gross,
    },
    {
      title: "SSNIT comes off first",
      body: (
        <>
          5.5% of your basic, GH₵{formatCedis(slip.ssnit_employee)}, comes off before any tax is worked out.
          {p.tier3 > 0 && " So does your Tier 3."} It is your pension, not a tax.
        </>
      ),
      label: "After SSNIT",
      value: afterSsnit,
    },
    {
      title: freeWidth ? `The first GH₵${formatCedis(freeWidth).replace(".00", "")} is tax-free` : "No tax-free slice",
      body: freeWidth ? (
        <>GRA charges nothing on the first slice of what is left. That part is yours whatever you earn.</>
      ) : (
        <>Non-residents pay a flat rate from the first cedi, with no tax-free slice.</>
      ),
      label: "Still yours",
      value: afterSsnit,
    },
    {
      title: "Then each band bites harder",
      body: (
        <>
          {rates.length > 1 ? `${rates.join(", ")}` : rates[0] ?? "25%"}, each rate charged only on the part of your pay
          inside its band. PAYE comes to GH₵{formatCedis(slip.paye)}.
        </>
      ),
      label: "After PAYE",
      value: slip.net,
    },
    {
      title: "What reaches your account",
      body: (
        <>
          GH₵{formatCedis(slip.net)} a month: {perCedi} pesewas of every cedi you earn. The gaps are what went to
          SSNIT and GRA.
        </>
      ),
      label: "In your account",
      value: slip.net,
    },
  ];

  const stack = (
    <div className="relative mx-auto h-full w-full max-w-[360px]">
      {/* Where the money goes, revealed as it flies off. */}
      <span className="sv jv-fade absolute top-1/2 -left-1 z-10 -translate-x-full text-xs font-bold text-gold sm:text-sm" style={v(0.74, 0.05)}>
        ← SSNIT
      </span>
      <span className="sv jv-fade absolute top-1/2 -right-1 z-10 translate-x-full text-xs font-bold text-kente-red sm:text-sm" style={v(0.74, 0.05)}>
        GRA →
      </span>
      <div className="flex h-full flex-col gap-1.5">
        {slabs.map((s) => {
          const taxIndex = taxed.indexOf(s);
          const share = slip.gross ? s.amount / slip.gross : 0;
          const showLabel = share > 0.045;
          const fly = s.kind === "ssnit" || s.kind === "tier3";
          return (
            <div key={s.key} className="relative min-h-[10px]" style={{ flexGrow: s.amount, flexBasis: 0 }}>
              <div className={cx("absolute inset-0", fly && "sv jv-fly-left")} style={fly ? v(0.76, 0.12) : undefined}>
                {/* The note itself */}
                <div className="absolute inset-0 rounded-md bg-on-night/12 ring-1 ring-on-night/15 ring-inset" />
                {fly && <div className="sv jv-fill absolute inset-0 origin-left rounded-md bg-gold" style={v(0.14, 0.12)} />}
                {s.kind === "free" && <div className="sv jv-fade absolute inset-0 rounded-md bg-kente-green" style={v(0.32, 0.1)} />}
                {(s.kind === "band" || s.kind === "flat") && (
                  // Only the part you keep turns green; where the tax was stays a gap.
                  <div
                    className="sv jv-fade absolute inset-y-0 left-0 rounded-md bg-kente-green"
                    style={{ ...v(0.8, 0.08), right: `${Math.max(3, (s.tax / s.amount) * 100)}%` }}
                  />
                )}
                {s.tax > 0 && (
                  <div
                    className="absolute inset-y-0 right-0"
                    style={{ width: `${Math.max(3, (s.tax / s.amount) * 100)}%` }}
                  >
                    <div className="sv jv-fly-right absolute inset-0" style={v(0.76 + taxIndex * 0.02, 0.12)}>
                      <div
                        className="sv jv-fill-r absolute inset-0 origin-right rounded-md bg-kente-red"
                        style={v(s.kind === "flat" ? 0.64 : 0.48 + taxIndex * 0.035, 0.08)}
                      />
                    </div>
                  </div>
                )}
                {showLabel ? (
                  <span className={cx("absolute inset-y-0 left-3 flex items-center text-xs font-semibold whitespace-nowrap sm:text-sm", fly ? "" : "text-on-night")}>
                    <span className={cx(fly && "sv jv-ink")} style={fly ? v(0.14, 0.06) : undefined}>
                      {s.label} · {formatCedis(s.amount).replace(/\.00$/, "")}
                    </span>
                  </span>
                ) : (
                  // Too thin to write on: label it just outside, on the left.
                  <span className="absolute top-1/2 right-full mr-2 -translate-y-1/2 text-[11px] font-semibold whitespace-nowrap text-on-night/60">
                    {s.label} · {formatCedis(s.amount).replace(/\.00$/, "")}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  const counter = (
    <div className="mt-5 sm:mt-8">
      <p className="text-sm font-medium text-on-night/60">{steps[step].label}</p>
      <p className="font-display text-4xl leading-none font-extrabold tracking-[-0.03em] text-gold sm:text-6xl">
        <Cedis value={steps[step].value} />
      </p>
    </div>
  );

  if (reduced) {
    return (
      <section className="bg-night px-4 py-16 text-on-night sm:px-6" aria-label="Where your pay goes" style={{ "--p": 0.72 } as CSSProperties}>
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-2">
          <ol className="space-y-6">
            {steps.map((s) => (
              <li key={s.title}>
                <h3 className="font-display text-2xl font-bold">{s.title}</h3>
                <p className="mt-1 text-on-night/70">{s.body}</p>
              </li>
            ))}
          </ol>
          <div className="h-[420px]">{stack}</div>
        </div>
      </section>
    );
  }

  return (
    <section ref={ref} className="relative h-[400vh] bg-night text-on-night" aria-label="Where your pay goes">
      <div className="sticky top-0 flex h-[100svh] items-center overflow-hidden">
        <div className="mx-auto grid h-full w-full max-w-6xl grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)] gap-6 px-4 py-8 sm:px-6 lg:grid-cols-2 lg:grid-rows-1 lg:items-center lg:gap-16 lg:py-16">
          <div className="min-w-0">
            {/* Progress: one tick per step */}
            <div className="flex gap-1.5" aria-hidden="true">
              {steps.map((s, i) => (
                <span key={s.title} className={cx("h-1.5 rounded-full transition-all duration-500", i <= step ? "w-8 bg-gold" : "w-4 bg-on-night/20")} />
              ))}
            </div>
            <div className="relative mt-5 min-h-[9.5rem] sm:min-h-[12rem]" aria-live="polite">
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
                  <p className="mt-3 max-w-md text-base text-on-night/70 sm:text-lg">{s.body}</p>
                </div>
              ))}
            </div>
            {counter}
            <button
              type="button"
              onClick={() => document.getElementById("tools")?.scrollIntoView({ behavior: "smooth" })}
              className="press mt-5 inline-flex items-center gap-2 rounded-lg border border-on-night/25 px-3 py-1.5 text-sm font-medium text-on-night/80 hover:bg-on-night/10"
            >
              <ArrowDown className="h-4 w-4" /> Skip to the payslip
            </button>
          </div>
          <div className="h-full min-h-0 px-16 lg:h-[64vh]">{stack}</div>
        </div>
      </div>
    </section>
  );
}

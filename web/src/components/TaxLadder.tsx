import type { Slip } from "../lib/akatua.js";
import { formatCedis, rates, lastDayOf, thisMonth } from "../lib/pay";
import { residentTableFor } from "../lib/akatua.js";
import { useAnimatedNumber } from "../lib/hooks";
import { Card, SectionHeading, cx } from "./ui";

const short = (pesewas: number) => {
  const c = pesewas / 100;
  return c >= 1000 ? `${(c / 1000).toLocaleString("en-GB", { maximumFractionDigits: 1 })}k` : c.toLocaleString("en-GB");
};

function Ring({ value }: { value: number }) {
  // value: effective rate in percent, 0–35
  const shown = useAnimatedNumber(value * 100) / 100;
  const r = 52;
  const c = 2 * Math.PI * r;
  const frac = Math.min(shown / 35, 1);
  return (
    <div className="relative h-36 w-36 shrink-0">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r={r} fill="none" stroke="var(--sunk)" strokeWidth="10" />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke="var(--tax)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={`${c * frac} ${c}`}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <p className="tabular font-serif text-3xl font-semibold text-ink">{shown.toFixed(1)}%</p>
          <p className="text-xs text-faint">of chargeable</p>
        </div>
      </div>
    </div>
  );
}

export function TaxLadder({ slip }: { slip: Slip | null }) {
  const table = slip?.table ?? residentTableFor(rates, lastDayOf(thisMonth()));
  const charges = slip?.bands ?? [];
  const marginal = charges.length ? charges.length - 1 : -1;
  const effective = slip && slip.chargeable && slip.pay.resident ? (slip.paye / slip.chargeable) * 100 : 0;
  const maxRate = Math.max(...table.bands.map((b) => b.per_mille));
  let lower = 0;

  return (
    <section id="ladder" aria-labelledby="ladder-title" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <SectionHeading id="ladder-title" eyebrow="How PAYE works" title="A ladder, not a single rate.">
        Your income is cut into slices and each slice is taxed at its own rate. Earning more never
        lowers your take-home pay: only the cedis above a step pay the higher rate.
      </SectionHeading>

      <Card>
        {!slip?.pay.resident && slip && (
          <p className="mb-4 rounded-xl bg-sunk px-4 py-3 text-sm text-soft">
            Non-residents pay a flat 25% instead, so the ladder below does not apply to this payslip.
          </p>
        )}
        <div className="flex flex-col gap-8 md:flex-row md:items-end">
          <div className="flex-1">
            <div className="flex h-56 items-end gap-1.5 sm:gap-3" role="img" aria-label="Tax bands, filled up to this salary">
              {table.bands.map((b, i) => {
                const charge = charges[i];
                const taxed = charge?.taxed ?? 0;
                const fill = b.width === null ? Math.min(taxed / 5_000_000, 1) : taxed / b.width;
                const height = 14 + (b.per_mille / maxRate) * 86;
                const upper = b.width === null ? null : lower + b.width;
                const label = upper === null ? `${short(lower)}+` : short(upper);
                lower = upper ?? lower;
                const here = i === marginal;
                return (
                  <div key={i} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end">
                    <span className={cx("mb-1.5 text-xs font-semibold sm:text-sm", here ? "text-tax" : "text-soft")}>
                      {b.per_mille / 10}%
                    </span>
                    <div
                      className={cx(
                        "relative w-full overflow-hidden rounded-t-lg bg-sunk ring-1 ring-line transition-all duration-500",
                        here && "ring-2 ring-tax animate-pulse-ring",
                      )}
                      style={{ height: `${height}%` }}
                    >
                      <div
                        className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-tax to-[color-mix(in_srgb,var(--tax)_60%,var(--gold))] transition-[height] duration-700 ease-[var(--ease-out-soft)]"
                        style={{ height: `${fill * 100}%` }}
                      />
                    </div>
                    <span className="tabular mt-2 text-[11px] text-faint sm:text-xs">{label}</span>
                  </div>
                );
              })}
            </div>
            <p className="mt-3 text-center text-xs text-faint">Monthly chargeable income, GH₵ · {table.name}</p>
          </div>

          <div className="flex items-center gap-5 md:w-72 md:flex-col md:items-start">
            <Ring value={effective} />
            <div className="text-sm text-soft">
              {slip && marginal >= 0 ? (
                <>
                  <p>
                    Your next cedi is taxed at{" "}
                    <strong className="text-tax">{table.bands[marginal].per_mille / 10}%</strong>, but on
                    average you pay <strong className="text-ink">{effective.toFixed(1)}%</strong>.
                  </p>
                  <p className="mt-2">
                    PAYE of GH₵ {formatCedis(slip.paye)} on GH₵ {formatCedis(slip.chargeable)}, summed exactly and rounded once.
                  </p>
                </>
              ) : (
                <p>Type a salary above and watch the steps fill.</p>
              )}
            </div>
          </div>
        </div>
      </Card>
    </section>
  );
}

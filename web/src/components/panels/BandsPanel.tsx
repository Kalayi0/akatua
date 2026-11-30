import type { Slip } from "../../lib/akatua.js";
import { formatCedis } from "../../lib/pay";
import { Cedis, Percent, cx } from "../ui";

const short = (p: number) => {
  const c = p / 100;
  return c >= 1000 ? `${(c / 1000).toLocaleString("en-GB", { maximumFractionDigits: 1 })}k` : c.toLocaleString("en-GB");
};

export function BandsPanel({ slip }: { slip: Slip }) {
  if (!slip.pay.resident || !slip.table) {
    return <p className="text-ink-2">Non-residents pay a flat 25% on chargeable income, so there are no bands to climb.</p>;
  }
  const bands = slip.table.bands;
  const top = slip.bands.length - 1;
  const max = Math.max(...bands.map((b) => b.per_mille));
  const effective = slip.chargeable ? (slip.paye / slip.chargeable) * 100 : 0;
  let lower = 0;

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_260px] lg:items-end">
      <div>
        <div className="flex h-64 items-end gap-1.5 sm:gap-3" role="img" aria-label="PAYE bands as steps, each filled by the income that falls in it">
          {bands.map((b, i) => {
            const taxed = slip.bands[i]?.taxed ?? 0;
            const fill = b.width === null ? (taxed ? Math.min(0.25 + taxed / 10_000_000, 1) : 0) : taxed / b.width;
            const upper = b.width === null ? null : lower + b.width;
            const label = upper === null ? `${short(lower)}+` : short(upper);
            lower = upper ?? lower;
            const here = i === top;
            return (
              <div key={i} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end">
                <span className={cx("mb-2 font-display text-sm font-bold transition-colors sm:text-base", here ? "text-paye" : taxed ? "text-ink" : "text-ink-3")}>
                  {b.per_mille / 10}%
                </span>
                <div
                  className={cx("relative w-full overflow-hidden rounded-t-xl bg-well transition-shadow duration-300", here && "shadow-[0_0_0_3px_var(--paye)]")}
                  style={{ height: `${12 + (b.per_mille / max) * 88}%` }}
                >
                  <div
                    className={cx("absolute inset-0 origin-bottom", b.per_mille === 0 ? "bg-keep" : "bg-paye")}
                    style={{
                      transform: `scaleY(${fill})`,
                      transition: `transform 0.5s var(--ease-spring) ${i * 40}ms`,
                    }}
                  />
                </div>
                <span className="tnum mt-2 text-[11px] text-ink-3 sm:text-xs">{label}</span>
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-ink-3">Monthly chargeable income, GH₵ · {slip.table.name}</p>
      </div>
      <div className="space-y-5">
        <div>
          <p className="text-sm text-ink-2">Your last cedi is taxed at</p>
          <p className="font-display text-5xl font-extrabold tracking-tight text-paye">{bands[Math.max(top, 0)].per_mille / 10}%</p>
        </div>
        <div>
          <p className="text-sm text-ink-2">but on average you pay</p>
          <p className="font-display text-5xl font-extrabold tracking-tight text-ink">
            <Percent value={effective} />
          </p>
        </div>
        <p className="text-sm text-ink-3">
          <Cedis value={slip.paye} className="font-semibold text-ink" /> PAYE on GH₵{formatCedis(slip.chargeable)}. A raise never lowers take-home pay: only the cedis above a step pay the higher rate.
        </p>
      </div>
    </div>
  );
}

import type { Slip } from "../lib/akatua.js";
import { residentTableFor } from "../lib/akatua.js";
import { formatCedis, lastDayOf, rates, thisMonth } from "../lib/pay";
import { Money, Section, cx } from "./ui";

export function Working({ slip }: { slip: Slip | null }) {
  const table = slip?.table ?? residentTableFor(rates, lastDayOf(thisMonth()));
  const charges = slip?.bands ?? [];
  const top = charges.length - 1;
  const effective = slip && slip.chargeable && slip.pay.resident ? (slip.paye / slip.chargeable) * 100 : 0;
  let lower = 0;

  return (
    <Section
      id="working"
      n={1}
      title="How the PAYE was worked out"
      lede="PAYE is charged in slices. Each slice of chargeable income is taxed at its own rate, so a raise never lowers take-home pay."
    >
      {slip && !slip.pay.resident ? (
        <p className="text-soft">Non-residents are taxed at a flat 25%, so the bands below do not apply.</p>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-ink text-left text-xs text-faint">
                  <th scope="col" className="py-2 pr-4 font-medium">Monthly band (GH₵)</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Rate</th>
                  <th scope="col" className="w-[30%] py-2 pr-4 font-medium">Your income in it</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">Amount</th>
                  <th scope="col" className="py-2 text-right font-medium">Tax</th>
                </tr>
              </thead>
              <tbody>
                {table.bands.map((b, i) => {
                  const taxed = charges[i]?.taxed ?? 0;
                  const upper = b.width === null ? null : lower + b.width;
                  const from = lower;
                  lower = upper ?? lower;
                  const fill = b.width === null ? (taxed ? 1 : 0) : taxed / b.width;
                  const tax = Math.round((taxed * b.per_mille) / 1000);
                  return (
                    <tr key={i} className={cx("border-b border-rule", !taxed && "text-faint")}>
                      <td className="num py-2 pr-4 whitespace-nowrap">
                        {formatCedis(from)} – {upper === null ? "above" : formatCedis(upper)}
                      </td>
                      <td className="num py-2 pr-4">
                        <span className={cx(i === top && "marked font-semibold")}>{b.per_mille / 10}%</span>
                      </td>
                      <td className="py-2 pr-4">
                        <div className="h-1.5 w-full bg-rule">
                          <div className="h-full bg-tax transition-[width] duration-300 ease-out" style={{ width: `${fill * 100}%` }} />
                        </div>
                      </td>
                      <td className="num py-2 pr-4 text-right">{taxed ? formatCedis(taxed) : "–"}</td>
                      <td className="num py-2 text-right">{taxed ? formatCedis(tax) : "–"}</td>
                    </tr>
                  );
                })}
              </tbody>
              {slip && (
                <tfoot>
                  <tr className="border-b-2 border-ink font-semibold">
                    <td className="py-2 pr-4" colSpan={3}>PAYE <span className="font-normal text-faint">(summed exactly, rounded once)</span></td>
                    <td className="num py-2 pr-4 text-right">{formatCedis(slip.chargeable)}</td>
                    <td className="num py-2 text-right"><Money value={slip.paye} /></td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
          {slip && top >= 0 && (
            <p className="mt-4 text-soft">
              The last cedi you earn is taxed at <strong className="text-ink">{table.bands[top].per_mille / 10}%</strong>, but
              across all of it you pay <strong className="num text-ink">{effective.toFixed(1)}%</strong> of chargeable income.
            </p>
          )}
          <p className="mt-2 text-xs text-faint">{table.name}. Chargeable income is gross pay less SSNIT and relieved Tier 3.</p>
        </>
      )}
    </Section>
  );
}

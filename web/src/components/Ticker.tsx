import { formatCedis, lastDayOf, rates, thisMonth } from "../lib/pay";
import { residentTableFor } from "../lib/akatua.js";

/** The bands scrolling past like a market ticker. Pauses on hover; stops
 * under reduced motion. */
export function Ticker() {
  const table = residentTableFor(rates, lastDayOf(thisMonth()));
  const items: string[] = [];
  table.bands.forEach((b, i) => {
    const w = b.width === null ? null : formatCedis(b.width).replace(".00", "");
    if (i === 0) items.push(`First GH₵ ${w} tax-free`);
    else if (w === null) items.push(`Everything above at ${b.per_mille / 10}%`);
    else items.push(`Next GH₵ ${w} at ${b.per_mille / 10}%`);
  });
  items.push("SSNIT 5.5% of basic", "Employer adds 13%", "Bonus up to 15% of basic at 5%");
  const run = [...items, ...items];
  return (
    <div className="group overflow-hidden border-y-2 border-forest bg-forest py-3 text-on-forest" aria-label="PAYE bands from September 2026">
      <div className="marquee-track flex w-max animate-marquee group-hover:[animation-play-state:paused]">
        {run.map((t, i) => (
          <span key={i} aria-hidden={i >= items.length} className="flex items-center font-display text-base font-semibold whitespace-nowrap sm:text-lg">
            <span className="px-5">{t}</span>
            <span className="text-marigold">✦</span>
          </span>
        ))}
      </div>
    </div>
  );
}

import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "../lib/hooks";
import { formatCedis, lastDayOf, rates, thisMonth } from "../lib/pay";
import { residentTableFor } from "../lib/akatua.js";

/** Scrolling the page pushes the ticker: it races ahead as you scroll down,
 * runs backwards as you scroll up, and coasts back to its own pace. */
function useScrollPush(enabled: boolean) {
  const track = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = track.current;
    if (!el || !enabled) return;
    let lastY = window.scrollY;
    let lastT = performance.now();
    let rate = 1;
    let target = 1;
    let frame = 0;
    const anim = () => el.getAnimations()[0];
    const tick = () => {
      // Ease toward the target, and let the target drift back to cruising.
      rate += (target - rate) * 0.18;
      target += (1 - target) * 0.06;
      const a = anim();
      if (a) a.playbackRate = rate;
      if (Math.abs(rate - 1) > 0.01 || Math.abs(target - 1) > 0.01) frame = requestAnimationFrame(tick);
      else {
        frame = 0;
        if (a) a.playbackRate = 1;
      }
    };
    const onScroll = () => {
      const now = performance.now();
      const dt = Math.max(8, now - lastT);
      const velocity = (window.scrollY - lastY) / dt; // px per ms
      lastY = window.scrollY;
      lastT = now;
      target = Math.max(-8, Math.min(12, 1 + velocity * 9));
      if (!frame) frame = requestAnimationFrame(tick);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [enabled]);
  return track;
}

/** The bands scrolling past like a market ticker. Pauses on hover; stops
 * under reduced motion. */
export function Ticker() {
  const reduced = usePrefersReducedMotion();
  const track = useScrollPush(!reduced);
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
    <div className="group overflow-hidden bg-gold py-3 text-night" aria-label="PAYE bands from September 2026">
      <div ref={track} className="marquee-track flex w-max animate-marquee group-hover:[animation-play-state:paused]">
        {run.map((t, i) => (
          <span key={i} aria-hidden={i >= items.length} className="flex items-center font-display text-base font-semibold whitespace-nowrap sm:text-lg">
            <span className="px-5">{t}</span>
            <span className="text-night/60">✦</span>
          </span>
        ))}
      </div>
    </div>
  );
}

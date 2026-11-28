// Small building blocks, written for this page. No component library.

import type { ReactNode } from "react";
import { formatCedis } from "../lib/pay";
import { useAnimatedNumber } from "../lib/hooks";

export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

/** A cedi figure that settles quickly onto its new value. Screen readers get
 * the final figure once, not every frame. */
export function Money({
  value,
  symbol = false,
  className,
  sign,
}: {
  value: number;
  symbol?: boolean;
  className?: string;
  sign?: "-" | "+";
}) {
  const shown = useAnimatedNumber(value);
  const pre = sign && value ? (sign === "-" ? "−" : "+") : "";
  return (
    <span className={cx("num", className)}>
      <span aria-hidden="true">{pre + formatCedis(Math.round(shown), { symbol })}</span>
      <span className="sr-only">{pre + formatCedis(value, { symbol })}</span>
    </span>
  );
}

/** A plain document section: a numbered heading on a rule, then content. */
export function Section({
  id,
  n,
  title,
  lede,
  children,
}: {
  id: string;
  n: number;
  title: string;
  lede?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="border-t border-rule-strong pt-6 pb-14">
      <div className="grid gap-x-10 gap-y-4 lg:grid-cols-[220px_1fr]">
        <div>
          <h2 id={`${id}-h`} className="text-lg font-semibold text-ink">
            <span className="num mr-2 text-sm font-normal text-faint">{String(n).padStart(2, "0")}</span>
            {title}
          </h2>
          {lede && <p className="mt-2 text-sm text-soft">{lede}</p>}
        </div>
        <div className="min-w-0">{children}</div>
      </div>
    </section>
  );
}

export function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-ink">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-faint">{hint}</p>}
    </div>
  );
}

export const inputClass =
  "num rounded border border-rule-strong bg-field px-3 py-2 text-ink outline-none transition-colors focus:border-ink";

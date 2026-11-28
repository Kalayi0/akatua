// Small building blocks, written for this page. No component library.

import type { ReactNode } from "react";
import { formatCedis } from "../lib/pay";
import { useAnimatedNumber, useReveal } from "../lib/hooks";

export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

/** A cedi amount that counts to its new value. Screen readers get the final
 * figure once, not every frame. */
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
  const text = `${sign && value ? sign : ""}${formatCedis(Math.round(shown), { symbol })}`;
  const final = `${sign && value ? sign : ""}${formatCedis(value, { symbol })}`;
  return (
    <span className={cx("tabular", className)}>
      <span aria-hidden="true">{text}</span>
      <span className="sr-only">{final}</span>
    </span>
  );
}

export function Card({
  children,
  className,
  reveal = true,
  id,
}: {
  children: ReactNode;
  className?: string;
  reveal?: boolean;
  id?: string;
}) {
  const ref = useReveal<HTMLDivElement>();
  return (
    <div
      id={id}
      ref={reveal ? ref : undefined}
      className={cx(
        reveal && "reveal",
        "rounded-2xl border border-line bg-surface p-5 shadow-[0_1px_0_rgb(0_0_0/0.02),0_12px_32px_-18px_rgb(15_28_46/0.25)] sm:p-6",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  children,
  id,
}: {
  eyebrow: string;
  title: ReactNode;
  children?: ReactNode;
  id?: string;
}) {
  const ref = useReveal<HTMLDivElement>();
  return (
    <div ref={ref} className="reveal mb-6 max-w-2xl">
      <p className="mb-2 text-xs font-semibold tracking-[0.14em] text-gold uppercase">{eyebrow}</p>
      <h2 id={id} className="font-serif text-3xl leading-tight font-semibold text-ink sm:text-4xl">
        {title}
      </h2>
      {children && <p className="mt-3 text-soft">{children}</p>}
    </div>
  );
}

export function Pill({ children, tone = "gold" }: { children: ReactNode; tone?: "gold" | "take" | "tax" }) {
  const tones = {
    gold: "bg-gold-soft text-ink ring-gold/40",
    take: "bg-take/12 text-take ring-take/30",
    tax: "bg-tax/12 text-tax ring-tax/30",
  };
  return (
    <span className={cx("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1", tones[tone])}>
      {children}
    </span>
  );
}

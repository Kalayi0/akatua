// Building blocks, written for this page. No component library: the only
// animation dependency is NumberFlow (~6 kB) for rolling figures.

import NumberFlow from "@number-flow/react";
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { parseCedis } from "../lib/akatua.js";
import { formatCedis } from "../lib/pay";

export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

const CEDIS = { style: "currency", currency: "GHS" } as const;
const PLAIN = { minimumFractionDigits: 2, maximumFractionDigits: 2 } as const;

/** An amount whose digits roll to each new value. Pesewas in, cedis shown. */
export function Cedis({
  value,
  symbol = true,
  className,
  sign,
}: {
  value: number;
  symbol?: boolean;
  className?: string;
  sign?: boolean;
}) {
  return (
    <NumberFlow
      value={value / 100}
      locales="en-GH"
      format={{ ...(symbol ? CEDIS : PLAIN), ...(sign ? { signDisplay: "exceptZero" } : {}) }}
      className={cx("tnum", className)}
      willChange
    />
  );
}

/** A rolling percentage, one decimal. */
export function Percent({ value, className }: { value: number; className?: string }) {
  return (
    <NumberFlow
      value={value / 100}
      format={{ style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 }}
      className={cx("tnum", className)}
    />
  );
}

/** What a cedi field shows and does: keeps what was typed, reports a value
 * only once it parses, and follows changes made elsewhere (slider, chips). */
export function useAmountText(value: number, onChange: (pesewas: number) => void) {
  const [text, setText] = useState(value ? formatCedis(value) : "");
  const [error, setError] = useState("");
  const [last, setLast] = useState(value);
  if (value !== last) {
    setLast(value);
    let current: number | null = null;
    try {
      current = text.trim() ? parseCedis(text) : 0;
    } catch {
      current = null;
    }
    if (current !== value) setText(value ? formatCedis(value) : "");
  }
  const change = (t: string) => {
    setText(t);
    if (!t.trim()) {
      setError("");
      setLast(0);
      onChange(0);
      return;
    }
    try {
      const v = parseCedis(t);
      if (v < 0) throw new Error();
      if (v > 10_000_000_00) return setError("That's more than this calculator handles.");
      setError("");
      setLast(v);
      onChange(v);
    } catch {
      setError("Numbers only, like 2,500 or 2500.50");
    }
  };
  return { text, error, change };
}

/** A cedi field that keeps what was typed and reports a value only once it
 * parses. Follows changes made elsewhere (slider, chips). */
export function AmountInput({
  label,
  hint,
  value,
  onChange,
  size = "md",
  id: given,
}: {
  label: ReactNode;
  hint?: string;
  value: number;
  onChange: (pesewas: number) => void;
  size?: "md" | "xl";
  id?: string;
}) {
  const auto = useId();
  const id = given ?? auto;
  const { text, error, change } = useAmountText(value, onChange);

  return (
    <div>
      <label htmlFor={id} className={cx("block font-medium text-ink-2", size === "xl" ? "mb-2 text-sm" : "mb-1.5 text-sm")}>
        {label}
      </label>
      <div
        className={cx(
          "flex items-baseline rounded-2xl border-2 bg-well transition-colors duration-200 focus-within:border-ink",
          error ? "border-paye" : "border-transparent",
          size === "xl" ? "px-4 py-2.5" : "px-3.5 py-2",
        )}
      >
        <span className={cx("font-display font-semibold text-ink-3", size === "xl" ? "text-2xl" : "text-base")}>GH₵</span>
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0"
          value={text}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-e` : hint ? `${id}-h` : undefined}
          onChange={(e) => change(e.target.value)}
          className={cx(
            "tnum w-full min-w-0 bg-transparent pl-2 text-ink outline-none placeholder:text-ink-3/60",
            size === "xl" ? "font-display text-4xl font-bold tracking-tight sm:text-5xl" : "text-base font-medium",
          )}
        />
      </div>
      {error ? (
        <p id={`${id}-e`} role="alert" className="mt-1.5 text-sm text-paye">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-h`} className="mt-1.5 text-xs text-ink-3">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

/** Buttons in a track with a pill that springs to the active one. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  className,
  size = "md",
  variant = "pill",
}: {
  variant?: "pill" | "underline";
  options: readonly { value: T; label: ReactNode }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  className?: string;
  size?: "sm" | "md";
}) {
  const track = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState({ x: 0, w: 0, y: 0, h: 0 });
  // Place the pill without animating on first paint; spring after that.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const r = requestAnimationFrame(() => requestAnimationFrame(() => setReady(true)));
    return () => cancelAnimationFrame(r);
  }, []);
  useLayoutEffect(() => {
    const measure = () => {
      const el = track.current?.querySelector<HTMLButtonElement>(`[data-value="${CSS.escape(value)}"]`);
      if (el) setPill({ x: el.offsetLeft, w: el.offsetWidth, y: el.offsetTop, h: el.offsetHeight });
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (track.current) ro.observe(track.current);
    return () => ro.disconnect();
  }, [value]);

  return (
    <div
      ref={track}
      role="tablist"
      aria-label={label}
      className={cx(
        "no-scrollbar relative flex",
        variant === "pill" ? "overflow-x-auto rounded-full bg-well p-1" : "flex-wrap gap-x-5 gap-y-1 border-b border-line sm:gap-x-8",
        className,
      )}
      onKeyDown={(e) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        const i = options.findIndex((o) => o.value === value);
        const next = options[(i + (e.key === "ArrowRight" ? 1 : options.length - 1)) % options.length];
        onChange(next.value);
        track.current?.querySelector<HTMLButtonElement>(`[data-value="${CSS.escape(next.value)}"]`)?.focus();
      }}
    >
      <span
        aria-hidden="true"
        className={cx(
          "absolute left-0",
          variant === "pill" ? "top-1 bottom-1 rounded-full bg-ink shadow-[0_6px_16px_-8px_rgb(0_0_0/0.45)]" : "top-0 h-[3px] rounded-full bg-ink",
        )}
        style={{
          width: pill.w,
          transform: variant === "pill" ? `translateX(${pill.x}px)` : `translate(${pill.x}px, ${pill.y + pill.h - 3}px)`,
          transition: ready ? "transform 0.5s var(--ease-spring), width 0.5s var(--ease-spring)" : "none",
        }}
      />
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          data-value={o.value}
          aria-selected={o.value === value}
          tabIndex={o.value === value ? 0 : -1}
          onClick={() => onChange(o.value)}
          className={cx(
            "press relative z-10 shrink-0 font-semibold whitespace-nowrap transition-colors duration-300",
            variant === "underline"
              ? cx("pb-3 pt-1 text-sm sm:text-base", o.value === value ? "text-ink" : "text-ink-3 hover:text-ink")
              : cx(
                  "rounded-full",
                  size === "sm" ? "px-3.5 py-1.5 text-sm" : "px-4 py-2.5 text-sm sm:px-5",
                  o.value === value ? "text-cream" : "text-ink-2 hover:text-ink",
                ),
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

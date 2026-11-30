import { useEffect, useRef, useState } from "react";

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setReduced(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduced;
}

/** Tween a number toward `target` whenever it changes: ease-out, ~0.5s.
 * Starts from wherever the previous tween had got to, so dragging the slider
 * fast never jumps. */
export function useAnimatedNumber(target: number, duration = 260): number {
  const reduced = usePrefersReducedMotion();
  const [value, setValue] = useState(target);
  const current = useRef(target);
  useEffect(() => {
    if (reduced) {
      current.current = target;
      setValue(target);
      return;
    }
    const from = current.current;
    if (from === target) return;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      const v = from + (target - from) * eased;
      current.current = v;
      setValue(v);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration, reduced]);
  return value;
}

export type Theme = "light" | "dark";

export function useTheme(): [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>(
    () => (document.documentElement.getAttribute("data-theme") as Theme) ?? "light",
  );
  const toggle = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("akatua-theme", next);
    } catch {
      // Private windows can refuse storage; the toggle still works this visit.
    }
    setTheme(next);
  };
  return [theme, toggle];
}

/** Track how far the page has scrolled through an element and write it to
 * the CSS variable `--p` on that element, at most once a frame and without
 * re-rendering React. CSS does the rest with calc().
 *
 * - "through": 0 when the element's top reaches the top of the viewport, 1
 *   when its bottom reaches the bottom. For tall sections with a sticky child.
 * - "leave": 0 at the top of the page, 1 once the element has scrolled out.
 *
 * `onProgress` runs on the same frame, for the few things CSS cannot do. */
export function useScrollProgress<T extends HTMLElement>(
  mode: "through" | "leave",
  enabled = true,
  onProgress?: (p: number) => void,
) {
  const ref = useRef<T>(null);
  const callback = useRef(onProgress);
  callback.current = onProgress;
  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      const span = mode === "through" ? r.height - window.innerHeight : r.height;
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, span)));
      el.style.setProperty("--p", p.toFixed(4));
      callback.current?.(p);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      el.style.removeProperty("--p");
    };
  }, [mode, enabled]);
  return ref;
}

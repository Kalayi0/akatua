import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { useTheme } from "../lib/hooks";
import { cx } from "./ui";

const LINKS = [
  ["#calculator", "Calculator"],
  ["#ladder", "Tax ladder"],
  ["#september", "Sept 2026"],
  ["#reverse", "Reverse"],
  ["#employer", "Employers"],
] as const;

export function Nav() {
  const [theme, toggle] = useTheme();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <header
      className={cx(
        "fixed inset-x-0 top-0 z-40 transition-all duration-300",
        scrolled
          ? "border-b border-line/70 bg-paper/80 text-ink backdrop-blur-xl"
          : "bg-transparent text-white",
      )}
    >
      <nav className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6" aria-label="Main">
        <a href="#top" className="flex items-center gap-2 font-serif text-lg font-semibold">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-navy text-gold ring-1 ring-gold/40">₵</span>
          Akatua
        </a>
        <ul className="ml-auto hidden items-center gap-1 text-sm md:flex">
          {LINKS.map(([href, label]) => (
            <li key={href}>
              <a
                href={href}
                className={cx(
                  "rounded-lg px-3 py-2 transition-colors",
                  scrolled ? "text-soft hover:bg-sunk hover:text-ink" : "text-white/80 hover:bg-white/10 hover:text-white",
                )}
              >
                {label}
              </a>
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={toggle}
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          className={cx(
            "ml-auto grid h-10 w-10 place-items-center rounded-xl transition-all duration-300 hover:rotate-12 md:ml-0",
            scrolled ? "hover:bg-sunk" : "hover:bg-white/10",
          )}
        >
          {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </button>
        <a
          href="#calculator"
          className="hidden rounded-xl bg-gold px-4 py-2 text-sm font-semibold text-navy shadow-[0_8px_24px_-10px_var(--gold)] transition-transform duration-300 hover:-translate-y-0.5 sm:inline-block"
        >
          Work out mine
        </a>
      </nav>
    </header>
  );
}

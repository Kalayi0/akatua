import { Moon, Sun } from "lucide-react";
import { useTheme } from "../lib/hooks";

export function Header() {
  const [theme, toggle] = useTheme();
  return (
    <header className="relative z-20">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-4 sm:px-6">
        <a href="#top" className="press flex items-center gap-2" aria-label="Akatua, home">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-gold font-display text-lg font-bold text-night">₵</span>
          <span className="font-display text-2xl font-bold tracking-tight text-on-night">akatua</span>
        </a>
        <button
          type="button"
          onClick={toggle}
          className="press ml-auto grid h-10 w-10 place-items-center rounded-full text-on-night hover:bg-on-night/10"
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        >
          <span key={theme} className="animate-pop">
            {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </span>
        </button>
      </div>
    </header>
  );
}

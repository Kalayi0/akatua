import { useTheme } from "../lib/hooks";

const LINKS = [
  ["#payslip", "Payslip"],
  ["#working", "Working"],
  ["#september", "September change"],
  ["#reverse", "Reverse"],
  ["#payroll", "Payroll"],
] as const;

export function Header() {
  const [theme, toggle] = useTheme();
  return (
    <header className="border-b border-rule bg-page">
      <div className="mx-auto flex max-w-6xl flex-wrap items-baseline gap-x-8 gap-y-2 px-4 py-4 sm:px-6">
        <a href="#top" className="text-xl font-bold tracking-tight text-ink">
          akatua<span className="text-keep">.</span>
        </a>
        <nav aria-label="Sections" className="no-scrollbar order-3 w-full overflow-x-auto sm:order-none sm:w-auto">
          <ul className="flex gap-5 text-sm whitespace-nowrap text-soft">
            {LINKS.map(([href, label]) => (
              <li key={href}>
                <a href={href} className="underline-offset-4 hover:text-ink hover:underline">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <button
          type="button"
          onClick={toggle}
          className="ml-auto text-sm text-soft underline-offset-4 hover:text-ink hover:underline"
        >
          {theme === "dark" ? "Light mode" : "Dark mode"}
        </button>
      </div>
    </header>
  );
}

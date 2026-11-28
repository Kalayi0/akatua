export function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-12 text-sm text-faint sm:px-6 md:grid-cols-[1.2fr_1fr]">
        <div>
          <p className="flex items-center gap-2 font-serif text-lg font-semibold text-ink">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-navy text-gold">₵</span>
            Akatua <span className="font-sans text-sm font-normal text-faint">· Twi for wages</span>
          </p>
          <p className="mt-3 max-w-md">
            A calculator, not tax advice. Everything runs in your browser; nothing you type is sent
            anywhere.
          </p>
        </div>
        <div className="space-y-2">
          <p>
            Rates from the{" "}
            <a className="text-ink underline decoration-gold underline-offset-4" href="https://gra.gov.gh/domestic-tax/tax-types/paye/">
              GRA PAYE page
            </a>{" "}
            and the National Pensions Act, 2008 (Act 766).
          </p>
          <p>
            Figures not yet checked against GRA or SSNIT directly are flagged wherever they are used.
          </p>
          <p>
            <a className="text-ink underline decoration-gold underline-offset-4" href="https://github.com/Kalayi0/akatua">
              Source on GitHub
            </a>{" "}
            · tested against 400 payslips worked in Python.
          </p>
        </div>
      </div>
    </footer>
  );
}

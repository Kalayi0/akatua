export function Footer() {
  return (
    <footer className="border-t border-rule-strong">
      <div className="mx-auto max-w-6xl px-4 py-8 text-sm text-faint sm:px-6">
        <ol className="max-w-3xl list-decimal space-y-1 pl-5">
          <li>
            PAYE bands from the{" "}
            <a className="text-soft underline underline-offset-4" href="https://gra.gov.gh/domestic-tax/tax-types/paye/">
              GRA PAYE page
            </a>
            , read 28 November 2026. SSNIT rates from the National Pensions Act, 2008 (Act 766).
          </li>
          <li>Figures not yet checked against GRA or SSNIT directly are flagged on the payslip wherever they are used.</li>
          <li>A calculator, not tax advice. It runs in your browser; nothing you type is sent anywhere.</li>
        </ol>
        <p className="mt-6">
          Akatua is Twi for wages ·{" "}
          <a className="text-soft underline underline-offset-4" href="https://github.com/Kalayi0/akatua">
            source and tests on GitHub
          </a>
        </p>
      </div>
    </footer>
  );
}

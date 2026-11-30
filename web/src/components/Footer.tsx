export function Footer() {
  return (
    <footer className="on-night bg-night text-on-night">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.2fr_1fr]">
        <div>
          <p className="font-display text-3xl font-extrabold tracking-[-0.02em]">akatua</p>
          <p className="mt-3 max-w-sm text-on-night/70">Twi for wages. A free calculator for every Ghanaian payslip, built in the open.</p>
        </div>
        <div className="space-y-3 text-sm text-on-night/70">
          <p>
            PAYE bands from the{" "}
            <a className="font-semibold text-gold underline-offset-4 hover:underline" href="https://gra.gov.gh/domestic-tax/tax-types/paye/">GRA PAYE page</a>
            , read 28 November 2026. SSNIT rates from the National Pensions Act, 2008 (Act 766).
          </p>
          <p>Figures not yet checked against GRA or SSNIT directly are flagged on the payslip.</p>
          <p>A calculator, not tax advice. Everything runs on your device: nothing you type is sent anywhere, and your salary is remembered only in this browser.</p>
          <p>
            <a className="font-semibold text-gold underline-offset-4 hover:underline" href="https://github.com/Kalayi0/akatua">Source code and tests on GitHub</a>
          </p>
        </div>
      </div>
    </footer>
  );
}

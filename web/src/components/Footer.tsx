import { RATES_CHECKED } from "../lib/pay";

export function Footer() {
  return (
    <footer className="border-t border-line bg-cream text-ink">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.2fr_1fr]">
        <div>
          <p className="font-display text-3xl font-extrabold tracking-[-0.02em]">akatua</p>
          <p className="mt-3 max-w-sm text-ink-2">Twi for wages. A free calculator for every Ghanaian payslip, built in the open.</p>
        </div>
        <div id="sources" className="space-y-3 text-sm text-ink-2">
          <p>
            PAYE bands from GRA: Act 1178 from 1 September 2026, on the{" "}
            <a className="font-semibold text-gold-text underline-offset-4 hover:underline" href="https://gra.gov.gh/domestic-tax/tax-types/paye/">GRA PAYE page</a>
            , and Act 1111 before that, in{" "}
            <a className="font-semibold text-gold-text underline-offset-4 hover:underline" href="https://gra.gov.gh/implementation-of-new-tax-laws-and-amendments/">GRA's notice</a>
            .
          </p>
          <p>
            SSNIT rates from the National Pensions Act, 2008 (Act 766). Insurable earnings limits from{" "}
            <a className="font-semibold text-gold-text underline-offset-4 hover:underline" href="https://www.ssnit.org.gh/wp-content/uploads/2026/01/Public-Notice-Min-Max-Insurable.pdf">SSNIT's notice of 13 January 2026</a>
            . All checked {RATES_CHECKED}.
          </p>
          <p>A calculator, not tax advice. Everything runs on your device: nothing you type is sent anywhere, and your salary is remembered only in this browser.</p>
          <p>
            <a className="font-semibold text-gold-text underline-offset-4 hover:underline" href="https://github.com/Kalayi0/akatua">Source code and tests on GitHub</a>
          </p>
        </div>
      </div>
    </footer>
  );
}

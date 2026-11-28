import { useMemo, useState } from "react";
import { Calculator } from "./components/Calculator";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { Payroll } from "./components/Payroll";
import { Reverse } from "./components/Reverse";
import { September } from "./components/September";
import { Working } from "./components/Working";
import { run, thisMonth, type Inputs } from "./lib/pay";

const START: Inputs = {
  month: thisMonth(),
  basic: 500000,
  allowances: 100000,
  bonus: 0,
  bonusEarlier: 0,
  overtime: 0,
  tier3: 0,
  junior: false,
  nonResident: false,
};

export default function App() {
  const [inputs, setInputs] = useState<Inputs>(START);
  const set = (patch: Partial<Inputs>) => setInputs((i) => ({ ...i, ...patch }));
  const result = useMemo(() => run(inputs), [inputs]);

  return (
    <div id="top">
      <Header />
      <main className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl pt-10 pb-8 sm:pt-14">
          <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">PAYE and SSNIT calculator for Ghana</h1>
          <p className="mt-3 text-soft">
            Type a salary and get the payslip: PAYE on GRA's bands for the month, SSNIT at 5.5% of basic, and what is left.
            Updated for the bands that took effect on 1 September 2026.
          </p>
        </div>
        <Calculator inputs={inputs} set={set} slip={result.slip} error={result.error} />
        <Working slip={result.slip} />
        <September inputs={inputs} />
        <Reverse
          inputs={inputs}
          onUse={(basic) => {
            set({ basic, allowances: 0, bonus: 0, overtime: 0, tier3: 0 });
            document.getElementById("payslip")?.scrollIntoView();
          }}
        />
        <Payroll slip={result.slip} />
      </main>
      <Footer />
    </div>
  );
}

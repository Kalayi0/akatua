import { useMemo, useState } from "react";
import { Calculator } from "./components/Calculator";
import { Employer } from "./components/Employer";
import { Footer } from "./components/Footer";
import { Hero } from "./components/Hero";
import { Nav } from "./components/Nav";
import { Reverse } from "./components/Reverse";
import { September } from "./components/September";
import { TaxLadder } from "./components/TaxLadder";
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
    <>
      <a href="#calculator" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-gold focus:px-4 focus:py-2 focus:text-navy">
        Skip to the calculator
      </a>
      <Nav />
      <main>
        <Hero />
        <Calculator inputs={inputs} set={set} slip={result.slip} error={result.error} />
        <TaxLadder slip={result.slip} />
        <September inputs={inputs} />
        <Reverse
          inputs={inputs}
          onUse={(basic) => {
            set({ basic, allowances: 0, bonus: 0, overtime: 0, tier3: 0 });
            document.getElementById("calculator")?.scrollIntoView();
          }}
        />
        <Employer slip={result.slip} />
      </main>
      <Footer />
    </>
  );
}

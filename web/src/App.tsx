import { useMemo, useState } from "react";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { Hero } from "./components/Hero";
import { Journey } from "./components/Journey";
import { PrintSlip } from "./components/PrintSlip";
import { Ticker } from "./components/Ticker";
import { Tools } from "./components/Tools";
import { run, thisMonth, type Inputs } from "./lib/pay";

const START: Inputs = {
  month: thisMonth(),
  basic: 500000,
  allowances: 0,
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
      <div className="on-night bg-night">
        <div className="kente" aria-hidden="true" />
        <Header />
      </div>
      <main>
        <Hero inputs={inputs} set={set} slip={result.slip} error={result.error} />
        <Ticker />
        {result.slip && <Journey slip={result.slip} />}
        <Tools
          inputs={inputs}
          slip={result.slip}
          onUse={(basic) => {
            set({ basic, allowances: 0, bonus: 0, overtime: 0, tier3: 0 });
            document.getElementById("top")?.scrollIntoView({ behavior: "smooth" });
          }}
        />
      </main>
      <Footer />
      <PrintSlip slip={result.slip} />
    </>
  );
}

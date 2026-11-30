import { useEffect, useMemo, useState } from "react";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { Hero } from "./components/Hero";
import { Journey } from "./components/Journey";
import { PrintSlip } from "./components/PrintSlip";
import { Tools } from "./components/Tools";
import { run, thisMonth, type Inputs } from "./lib/pay";

const SAVED = "akatua-basic";

/** A shared link (?basic=5000) wins; then the salary last typed on this
 * device; then GH₵ 5,000. Stored only in this browser. */
function startingBasic(): number {
  const fromLink = Number(new URLSearchParams(location.search).get("basic"));
  if (Number.isFinite(fromLink) && fromLink > 0 && fromLink < 10_000_000) return Math.round(fromLink * 100);
  try {
    const saved = Number(localStorage.getItem(SAVED));
    if (Number.isFinite(saved) && saved > 0) return saved;
  } catch {
    // storage can be blocked; fall through
  }
  return 500000;
}

const START: Inputs = {
  month: thisMonth(),
  basic: startingBasic(),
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
  useEffect(() => {
    try {
      localStorage.setItem(SAVED, String(inputs.basic));
    } catch {
      // private windows can refuse storage
    }
  }, [inputs.basic]);

  return (
    <>
      <div className="on-night bg-night">
        <div className="kente" aria-hidden="true" />
        <Header />
      </div>
      <main>
        <Hero inputs={inputs} set={set} slip={result.slip} error={result.error} />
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

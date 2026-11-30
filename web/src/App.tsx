import { useEffect, useMemo, useState } from "react";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { Hero } from "./components/Hero";
import { Journey } from "./components/Journey";
import { PrintSlip } from "./components/PrintSlip";
import { Tools } from "./components/Tools";
import { run, thisMonth, type Inputs } from "./lib/pay";

const SAVED = { basic: "akatua-basic", allowances: "akatua-allowances" } as const;

/** A shared link (?basic=5000&allowances=800) wins; then what was last typed
 * on this device; then the fallback. Stored only in this browser. */
function starting(field: keyof typeof SAVED, fallback: number): number {
  const raw = new URLSearchParams(location.search).get(field);
  const fromLink = Number(raw);
  if (raw !== null && Number.isFinite(fromLink) && fromLink >= 0 && fromLink < 10_000_000) return Math.round(fromLink * 100);
  if (field === "allowances" && new URLSearchParams(location.search).has("basic")) return 0;
  try {
    const saved = Number(localStorage.getItem(SAVED[field]));
    if (Number.isFinite(saved) && saved >= 0 && localStorage.getItem(SAVED[field]) !== null) return saved;
  } catch {
    // storage can be blocked; fall through
  }
  return fallback;
}

const START: Inputs = {
  month: thisMonth(),
  basic: starting("basic", 500000),
  allowances: starting("allowances", 0),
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
      localStorage.setItem(SAVED.basic, String(inputs.basic));
      localStorage.setItem(SAVED.allowances, String(inputs.allowances));
    } catch {
      // private windows can refuse storage
    }
  }, [inputs.basic, inputs.allowances]);

  return (
    <>
      <div className="bg-cream">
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

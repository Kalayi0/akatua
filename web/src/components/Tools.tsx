import { useState } from "react";
import { flushSync } from "react-dom";
import type { Slip } from "../lib/akatua.js";
import type { Inputs } from "../lib/pay";
import { BandsPanel } from "./panels/BandsPanel";
import { PayrollPanel } from "./panels/PayrollPanel";
import { PayslipPanel } from "./panels/PayslipPanel";
import { ReversePanel } from "./panels/ReversePanel";
import { SeptemberPanel } from "./panels/SeptemberPanel";
import { Segmented } from "./ui";

const TABS = [
  { value: "payslip", label: "Payslip", title: "The full payslip", blurb: "Every line, as your employer should print it." },
  { value: "bands", label: "Bands", title: "How PAYE climbs", blurb: "Income is taxed in slices. Each step fills as your pay reaches it." },
  { value: "september", label: "September", title: "Did 1 September help you?", blurb: "GRA moved the bands mid-year. Flip between the old and new tables." },
  { value: "reverse", label: "Reverse", title: "Work backwards", blurb: "Negotiating? Start from the take-home you need." },
  { value: "payroll", label: "Employer", title: "For employers", blurb: "What this payslip costs across your whole staff." },
] as const;
type Tab = (typeof TABS)[number]["value"];

export function Tools({ inputs, slip, onUse }: { inputs: Inputs; slip: Slip | null; onUse: (basic: number) => void }) {
  const [tab, setTab] = useState<Tab>("payslip");
  const go = (t: Tab) => {
    const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
    if (doc.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // The transition is decoration. If the browser skips or aborts it, the
      // tab must still change, so the plain update below always follows.
      try {
        doc.startViewTransition(() => flushSync(() => setTab(t)));
      } catch {
        /* fall through */
      }
      setTimeout(() => setTab(t), 60);
    } else {
      setTab(t);
    }
  };
  const meta = TABS.find((t) => t.value === tab)!;

  return (
    <section id="tools" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24" aria-label="More tools">
      <div className="on-scroll">
        <h2 className="font-display text-3xl leading-tight font-extrabold tracking-[-0.02em] text-ink sm:text-5xl">The working, line by line</h2>
        <Segmented label="Tools" variant="underline" value={tab} onChange={go} options={TABS} className="mt-6 w-full" />
      </div>
      <div className="on-scroll mt-6 rounded-2xl border border-line bg-card p-5 sm:p-8" style={{ viewTransitionName: "tool-panel" }} role="tabpanel" aria-label={meta.label}>
        <h3 className="font-display text-2xl font-bold text-ink">{meta.title}</h3>
        <p className="mt-1 mb-7 text-ink-2">{meta.blurb}</p>
        {!slip && tab !== "september" && tab !== "reverse" ? (
          <p className="text-ink-2">Enter a salary in the calculator above first.</p>
        ) : tab === "payslip" ? (
          <PayslipPanel slip={slip!} />
        ) : tab === "bands" ? (
          <BandsPanel slip={slip!} />
        ) : tab === "september" ? (
          <SeptemberPanel inputs={inputs} />
        ) : tab === "reverse" ? (
          <ReversePanel inputs={inputs} onUse={onUse} />
        ) : (
          <PayrollPanel slip={slip!} />
        )}
      </div>
    </section>
  );
}

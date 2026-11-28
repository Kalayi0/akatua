import { ArrowDown, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { usePrefersReducedMotion } from "../lib/hooks";
import { lastDayOf, rates, thisMonth } from "../lib/pay";
import { compute } from "../lib/akatua.js";
import { Money, cx } from "./ui";

// Illustrative monthly salaries, to show the shape of the answer. Not survey data.
const EXAMPLES = [
  { who: "A junior teacher", basic: 280000 },
  { who: "A staff nurse", basic: 420000 },
  { who: "A bank officer", basic: 950000 },
  { who: "A software engineer", basic: 1800000 },
];

export function Hero() {
  const reduced = usePrefersReducedMotion();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (reduced || paused) return;
    const t = setInterval(() => setI((n) => (n + 1) % EXAMPLES.length), 3400);
    return () => clearInterval(t);
  }, [reduced, paused]);

  const ex = EXAMPLES[i];
  const slip = compute(rates, { pay_date: lastDayOf(thisMonth()), basic: ex.basic });
  const share = (n: number) => `${((n / slip.gross) * 100).toFixed(1)}%`;

  return (
    <section id="top" className="relative overflow-hidden bg-navy pt-28 pb-20 text-white sm:pt-32 sm:pb-28">
      <div className="weave pointer-events-none absolute inset-0" aria-hidden="true" />
      <div
        className="pointer-events-none absolute -top-40 right-[-10%] h-[520px] w-[520px] rounded-full opacity-40 blur-3xl"
        style={{ background: "radial-gradient(circle, #f0be47 0%, transparent 60%)" }}
        aria-hidden="true"
      />
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="animate-rise">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/8 px-3 py-1 text-xs font-medium text-white/80 ring-1 ring-white/15">
            <ShieldCheck className="h-3.5 w-3.5 text-gold" />
            Uses the GRA table in force from 1 September 2026
          </p>
          <h1 className="font-serif text-4xl leading-[1.08] font-semibold sm:text-6xl">
            Know what you <span className="gold-text">take home.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-white/75">
            PAYE, SSNIT and net pay for Ghana, worked out to the pesewa. Drag a salary and watch
            every cedi land, with the working shown so you can check it against GRA yourself.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a
              href="#calculator"
              className="inline-flex items-center gap-2 rounded-xl bg-gold px-5 py-3 font-semibold text-navy shadow-[0_10px_30px_-10px_#f0be47] transition-transform duration-300 hover:-translate-y-0.5"
            >
              Work out my pay <ArrowDown className="h-4 w-4" />
            </a>
            <a
              href="#september"
              className="rounded-xl px-5 py-3 font-semibold text-white/85 ring-1 ring-white/20 transition-colors hover:bg-white/10"
            >
              What changed in September?
            </a>
          </div>
          <p className="mt-6 text-sm text-white/55">Free. Nothing you type leaves your phone.</p>
        </div>

        <div
          className="animate-rise [animation-delay:150ms]"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          <div className="relative rounded-3xl bg-white/6 p-1.5 ring-1 ring-white/15 backdrop-blur-md">
            <div className="rounded-[20px] bg-[#0d1828]/90 p-6">
              <div className="flex items-center justify-between text-sm text-white/60">
                <span key={ex.who} className="animate-rise">
                  {ex.who} on <Money value={ex.basic} symbol className="text-white" />
                </span>
                <span className="text-xs">example</span>
              </div>
              <p className="mt-5 text-sm text-white/60">Takes home</p>
              <p className="font-serif text-4xl font-semibold whitespace-nowrap text-gold sm:text-5xl">
                <Money value={slip.net} symbol />
              </p>
              <div className="mt-6 flex h-3 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
                <div className="bg-take transition-all duration-700" style={{ width: share(slip.net) }} />
                <div className="bg-tax transition-all duration-700" style={{ width: share(slip.paye) }} />
                <div className="bg-ssnit transition-all duration-700" style={{ width: share(slip.ssnit_employee) }} />
              </div>
              <dl className="mt-4 grid grid-cols-3 gap-2 text-sm">
                {[
                  ["Take-home", slip.net, "bg-take"],
                  ["PAYE", slip.paye, "bg-tax"],
                  ["SSNIT", slip.ssnit_employee, "bg-ssnit"],
                ].map(([label, v, dot]) => (
                  <div key={label as string}>
                    <dt className="flex items-center gap-1.5 whitespace-nowrap text-white/55">
                      <span className={cx("h-2 w-2 rounded-full", dot as string)} />
                      {label}
                    </dt>
                    <dd className="mt-0.5 font-medium text-white">
                      <Money value={v as number} />
                    </dd>
                  </div>
                ))}
              </dl>
              <div className="mt-6 flex gap-1.5" role="tablist" aria-label="Examples">
                {EXAMPLES.map((e, n) => (
                  <button
                    key={e.who}
                    type="button"
                    role="tab"
                    aria-selected={n === i}
                    aria-label={e.who}
                    onClick={() => setI(n)}
                    className={cx(
                      "h-1.5 rounded-full transition-all duration-500",
                      n === i ? "w-8 bg-gold" : "w-3 bg-white/25 hover:bg-white/40",
                    )}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

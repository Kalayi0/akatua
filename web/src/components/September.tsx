import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { useMemo } from "react";
import { netFor, run, sliderToCedis, cedisToSlider, type Inputs, formatCedis } from "../lib/pay";
import { Card, Money, SectionHeading, cx } from "./ui";

const OLD = "2026-08-31";
const NEW = "2026-09-30";

export function September({ inputs }: { inputs: Inputs }) {
  const before = run(inputs, OLD).slip;
  const after = run(inputs, NEW).slip;
  const delta = before && after ? after.net - before.net : 0;

  // How the change lands across salaries, on the same log scale as the slider.
  const points = useMemo(() => {
    const out: { pos: number; d: number }[] = [];
    for (let pos = 0; pos <= 1000; pos += 10) {
      const basic = sliderToCedis(pos) * 100;
      out.push({ pos, d: netFor(basic, NEW) - netFor(basic, OLD) });
    }
    return out;
  }, []);
  const maxAbs = Math.max(...points.map((p) => Math.abs(p.d)), 1);
  const W = 600;
  const H = 180;
  const y = (d: number) => H / 2 - (d / maxAbs) * (H / 2 - 14);
  const x = (pos: number) => (pos / 1000) * W;
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(p.pos).toFixed(1)},${y(p.d).toFixed(1)}`).join(" ");
  const area = `${path} L${W},${H / 2} L0,${H / 2} Z`;
  const here = cedisToSlider(inputs.basic / 100);

  const Icon = delta > 0 ? ArrowUpRight : delta < 0 ? ArrowDownRight : Minus;

  return (
    <section id="september" aria-labelledby="sept-title" className="bg-sunk/60 py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading id="sept-title" eyebrow="1 September 2026" title="Did the new tax table help you?">
          GRA changed the PAYE bands mid-year. The tax-free first slice grew from GH₵ 490 to GH₵ 588
          a month; the middle and top steps moved too. Here is your salary under both.
        </SectionHeading>

        <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <Card>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-faint">Until August</p>
                <p className="mt-1 font-serif text-xl font-semibold whitespace-nowrap text-soft sm:text-2xl xl:text-3xl">
                  {before ? <Money value={before.net} symbol /> : "—"}
                </p>
              </div>
              <div>
                <p className="text-sm text-faint">From September</p>
                <p className="mt-1 font-serif text-xl font-semibold whitespace-nowrap text-ink sm:text-2xl xl:text-3xl">
                  {after ? <Money value={after.net} symbol /> : "—"}
                </p>
              </div>
            </div>
            <div
              className={cx(
                "mt-6 flex items-center gap-3 rounded-xl px-4 py-4 transition-colors duration-500",
                delta > 0 ? "bg-take/12 text-take" : delta < 0 ? "bg-tax/12 text-tax" : "bg-surface text-soft ring-1 ring-line",
              )}
            >
              <Icon className="h-7 w-7 shrink-0" />
              <p className="text-ink">
                {delta === 0 ? (
                  "No change in take-home pay at this salary."
                ) : (
                  <>
                    <strong className={delta > 0 ? "text-take" : "text-tax"}>
                      <Money value={Math.abs(delta)} symbol /> {delta > 0 ? "more" : "less"}
                    </strong>{" "}
                    a month, about GH₵ {formatCedis(Math.abs(delta) * 12)} a year.
                  </>
                )}
              </p>
            </div>
            <p className="mt-4 text-xs text-faint">
              The pre-September table comes from republished GRA figures that Akatua has not yet
              checked against GRA itself, so read this as a close estimate.
            </p>
          </Card>

          <Card>
            <p className="mb-3 text-sm font-semibold text-ink">Change in monthly take-home, by basic salary</p>
            <svg viewBox={`0 0 ${W} ${H + 24}`} className="w-full" role="img" aria-label="Lower salaries gain a little since September; higher salaries lose a little.">
              <defs>
                <linearGradient id="gain" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="var(--take)" stopOpacity="0.35" />
                  <stop offset="50%" stopColor="var(--take)" stopOpacity="0" />
                  <stop offset="50%" stopColor="var(--tax)" stopOpacity="0" />
                  <stop offset="100%" stopColor="var(--tax)" stopOpacity="0.35" />
                </linearGradient>
              </defs>
              <line x1="0" x2={W} y1={H / 2} y2={H / 2} stroke="var(--line)" strokeWidth="2" />
              <path d={area} fill="url(#gain)" />
              <path d={path} fill="none" stroke="var(--ink)" strokeWidth="2.5" strokeLinejoin="round" />
              <line x1={x(here)} x2={x(here)} y1="6" y2={H - 6} stroke="var(--gold)" strokeWidth="2" strokeDasharray="4 4" className="transition-all duration-500" />
              <circle cx={x(here)} cy={y(delta)} r="7" fill="var(--gold)" stroke="var(--surface)" strokeWidth="3" className="transition-all duration-500" />
              {[300, 1000, 5000, 20000, 100000].map((c) => (
                <text key={c} x={x(cedisToSlider(c))} y={H + 18} fontSize="13" fill="var(--faint)" textAnchor={c === 300 ? "start" : c === 100000 ? "end" : "middle"}>
                  {c >= 1000 ? `${c / 1000}k` : c}
                </text>
              ))}
              <text x="4" y="16" fontSize="12" fill="var(--take)">better off</text>
              <text x="4" y={H - 6} fontSize="12" fill="var(--tax)">worse off</text>
            </svg>
            <p className="mt-2 text-sm text-faint">
              The gold marker is you. The most anyone gains is about GH₵ {formatCedis(Math.max(...points.map((p) => p.d)))} a month.
            </p>
          </Card>
        </div>
      </div>
    </section>
  );
}

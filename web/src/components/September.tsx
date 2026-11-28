import { useMemo } from "react";
import { cedisToSlider, formatCedis, netFor, run, sliderToCedis, type Inputs } from "../lib/pay";
import { Section, cx } from "./ui";

const OLD = "2026-08-31";
const NEW = "2026-09-30";

export function September({ inputs }: { inputs: Inputs }) {
  const before = run(inputs, OLD).slip;
  const after = run(inputs, NEW).slip;

  const points = useMemo(() => {
    const out: { pos: number; d: number }[] = [];
    for (let pos = 0; pos <= 1000; pos += 10) {
      const basic = sliderToCedis(pos) * 100;
      out.push({ pos, d: netFor(basic, NEW) - netFor(basic, OLD) });
    }
    return out;
  }, []);
  const maxAbs = Math.max(...points.map((p) => Math.abs(p.d)), 1);
  const W = 560;
  const H = 120;
  const y = (d: number) => H / 2 - (d / maxAbs) * (H / 2 - 10);
  const x = (pos: number) => (pos / 1000) * W;
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(p.pos).toFixed(1)},${y(p.d).toFixed(1)}`).join(" ");
  const here = cedisToSlider(inputs.basic / 100);
  const delta = before && after ? after.net - before.net : 0;
  const best = Math.max(...points.map((p) => p.d));

  const rows: [string, number | undefined, number | undefined][] = [
    ["Gross pay", before?.gross, after?.gross],
    ["SSNIT", before?.ssnit_employee, after?.ssnit_employee],
    ["PAYE", before?.total_tax, after?.total_tax],
    ["Take-home", before?.net, after?.net],
  ];

  return (
    <Section
      id="september"
      n={2}
      title="What changed on 1 September"
      lede="GRA moved the PAYE bands mid-year. The tax-free first GH₵ 490 a month became GH₵ 588, and the higher steps moved too."
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[420px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-ink text-left text-xs text-faint">
              <th scope="col" className="py-2 pr-4 font-medium">This payslip</th>
              <th scope="col" className="py-2 pr-4 text-right font-medium">Until 31 Aug</th>
              <th scope="col" className="py-2 pr-4 text-right font-medium">From 1 Sept</th>
              <th scope="col" className="py-2 text-right font-medium">Difference</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, a, b]) => {
              const d = a !== undefined && b !== undefined ? b - a : 0;
              const isNet = label === "Take-home";
              return (
                <tr key={label} className={cx("border-b border-rule", isNet && "font-semibold")}>
                  <td className="py-2 pr-4">{label}</td>
                  <td className="num py-2 pr-4 text-right">{a !== undefined ? formatCedis(a) : "–"}</td>
                  <td className="num py-2 pr-4 text-right">{b !== undefined ? formatCedis(b) : "–"}</td>
                  <td className={cx("num py-2 text-right", d > 0 && (isNet ? "text-keep" : "text-tax"), d < 0 && (isNet ? "text-tax" : "text-keep"))}>
                    {d === 0 ? "–" : `${d > 0 ? "+" : "−"}${formatCedis(Math.abs(d))}`}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-soft">
        {delta === 0
          ? "At this salary, take-home pay is the same under both tables."
          : `At this salary you take home GH₵ ${formatCedis(Math.abs(delta))} ${delta > 0 ? "more" : "less"} a month, about GH₵ ${formatCedis(Math.abs(delta) * 12)} a year.`}
      </p>

      <figure className="mt-8">
        <figcaption className="mb-2 text-sm text-ink">Change in monthly take-home, by basic salary</figcaption>
        <svg viewBox={`0 0 ${W} ${H + 22}`} className="w-full max-w-[640px]" role="img" aria-label={`Salaries up to about GH₵ 4,000 gain up to GH₵ ${formatCedis(best)} a month; higher salaries lose a little.`}>
          <line x1="0" x2={W} y1={H / 2} y2={H / 2} stroke="var(--rule-strong)" strokeWidth="1" />
          <path d={path} fill="none" stroke="var(--ink)" strokeWidth="1.5" strokeLinejoin="round" />
          <line x1={x(here)} x2={x(here)} y1="0" y2={H} stroke="var(--faint)" strokeWidth="1" strokeDasharray="2 3" />
          <circle cx={x(here)} cy={y(delta)} r="4" fill="var(--sheet)" stroke="var(--ink)" strokeWidth="1.5" />
          {[300, 1000, 5000, 20000, 100000].map((c) => (
            <text key={c} x={x(cedisToSlider(c))} y={H + 16} fontSize="11" fontFamily="var(--font-mono)" fill="var(--faint)" textAnchor={c === 300 ? "start" : c === 100000 ? "end" : "middle"}>
              {c >= 1000 ? `${c / 1000}k` : c}
            </text>
          ))}
          <text x="2" y="11" fontSize="11" fill="var(--faint)">↑ better off</text>
          <text x="2" y={H - 3} fontSize="11" fill="var(--faint)">↓ worse off</text>
        </svg>
      </figure>
      <p className="mt-3 text-xs text-faint">
        The pre-September table is taken from republished GRA figures that have not yet been checked against GRA itself, so treat the
        comparison as a close estimate.
      </p>
    </Section>
  );
}

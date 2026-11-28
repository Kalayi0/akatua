import { useMemo, useState } from "react";
import { cedisToSlider, formatCedis, netFor, run, sliderToCedis, type Inputs } from "../../lib/pay";
import { Cedis, Segmented, cx } from "../ui";

const OLD = "2026-08-31";
const NEW = "2026-09-30";

export function SeptemberPanel({ inputs }: { inputs: Inputs }) {
  const [which, setWhich] = useState<"old" | "new">("new");
  const before = run(inputs, OLD).slip;
  const after = run(inputs, NEW).slip;
  const shown = which === "old" ? before : after;
  const delta = before && after ? after.net - before.net : 0;

  const points = useMemo(() => {
    const out: { pos: number; d: number }[] = [];
    for (let pos = 0; pos <= 1000; pos += 10) {
      const b = sliderToCedis(pos) * 100;
      out.push({ pos, d: netFor(b, NEW) - netFor(b, OLD) });
    }
    return out;
  }, []);
  const maxAbs = Math.max(...points.map((p) => Math.abs(p.d)), 1);
  const W = 600, H = 160;
  const y = (d: number) => H / 2 - (d / maxAbs) * (H / 2 - 12);
  const x = (pos: number) => (pos / 1000) * W;
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(p.pos).toFixed(1)},${y(p.d).toFixed(1)}`).join(" ");
  const here = cedisToSlider(inputs.basic / 100);

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,360px)_1fr]">
      <div>
        <Segmented
          label="Tax table"
          size="sm"
          value={which}
          onChange={setWhich}
          options={[
            { value: "old", label: "Until 31 Aug" },
            { value: "new", label: "From 1 Sept" },
          ]}
          className="w-max"
        />
        <p className="mt-6 text-sm text-ink-2">Take-home on this payslip</p>
        <p className="font-display text-5xl font-extrabold tracking-tight text-ink">{shown ? <Cedis value={shown.net} /> : "—"}</p>
        <p className="mt-1 text-sm text-ink-3">PAYE {shown ? `GH₵ ${formatCedis(shown.total_tax)}` : "—"}</p>
        <p
          className={cx(
            "mt-6 inline-flex rounded-full px-4 py-2 font-display text-lg font-bold",
            delta > 0 ? "bg-keep/15 text-keep" : delta < 0 ? "bg-paye/15 text-paye" : "bg-well text-ink-2",
          )}
        >
          {delta === 0 ? "No change at this salary" : <><Cedis value={delta} sign />&nbsp;a month since Sept</>}
        </p>
      </div>
      <figure>
        <figcaption className="mb-3 text-sm font-semibold text-ink">Who gained, who lost · change in monthly take-home by basic salary</figcaption>
        <svg viewBox={`0 0 ${W} ${H + 24}`} className="w-full" role="img" aria-label="Salaries up to about GH₵ 4,000 gain up to GH₵ 11 a month; higher salaries lose a little.">
          <rect x="0" y="0" width={W} height={H / 2} fill="var(--keep)" opacity="0.07" rx="10" />
          <rect x="0" y={H / 2} width={W} height={H / 2} fill="var(--paye)" opacity="0.07" rx="10" />
          <line x1="0" x2={W} y1={H / 2} y2={H / 2} stroke="var(--line)" strokeWidth="2" />
          <path d={line} fill="none" stroke="var(--ink)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
          <g style={{ transform: `translate(${x(here)}px, ${y(delta)}px)`, transition: "transform 0.6s var(--ease-spring)" }}>
            <circle r="9" fill="var(--marigold)" stroke="var(--card)" strokeWidth="3" />
          </g>
          <text x="10" y="20" fontSize="13" fontWeight="600" fill="var(--keep)">better off</text>
          <text x="10" y={H - 10} fontSize="13" fontWeight="600" fill="var(--paye)">worse off</text>
          {[300, 1000, 5000, 20000, 100000].map((c) => (
            <text key={c} x={x(cedisToSlider(c))} y={H + 18} fontSize="12" fill="var(--ink-3)" textAnchor={c === 300 ? "start" : c === 100000 ? "end" : "middle"}>
              {c >= 1000 ? `${c / 1000}k` : c}
            </text>
          ))}
        </svg>
        <p className="mt-3 text-xs text-ink-3">
          The marigold dot is you. The pre-September table comes from republished GRA figures not yet checked against GRA itself, so read this as a close estimate.
        </p>
      </figure>
    </div>
  );
}

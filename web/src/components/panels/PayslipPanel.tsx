import { Check, Copy, Printer } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { Slip } from "../../lib/akatua.js";
import { formatCedis, monthName } from "../../lib/pay";
import { Cedis, cx } from "../ui";

function Row({ label, note, children, strong, dot }: { label: string; note?: string; children: ReactNode; strong?: boolean; dot?: string }) {
  return (
    <div className={cx("flex items-start justify-between gap-4 py-3", strong ? "border-t-2 border-ink" : "border-t border-line")}>
      <div>
        <p className={cx("flex items-center gap-2", strong ? "font-semibold text-ink" : "text-ink-2")}>
          {dot && <span className={cx("h-2.5 w-2.5 rounded-full", dot)} />}
          {label}
        </p>
        {note && <p className="text-xs text-ink-3">{note}</p>}
      </div>
      <p className={cx("font-display text-lg", strong ? "font-bold text-ink" : "font-medium text-ink")}>{children}</p>
    </div>
  );
}

function text(slip: Slip) {
  const p = slip.pay;
  const l = (a: string, v: number, neg = false) => `${a.padEnd(22)}${((neg && v ? "-" : "") + formatCedis(v)).padStart(14)}`;
  const out = [`Payslip, ${monthName(p.pay_date)}`, "", l("Basic salary", p.basic)];
  if (p.allowances) out.push(l("Allowances", p.allowances));
  if (p.bonus) out.push(l("Bonus", p.bonus));
  if (p.overtime) out.push(l("Overtime", p.overtime));
  out.push(l("Gross pay", slip.gross), l("SSNIT 5.5%", slip.ssnit_employee, true));
  if (p.tier3) out.push(l("Tier 3", p.tier3, true));
  out.push(l("PAYE", slip.paye, true));
  if (slip.bonus_tax) out.push(l("Tax on bonus", slip.bonus_tax, true));
  if (slip.overtime_tax) out.push(l("Tax on overtime", slip.overtime_tax, true));
  out.push(l("NET PAY", slip.net), "", `Worked out with Akatua: ${location.origin}${location.pathname}`);
  return out.join("\n");
}

export function PayslipPanel({ slip }: { slip: Slip }) {
  const [copied, setCopied] = useState(0);
  const p = slip.pay;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text(slip));
      setCopied((n) => n + 1);
    } catch {
      /* clipboard blocked: nothing to celebrate */
    }
  };
  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div>
        <p className="text-xs font-bold tracking-[0.18em] text-ink-3">EARNINGS</p>
        <Row label="Basic salary"><Cedis value={p.basic} symbol={false} /></Row>
        {p.allowances > 0 && <Row label="Allowances"><Cedis value={p.allowances} symbol={false} /></Row>}
        {p.bonus > 0 && <Row label="Bonus"><Cedis value={p.bonus} symbol={false} /></Row>}
        {p.overtime > 0 && <Row label="Overtime"><Cedis value={p.overtime} symbol={false} /></Row>}
        <Row label="Gross pay" strong><Cedis value={slip.gross} symbol={false} /></Row>
      </div>
      <div>
        <p className="text-xs font-bold tracking-[0.18em] text-ink-3">DEDUCTIONS</p>
        <Row label="SSNIT, 5.5% of basic" dot="bg-ssnit"><Cedis value={slip.ssnit_employee} symbol={false} /></Row>
        {p.tier3 > 0 && <Row label="Tier 3" dot="bg-tier3"><Cedis value={p.tier3} symbol={false} /></Row>}
        <Row label="PAYE" dot="bg-paye" note={p.resident ? `on GH₵ ${formatCedis(slip.chargeable)} chargeable` : `25% flat on GH₵ ${formatCedis(slip.chargeable)}`}>
          <Cedis value={slip.paye} symbol={false} />
        </Row>
        {slip.bonus_tax > 0 && <Row label="Tax on bonus" dot="bg-flat" note={p.resident ? "5% flat" : "20% flat"}><Cedis value={slip.bonus_tax} symbol={false} /></Row>}
        {slip.overtime_tax > 0 && (
          <Row label="Tax on overtime" dot="bg-flat" note={p.resident ? "5%, then 10% past half of basic" : "20% flat"}>
            <Cedis value={slip.overtime_tax} symbol={false} />
          </Row>
        )}
        <Row label="Net pay" strong dot="bg-keep"><Cedis value={slip.net} /></Row>
      </div>

      <div className="flex flex-wrap items-center gap-3 lg:col-span-2">
        <button type="button" onClick={copy} className="press lift inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-card">
          <span key={copied} className={cx(copied > 0 && "animate-pop")}>{copied > 0 ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}</span>
          {copied > 0 ? "Copied" : "Copy payslip"}
        </button>
        <button type="button" onClick={() => window.print()} className="press inline-flex items-center gap-2 rounded-full border-2 border-line px-5 py-2.5 text-sm font-semibold text-ink hover:border-ink-3">
          <Printer className="h-4 w-4" /> Print
        </button>
        {(slip.lines.length > 0 || slip.warnings.length > 0) && (
          <ul className="w-full space-y-1 pt-2 text-sm text-ink-3">
            {slip.lines.map((l) => <li key={l.label}>• {l.label}: GH₵ {formatCedis(l.amount)}, {l.note}.</li>)}
            {slip.warnings.map((w) => <li key={w}>• {w} Treat it as close, not certain.</li>)}
          </ul>
        )}
      </div>
      {copied > 0 && (
        <div key={copied} role="status" className="fixed bottom-6 left-1/2 z-50 animate-toast rounded-full bg-ink px-5 py-3 text-sm font-semibold text-card shadow-xl">
          Payslip copied. Paste it into WhatsApp.
        </div>
      )}
    </div>
  );
}

import type { Slip } from "../lib/akatua.js";
import { formatCedis, monthName } from "../lib/pay";

/** What comes out of the printer: one A4 payslip, black on white, whatever
 * the screen theme. The page itself is hidden when printing. */

const money = (p: number) => formatCedis(p);
const pct = (perMille: number) => `${(perMille / 10).toLocaleString("en-GH")}%`;

function Line({ label, note, value, minus }: { label: string; note?: string; value: number; minus?: boolean }) {
  return (
    <tr>
      <td>
        {label}
        {note && <span className="ps-note">{note}</span>}
      </td>
      <td className="ps-num">{minus && value ? `−${money(value)}` : money(value)}</td>
    </tr>
  );
}

export function PrintSlip({ slip }: { slip: Slip | null }) {
  if (!slip) {
    return (
      <div className="pslip">
        <p>Enter a salary in the calculator first, then print.</p>
      </div>
    );
  }
  const p = slip.pay;
  const today = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const deductions = slip.gross - slip.net;
  // `taxed` is the slice of chargeable income that falls in the band; the
  // tax on it is unrounded here, as the engine rounds PAYE once at the end.
  const bands = slip.bands
    .filter((b) => b.taxed > 0)
    .map((b) => ({ ...b, tax: Math.round((b.taxed * b.perMille) / 1000) }));

  return (
    <article className="pslip">
      <div className="kente ps-stripe" />
      <header className="ps-head">
        <div>
          <p className="ps-brand">
            akatua<span>.</span>
          </p>
          <p className="ps-sub">Ghana PAYE and SSNIT calculator</p>
        </div>
        <div className="ps-right">
          <p className="ps-title">Payslip</p>
          <p className="ps-sub">{monthName(p.pay_date)}</p>
        </div>
      </header>

      <div className="ps-cols">
        <table className="ps-table">
          <thead>
            <tr>
              <th>Earnings</th>
              <th className="ps-num">GH₵</th>
            </tr>
          </thead>
          <tbody>
            <Line label="Basic salary" value={p.basic} />
            {p.allowances > 0 && <Line label="Allowances" value={p.allowances} />}
            {p.bonus > 0 && <Line label="Bonus" value={p.bonus} />}
            {p.overtime > 0 && <Line label="Overtime" value={p.overtime} />}
          </tbody>
          <tfoot>
            <tr>
              <td>Gross pay</td>
              <td className="ps-num">{money(slip.gross)}</td>
            </tr>
          </tfoot>
        </table>

        <table className="ps-table">
          <thead>
            <tr>
              <th>Deductions</th>
              <th className="ps-num">GH₵</th>
            </tr>
          </thead>
          <tbody>
            <Line label="SSNIT" note="5.5% of basic" value={slip.ssnit_employee} />
            {p.tier3 > 0 && <Line label="Tier 3 pension" value={p.tier3} />}
            <Line
              label="PAYE"
              note={p.resident ? `on ${money(slip.chargeable)} chargeable` : `25% flat on ${money(slip.chargeable)}`}
              value={slip.paye}
            />
            {slip.bonus_tax > 0 && <Line label="Tax on bonus" note={p.resident ? "5% flat" : "20% flat"} value={slip.bonus_tax} />}
            {slip.overtime_tax > 0 && <Line label="Tax on overtime" value={slip.overtime_tax} />}
          </tbody>
          <tfoot>
            <tr>
              <td>Total deductions</td>
              <td className="ps-num">{money(deductions)}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="ps-net">
        <span>Net pay</span>
        <strong>GH₵ {money(slip.net)}</strong>
      </div>

      {p.resident && bands.length > 0 && (
        <section className="ps-section">
          <h2>How the PAYE was worked out</h2>
          <table className="ps-table ps-bands">
            <thead>
              <tr>
                <th>Chargeable income in band</th>
                <th className="ps-num">Rate</th>
                <th className="ps-num">Tax</th>
              </tr>
            </thead>
            <tbody>
              {bands.map((b) => (
                <tr key={b.lower}>
                  <td>
                    {money(b.taxed)}
                    <span className="ps-note">
                      {b.upper === null ? `above ${money(b.lower)}` : `${money(b.lower)} to ${money(b.upper)}`}
                    </span>
                  </td>
                  <td className="ps-num">{pct(b.perMille)}</td>
                  <td className="ps-num">{money(b.tax)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={2}>PAYE</td>
                <td className="ps-num">{money(slip.paye)}</td>
              </tr>
            </tfoot>
          </table>
        </section>
      )}

      <section className="ps-section">
        <h2>Paid by the employer, on top</h2>
        <table className="ps-table">
          <tbody>
            <Line label="SSNIT" note="13% of basic" value={slip.ssnit_employer} />
            <tr>
              <td>Total cost of this payslip</td>
              <td className="ps-num">{money(slip.employer_cost)}</td>
            </tr>
          </tbody>
        </table>
      </section>

      {(slip.lines.length > 0 || slip.warnings.length > 0) && (
        <ul className="ps-notes">
          {slip.lines.map((l) => (
            <li key={l.label}>
              {l.label}: GH₵ {money(l.amount)}, {l.note}.
            </li>
          ))}
          {slip.warnings.map((w) => (
            <li key={w}>{w} Treat it as close, not certain.</li>
          ))}
        </ul>
      )}

      <footer className="ps-foot">
        Worked out on {today}
        {slip.table ? ` from GRA's PAYE table (${slip.table.name})` : ""}. An estimate, not tax advice. kalayi0.github.io/akatua
      </footer>
    </article>
  );
}

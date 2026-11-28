import { useState } from "react";
import type { Slip } from "../lib/akatua.js";
import { formatCedis } from "../lib/pay";
import { Money, Section, inputClass, cx } from "./ui";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function Payroll({ slip }: { slip: Slip | null }) {
  const [staff, setStaff] = useState(10);
  if (!slip) return null;
  const n = Math.max(1, Math.min(10000, staff || 1));
  const [y, m] = slip.pay.pay_date.split("-").map(Number);
  const due = `15 ${MONTHS[m % 12]}${m === 12 ? ` ${y + 1}` : ""}`;

  const rows: [string, number, string?][] = [
    ["Gross pay", slip.gross * n],
    ["Employer SSNIT (13%)", slip.ssnit_employer * n],
    ["Cost of the payroll", slip.employer_cost * n],
    ["PAYE to remit to GRA", slip.total_tax * n, `by ${due}`],
    ["Tier 1 to SSNIT (13.5%)", slip.tier1 * n],
    ["Tier 2 to your trustee (5%)", slip.tier2 * n],
    ["Paid out to staff", slip.net * n],
  ];

  return (
    <Section
      id="payroll"
      n={4}
      title="For employers"
      lede="A worker costs more than their gross pay. Multiply this payslip across your staff to see the month."
    >
      <p className="flex flex-wrap items-center gap-2 text-ink">
        <label htmlFor="staff">If</label>
        <input
          id="staff"
          type="number"
          min={1}
          max={10000}
          value={staff}
          onChange={(e) => setStaff(Number(e.target.value))}
          className={cx(inputClass, "w-24")}
        />
        <span>people were on this payslip, the month would look like this:</span>
      </p>
      <table className="mt-4 w-full max-w-xl border-collapse text-sm">
        <tbody>
          {rows.map(([label, v, note]) => (
            <tr key={label} className={cx("border-b border-rule", label === "Cost of the payroll" && "border-b-ink font-semibold")}>
              <td className="py-2 pr-4">
                {label} {note && <span className="text-faint">{note}</span>}
              </td>
              <td className="py-2 text-right">
                <Money value={v} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-xs text-faint">Per person: cost {formatCedis(slip.employer_cost)}, PAYE {formatCedis(slip.total_tax)}.</p>
    </Section>
  );
}

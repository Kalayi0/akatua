import { Building2, CalendarClock, Landmark, PiggyBank } from "lucide-react";
import { useState } from "react";
import type { Slip } from "../lib/akatua.js";
import { Card, Money, SectionHeading } from "./ui";

export function Employer({ slip }: { slip: Slip | null }) {
  const [staff, setStaff] = useState(10);
  if (!slip) return null;
  const tiles = [
    { icon: Building2, label: "Monthly payroll cost", value: slip.employer_cost * staff, note: "gross pay plus employer SSNIT" },
    { icon: Landmark, label: "PAYE to remit to GRA", value: slip.total_tax * staff, note: "by the 15th of next month" },
    { icon: PiggyBank, label: "To SSNIT, Tier 1", value: slip.tier1 * staff, note: "13.5% of basic" },
    { icon: CalendarClock, label: "To your Tier 2 trustee", value: slip.tier2 * staff, note: "5% of basic" },
  ];
  return (
    <section id="employer" aria-labelledby="emp-title" className="bg-sunk/60 py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading id="emp-title" eyebrow="For employers" title="What the payroll really costs.">
          Each worker costs more than their gross pay. Slide the headcount to see the month's bill,
          if everyone earned this payslip.
        </SectionHeading>
        <Card>
          <div className="flex flex-wrap items-center gap-4">
            <label htmlFor="staff" className="text-sm font-semibold text-ink">
              Staff on this salary
            </label>
            <input
              id="staff"
              type="range"
              min={1}
              max={200}
              value={staff}
              onChange={(e) => setStaff(Number(e.target.value))}
              className="slider max-w-sm flex-1"
              style={{ ["--fill" as string]: `${((staff - 1) / 199) * 100}%` }}
            />
            <span className="tabular min-w-16 rounded-lg bg-gold-soft px-3 py-1.5 text-center font-serif text-xl font-semibold text-ink">
              {staff}
            </span>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {tiles.map(({ icon: Icon, label, value, note }) => (
              <div key={label} className="group rounded-xl border border-line bg-paper p-4 transition-all duration-300 hover:-translate-y-1 hover:border-gold/60 hover:shadow-lg">
                <Icon className="h-5 w-5 text-gold transition-transform duration-300 group-hover:scale-110" />
                <p className="mt-3 text-sm text-faint">{label}</p>
                <p className="mt-1 font-serif text-2xl font-semibold text-ink">
                  <Money value={value} symbol />
                </p>
                <p className="mt-1 text-xs text-faint">{note}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </section>
  );
}

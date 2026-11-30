// The payslip calculation, for the browser.
//
// This mirrors src/akatua/payslip.py step for step. It holds no rates of its
// own: they come from src/data/rates.json, which `python -m akatua.export` writes
// from the Python tables. tests/web.test.mjs checks this file against 400
// payslips the Python worked out, so the two cannot quietly disagree.
//
// Money is integer pesewas throughout, and rates are parts per thousand
// (17.5% is 175), so every product is an exact integer and rounding happens
// once, half up, exactly where the Python rounds.

/** Largest amount accepted, in pesewas: GH₵ 100 million. Keeps every product
 * below Number.MAX_SAFE_INTEGER with room to spare. */
export const MAX_PESEWAS = 100_000_000_00;

export class AmountError extends Error {}
export class NoTableError extends Error {}

const AMOUNT = /^(-)?(\d+)(?:\.(\d{1,2}))?$/;
const PREFIXES = ["GH₵", "GH¢", "GHS", "GHC", "₵", "¢"];

/** "1,234.5" or "GH₵ 1234.50" → 123450. A third decimal is refused, not rounded. */
export function parseCedis(text) {
  let cleaned = String(text).trim();
  for (const prefix of PREFIXES) {
    if (cleaned.toUpperCase().startsWith(prefix.toUpperCase())) {
      cleaned = cleaned.slice(prefix.length);
      break;
    }
  }
  cleaned = cleaned.replaceAll(",", "").replaceAll(" ", "");
  const m = AMOUNT.exec(cleaned);
  if (!m) throw new AmountError(`not an amount of cedis: ${JSON.stringify(text)}`);
  const pesewas = Number(m[2]) * 100 + Number((m[3] ?? "0").padEnd(2, "0"));
  if (!Number.isSafeInteger(pesewas)) throw new AmountError("that amount is too large");
  return m[1] ? -pesewas : pesewas;
}

/** 123450 → "1,234.50" */
export function formatCedis(pesewas, { symbol = false } = {}) {
  const sign = pesewas < 0 ? "-" : "";
  const abs = Math.abs(pesewas);
  const cedis = Math.floor(abs / 100).toLocaleString("en-GB");
  const body = `${sign}${cedis}.${String(abs % 100).padStart(2, "0")}`;
  return symbol ? `GH₵ ${body}` : body;
}

/** numerator / 1000, rounded to the nearest whole pesewa, halves up. */
function roundPerMille(numerator) {
  if (numerator < 0) return -roundPerMille(-numerator);
  const whole = Math.floor(numerator / 1000);
  const rem = numerator - whole * 1000;
  return whole + (2 * rem >= 1000 ? 1 : 0);
}

const at = (perMille, amount) => roundPerMille(perMille * amount);

export function residentTableFor(rates, isoDate) {
  const table = rates.resident_tables.find(
    (t) => t.effective_from <= isoDate && (t.effective_to === null || isoDate <= t.effective_to),
  );
  if (!table) throw new NoTableError(`no PAYE table covers ${isoDate}`);
  return table;
}

export function insurableCapFor(rates, isoDate) {
  const year = Number(isoDate.slice(0, 4));
  const cap = rates.insurable_caps.find((c) => c.year === year);
  if (!cap) throw new NoTableError(`no SSNIT maximum insurable earnings for ${year}`);
  return cap;
}

/** Split chargeable income across the bands, lowest first; only bands reached. */
export function chargeByBand(chargeable, bands) {
  const charges = [];
  let lower = 0;
  let remaining = chargeable;
  for (const band of bands) {
    if (remaining <= 0) break;
    const taxed = band.width === null ? remaining : Math.min(remaining, band.width);
    const upper = band.width === null ? null : lower + band.width;
    charges.push({ lower, upper, perMille: band.per_mille, taxed });
    remaining -= taxed;
    if (upper !== null) lower = upper;
  }
  return charges;
}

const AMOUNT_FIELDS = [
  "basic",
  "allowances",
  "bonus",
  "overtime",
  "tier3",
  "bonus_paid_earlier_this_year",
];

/**
 * One employee, one month. `pay` uses the same field names as the Python
 * Pay class; amounts in pesewas, pay_date as "YYYY-MM-DD".
 */
export function compute(rates, pay) {
  for (const f of AMOUNT_FIELDS) {
    const v = pay[f] ?? 0;
    if (!Number.isSafeInteger(v) || v < 0) throw new AmountError(`${f} cannot be negative`);
    if (v > MAX_PESEWAS) throw new AmountError(`${f} is larger than akatua handles`);
  }
  const p = Object.fromEntries(AMOUNT_FIELDS.map((f) => [f, pay[f] ?? 0]));
  const resident = pay.resident ?? true;
  const junior = pay.junior_staff ?? false;
  const r = rates.per_mille;
  const lines = [];
  const warnings = [];
  const gross = p.basic + p.allowances + p.bonus + p.overtime;

  // 1. SSNIT, on basic salary up to maximum insurable earnings
  const cap = insurableCapFor(rates, pay.pay_date);
  const insurable = Math.min(p.basic, cap.monthly);
  const ssnitEmployee = at(r.ssnit_employee_rate, insurable);
  const ssnitEmployer = at(r.ssnit_employer_rate, insurable);
  const tier1 = at(r.ssnit_tier1_rate, insurable);
  const tier2 = ssnitEmployee + ssnitEmployer - tier1;
  if (p.basic > cap.monthly) {
    lines.push({ label: "Basic above SSNIT cap", amount: p.basic - cap.monthly, note: "no SSNIT on this" });
  }
  if (p.basic > 0 && p.basic < cap.minimum) {
    warnings.push(
      `Basic is below SSNIT's minimum insurable earnings for ${cap.year} (GH₵${formatCedis(cap.minimum)}). SSNIT expects contributions on at least that.`,
    );
  }
  if (!cap.verified) {
    warnings.push(`The SSNIT cap for ${cap.year} has not been checked against SSNIT itself.`);
  }

  // 2. Tier 3 relief, up to 16.5% of basic
  const tier3Limit = at(r.tier3_deductible_of_basic, p.basic);
  const tier3Relief = Math.min(p.tier3, tier3Limit);
  if (p.tier3 > tier3Limit) {
    lines.push({ label: "Tier 3 above relief", amount: p.tier3 - tier3Limit, note: "over 16.5% of basic, taxed" });
  }

  // 3 & 4. Bonus and overtime
  let ordinaryExtra = 0;
  let bonusTax;
  let overtimeTax;
  if (resident) {
    const annualCap = at(r.bonus_cap_of_annual_basic, p.basic * 12);
    const room = Math.max(annualCap - p.bonus_paid_earlier_this_year, 0);
    const flatBonus = Math.min(p.bonus, room);
    bonusTax = at(r.bonus_rate, flatBonus);
    if (p.bonus > flatBonus) {
      ordinaryExtra += p.bonus - flatBonus;
      lines.push({ label: "Bonus above 15% of annual basic", amount: p.bonus - flatBonus, note: "graduated rates" });
    }

    const annualIncome = (p.basic + p.allowances + p.overtime) * 12;
    const qualifies = junior && annualIncome <= rates.overtime_annual_income_limit;
    if (qualifies) {
      const half = at(r.overtime_half_of_basic, p.basic);
      const within = Math.min(p.overtime, half);
      overtimeTax =
        at(r.overtime_rate_within_half, within) + at(r.overtime_rate_beyond_half, p.overtime - within);
    } else {
      overtimeTax = 0;
      ordinaryExtra += p.overtime;
      if (p.overtime) {
        const why = junior ? "income above GH₵ 18,000 a year" : "not junior staff";
        lines.push({ label: "Overtime at graduated rates", amount: p.overtime, note: why });
      }
    }
  } else {
    bonusTax = at(r.non_resident_bonus_overtime_rate, p.bonus);
    overtimeTax = at(r.non_resident_bonus_overtime_rate, p.overtime);
  }

  // 5. Ordinary income
  const chargeable = Math.max(p.basic + p.allowances + ordinaryExtra - ssnitEmployee - tier3Relief, 0);
  let bands = [];
  let paye;
  let table = null;
  if (resident) {
    table = residentTableFor(rates, pay.pay_date);
    bands = chargeByBand(chargeable, table.bands);
    paye = roundPerMille(bands.reduce((sum, b) => sum + b.taxed * b.perMille, 0));
    if (!table.verified) {
      warnings.push(`The PAYE table "${table.name}" has not been checked against GRA itself.`);
    }
  } else {
    paye = at(r.non_resident_rate, chargeable);
  }

  const net = gross - ssnitEmployee - p.tier3 - paye - bonusTax - overtimeTax;
  return {
    pay: { ...p, pay_date: pay.pay_date, resident, junior_staff: junior },
    gross,
    ssnit_employee: ssnitEmployee,
    ssnit_employer: ssnitEmployer,
    tier1,
    tier2,
    tier3_relief: tier3Relief,
    chargeable,
    paye,
    bonus_tax: bonusTax,
    overtime_tax: overtimeTax,
    net,
    employer_cost: gross + ssnitEmployer,
    total_tax: paye + bonusTax + overtimeTax,
    table,
    bands,
    lines,
    warnings,
  };
}

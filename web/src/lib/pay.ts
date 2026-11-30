// The page's bridge to the engine: rates, the inputs a person types, and the
// few derived questions the sections ask (the old table, the reverse search).

import { compute, formatCedis, type PayInput, type Rates, type Slip } from "./akatua.js";
import ratesJson from "../data/rates.json";

export const rates = ratesJson as Rates;

/** When every table and cap in rates.json was last read against GRA's and
 * SSNIT's own pages. Update it with the sources in src/akatua/rates.py. */
export const RATES_CHECKED = "30 November 2026";

export interface Inputs {
  month: string; // "YYYY-MM"
  basic: number; // pesewas
  allowances: number;
  bonus: number;
  bonusEarlier: number;
  overtime: number;
  tier3: number;
  junior: boolean;
  nonResident: boolean;
}

export function lastDayOf(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
}

export function toPay(i: Inputs, payDate = lastDayOf(i.month)): PayInput {
  return {
    pay_date: payDate,
    basic: i.basic,
    allowances: i.allowances,
    bonus: i.bonus,
    bonus_paid_earlier_this_year: i.bonusEarlier,
    overtime: i.overtime,
    tier3: i.tier3,
    junior_staff: i.junior,
    resident: !i.nonResident,
  };
}

export type Result = { slip: Slip; error: null } | { slip: null; error: string };

export function run(i: Inputs, payDate?: string): Result {
  try {
    return { slip: compute(rates, toPay(i, payDate)), error: null };
  } catch (e) {
    return { slip: null, error: e instanceof Error ? e.message : String(e) };
  }
}

/** Net pay for a plain basic salary, on a given date. */
export function netFor(basic: number, payDate: string): number {
  return compute(rates, { pay_date: payDate, basic }).net;
}

/**
 * The smallest basic salary (in whole pesewas) whose net pay reaches `target`,
 * with no allowances. Net pay only ever rises with salary, so a binary search
 * finds it exactly.
 */
export function basicForNet(target: number, payDate: string): number {
  let lo = 0;
  let hi = target * 2 + 100_000;
  while (netFor(hi, payDate) < target) hi *= 2;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (netFor(mid, payDate) >= target) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}

export const cedis = (p: number) => formatCedis(p, { symbol: true });
export { formatCedis };

const MONTHS = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
export const monthName = (isoDate: string) => MONTHS.format(new Date(`${isoDate}T00:00:00Z`));

export function thisMonth(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/** Salary slider: a log scale from GH₵ 300 to GH₵ 100,000, so the low end
 * where most people are paid gets most of the travel. Positions 0–1000. */
const SLIDE_MIN = 300;
const SLIDE_MAX = 100_000;
export function sliderToCedis(pos: number): number {
  const v = SLIDE_MIN * Math.pow(SLIDE_MAX / SLIDE_MIN, pos / 1000);
  const step = v < 2_000 ? 10 : v < 20_000 ? 50 : 500;
  return Math.round(v / step) * step;
}
export function cedisToSlider(c: number): number {
  if (c <= SLIDE_MIN) return 0;
  if (c >= SLIDE_MAX) return 1000;
  return Math.round((1000 * Math.log(c / SLIDE_MIN)) / Math.log(SLIDE_MAX / SLIDE_MIN));
}

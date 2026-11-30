// Types for akatua.js. The engine stays plain JavaScript so the Node tests can
// import it with no build step; these declarations are what the page sees.

export const MAX_PESEWAS: number;
export class AmountError extends Error {}
export class NoTableError extends Error {}

export interface Band {
  width: number | null;
  per_mille: number;
}

export interface ResidentTable {
  name: string;
  effective_from: string;
  effective_to: string | null;
  bands: Band[];
  source: string;
  verified: boolean;
}

export interface Rates {
  resident_tables: ResidentTable[];
  insurable_caps: { year: number; monthly: number; minimum: number; source: string; verified: boolean }[];
  per_mille: Record<string, number>;
  overtime_annual_income_limit: number;
}

export interface PayInput {
  pay_date: string;
  basic?: number;
  allowances?: number;
  bonus?: number;
  overtime?: number;
  tier3?: number;
  resident?: boolean;
  junior_staff?: boolean;
  bonus_paid_earlier_this_year?: number;
}

export interface BandCharge {
  lower: number;
  upper: number | null;
  perMille: number;
  taxed: number;
}

export interface Slip {
  pay: Required<PayInput>;
  gross: number;
  ssnit_employee: number;
  ssnit_employer: number;
  tier1: number;
  tier2: number;
  tier3_relief: number;
  chargeable: number;
  paye: number;
  bonus_tax: number;
  overtime_tax: number;
  net: number;
  employer_cost: number;
  total_tax: number;
  table: ResidentTable | null;
  bands: BandCharge[];
  lines: { label: string; amount: number; note: string }[];
  warnings: string[];
}

export function parseCedis(text: string): number;
export function formatCedis(pesewas: number, opts?: { symbol?: boolean }): string;
export function residentTableFor(rates: Rates, isoDate: string): ResidentTable;
export function insurableCapFor(rates: Rates, isoDate: string): Rates["insurable_caps"][number];
export function chargeByBand(chargeable: number, bands: Band[]): BandCharge[];
export function compute(rates: Rates, pay: PayInput): Slip;

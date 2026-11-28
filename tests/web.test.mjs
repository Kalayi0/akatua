// The browser calculator must agree with the Python, to the pesewa.
//   node --test tests/
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { AmountError, NoTableError, compute, formatCedis, parseCedis } from "../web/src/lib/akatua.js";

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const rates = read("../web/src/data/rates.json");
const cases = read("./data/cases.json");

const FIELDS = Object.keys(cases[0].slip);

test(`agrees with the Python on all ${cases.length} worked payslips`, () => {
  for (const [i, c] of cases.entries()) {
    const slip = compute(rates, c.pay);
    for (const f of FIELDS) {
      assert.equal(slip[f], c.slip[f], `case ${i}: ${f}`);
    }
    assert.deepEqual(
      slip.bands.map((b) => [b.lower, b.upper, b.taxed]),
      c.bands,
      `case ${i}: bands`,
    );
    assert.equal(slip.warnings.length, c.warnings, `case ${i}: warnings`);
  }
});

test("the example from the README", () => {
  const slip = compute(rates, { pay_date: "2026-10-31", basic: 500000, allowances: 100000 });
  assert.equal(formatCedis(slip.net), "4,689.25");
  assert.equal(formatCedis(slip.paye), "1,035.75");
});

test("parses what people type", () => {
  assert.equal(parseCedis("GH₵ 1,234.5"), 123450);
  assert.equal(parseCedis("3,166.67"), 316667);
  for (const bad of ["", "abc", "1.234", "12.", "1e3"]) {
    assert.throws(() => parseCedis(bad), AmountError, bad);
  }
});

test("formats round-trip", () => {
  for (const p of [0, 5, 99, 100, 123456789, -310]) {
    assert.equal(parseCedis(formatCedis(p)), p);
  }
});

test("refuses negatives, absurd amounts and dates with no table", () => {
  assert.throws(() => compute(rates, { pay_date: "2026-10-31", basic: -1 }), AmountError);
  assert.throws(() => compute(rates, { pay_date: "2026-10-31", basic: 1e13 }), AmountError);
  assert.throws(() => compute(rates, { pay_date: "2023-06-30", basic: 100000 }), NoTableError);
});

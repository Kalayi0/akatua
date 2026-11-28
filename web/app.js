// Wires the form to the calculation. Recomputes on every keystroke: there is
// no submit, because the answer is the point and nothing needs sending.

import { AmountError, NoTableError, compute, formatCedis, parseCedis } from "./akatua.js";

const $ = (id) => document.getElementById(id);
const AMOUNTS = ["basic", "allowances", "bonus", "bonus_paid_earlier_this_year", "overtime", "tier3"];
const MONTHS = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

let rates = null;
let lastSlip = null;

function lastDayOf(monthValue) {
  const [y, m] = monthValue.split("-").map(Number);
  const d = new Date(Date.UTC(y, m, 0));
  return d.toISOString().slice(0, 10);
}

function monthName(isoDate) {
  return MONTHS.format(new Date(`${isoDate}T00:00:00Z`));
}

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") node.className = v;
    else node.setAttribute(k, v);
  }
  for (const c of children) {
    if (c !== null && c !== undefined && c !== false) node.append(c);
  }
  return node;
}

const pct = (perMille) => `${(perMille / 10).toLocaleString("en-GB", { maximumFractionDigits: 1 })}%`;

function row(label, amount, { cls = "", note = "", negative = false } = {}) {
  const th = el("th", { scope: "row" }, label, note ? el("span", { class: "note" }, note) : null);
  const td = el("td", {}, (negative && amount ? "−" : "") + formatCedis(amount));
  return el("tr", cls ? { class: cls } : {}, th, td);
}

/** Read the form. Returns {pay} or {errors}; an empty field counts as zero. */
function readForm() {
  const errors = {};
  const pay = { pay_date: lastDayOf($("month").value) };
  for (const name of AMOUNTS) {
    const text = $(name).value.trim();
    if (!text) {
      pay[name] = 0;
      continue;
    }
    try {
      const v = parseCedis(text);
      if (v < 0) throw new AmountError("cannot be negative");
      pay[name] = v;
    } catch (e) {
      errors[name] =
        e.message === "cannot be negative"
          ? "This cannot be negative."
          : "Type an amount in cedis, like 2,500 or 2500.50.";
    }
  }
  pay.junior_staff = $("junior_staff").checked;
  pay.resident = !$("non_resident").checked;
  return { pay, errors };
}

function showErrors(errors) {
  for (const name of AMOUNTS) {
    const msg = errors[name] ?? "";
    $(`${name}-error`).textContent = msg;
    $(name).setAttribute("aria-invalid", msg ? "true" : "false");
  }
}

function hideResult(message) {
  lastSlip = null;
  $("summary").replaceChildren(el("p", { class: "placeholder" }, message));
  for (const id of ["slip-card", "bands-card", "employer-card"]) $(id).hidden = true;
  $("notes").replaceChildren();
}

function render(slip) {
  lastSlip = slip;
  const p = slip.pay;

  // The answer first
  $("summary").replaceChildren(
    el("p", { class: "net-label" }, `Take-home pay, ${monthName(p.pay_date)}`),
    el("p", { class: "net" }, formatCedis(slip.net, { symbol: true })),
    el(
      "ul",
      { class: "chips" },
      el("li", {}, "Gross ", el("strong", {}, formatCedis(slip.gross))),
      el("li", {}, "Tax ", el("strong", {}, formatCedis(slip.total_tax))),
      el("li", {}, "SSNIT ", el("strong", {}, formatCedis(slip.ssnit_employee))),
    ),
  );

  // Payslip
  $("slip-month").textContent = `· ${monthName(p.pay_date)}${p.resident ? "" : " · non-resident"}`;
  const rows = [row("Basic salary", p.basic)];
  if (p.allowances) rows.push(row("Allowances", p.allowances));
  if (p.bonus) rows.push(row("Bonus", p.bonus));
  if (p.overtime) rows.push(row("Overtime", p.overtime));
  rows.push(row("Gross pay", slip.gross, { cls: "total" }));
  rows.push(row("SSNIT, employee 5.5%", slip.ssnit_employee, { cls: "deduct", negative: true }));
  if (p.tier3) rows.push(row("Tier 3 contribution", p.tier3, { cls: "deduct", negative: true }));
  rows.push(
    row("PAYE", slip.paye, {
      cls: "deduct",
      negative: true,
      note: p.resident
        ? `on ${formatCedis(slip.chargeable)} chargeable income`
        : `25% of ${formatCedis(slip.chargeable)} chargeable income`,
    }),
  );
  if (slip.bonus_tax) {
    rows.push(
      row("Tax on bonus", slip.bonus_tax, {
        cls: "deduct",
        negative: true,
        note: p.resident ? "5% flat" : "20% flat, non-resident",
      }),
    );
  }
  if (slip.overtime_tax) {
    rows.push(
      row("Tax on overtime", slip.overtime_tax, {
        cls: "deduct",
        negative: true,
        note: p.resident ? "5% up to half of basic, 10% beyond" : "20% flat, non-resident",
      }),
    );
  }
  rows.push(row("Net pay", slip.net, { cls: "total" }));
  $("slip").replaceChildren(el("tbody", {}, ...rows));
  $("slip-card").hidden = false;
  $("copied").textContent = "";

  // Working
  if (slip.bands.length) {
    $("bands-intro").textContent =
      `${slip.table.name}. Each slice of the ${formatCedis(slip.chargeable)} is taxed at its own rate.`;
    const body = slip.bands.map((b) => {
      const span = `${formatCedis(b.lower)} – ${b.upper === null ? "and above" : formatCedis(b.upper)}`;
      // Each band's tax is shown to the pesewa; the total below is summed
      // exactly first and rounded once, so it can differ from these by a pesewa.
      const tax = Math.round((b.taxed * b.perMille) / 1000);
      return el(
        "tr",
        {},
        el("td", {}, span),
        el("td", { class: "rate" }, pct(b.perMille)),
        el("td", { class: "num" }, formatCedis(b.taxed)),
        el("td", { class: "num" }, formatCedis(tax)),
      );
    });
    body.push(
      el(
        "tr",
        {},
        el("td", { colspan: "3" }, el("strong", {}, "PAYE, rounded once to the pesewa")),
        el("td", { class: "num" }, el("strong", {}, formatCedis(slip.paye))),
      ),
    );
    $("bands").tBodies[0].replaceChildren(...body);
    $("bands-card").hidden = false;
  } else {
    $("bands-card").hidden = true;
  }

  // Employer
  $("employer").replaceChildren(
    el(
      "tbody",
      {},
      row("Gross pay", slip.gross),
      row("SSNIT, employer 13%", slip.ssnit_employer),
      row("Cost to employer", slip.employer_cost, { cls: "total" }),
      row("Pension paid over, 18.5%", slip.tier1 + slip.tier2, { note: "employee and employer together" }),
      row("to SSNIT, Tier 1 (13.5%)", slip.tier1, { cls: "sub" }),
      row("to Tier 2 trustee (5%)", slip.tier2, { cls: "sub" }),
      row("PAYE to remit to GRA", slip.total_tax, { note: "by the 15th of next month" }),
    ),
  );
  $("employer-card").hidden = false;

  // Notes
  const notes = [
    ...slip.lines.map((l) =>
      el("div", { class: "note-card info" }, el("p", {}, `${l.label}: GH₵ ${formatCedis(l.amount)} — ${l.note}.`)),
    ),
    ...slip.warnings.map((w) => el("div", { class: "note-card warn" }, el("p", {}, `Check this figure: ${w}`))),
  ];
  $("notes").replaceChildren(...notes);
}

function update() {
  if (!rates) return;
  const { pay, errors } = readForm();
  showErrors(errors);
  updateMonthHint();
  if (Object.keys(errors).length) {
    hideResult("Fix the highlighted amount to see the payslip.");
    return;
  }
  if (!pay.basic && !pay.allowances && !pay.bonus && !pay.overtime) {
    hideResult("Type a basic salary to see the payslip.");
    return;
  }
  try {
    render(compute(rates, pay));
  } catch (e) {
    if (e instanceof NoTableError) {
      hideResult(`Akatua has no published table for ${monthName(pay.pay_date)} yet. Pick another month.`);
    } else if (e instanceof AmountError) {
      hideResult("That amount is larger than Akatua handles.");
    } else {
      throw e;
    }
  }
}

function updateMonthHint() {
  const iso = lastDayOf($("month").value);
  const t = rates.resident_tables.find(
    (x) => x.effective_from <= iso && (x.effective_to === null || iso <= x.effective_to),
  );
  $("month-hint").textContent = t ? `Uses: ${t.name}.` : "";
}

function payslipText(slip) {
  const p = slip.pay;
  const line = (label, amount, neg = false) =>
    `${label.padEnd(24)}${((neg && amount ? "-" : "") + formatCedis(amount)).padStart(14)}`;
  const out = [`Payslip, ${monthName(p.pay_date)}`, ""];
  out.push(line("Basic salary", p.basic));
  if (p.allowances) out.push(line("Allowances", p.allowances));
  if (p.bonus) out.push(line("Bonus", p.bonus));
  if (p.overtime) out.push(line("Overtime", p.overtime));
  out.push(line("Gross pay", slip.gross));
  out.push(line("SSNIT 5.5%", slip.ssnit_employee, true));
  if (p.tier3) out.push(line("Tier 3", p.tier3, true));
  out.push(line("PAYE", slip.paye, true));
  if (slip.bonus_tax) out.push(line("Tax on bonus", slip.bonus_tax, true));
  if (slip.overtime_tax) out.push(line("Tax on overtime", slip.overtime_tax, true));
  out.push(line("NET PAY", slip.net));
  out.push("", `Worked out with Akatua: ${location.origin}${location.pathname}`);
  return out.join("\n");
}

async function copySlip() {
  if (!lastSlip) return;
  const text = payslipText(lastSlip);
  try {
    await navigator.clipboard.writeText(text);
    $("copied").textContent = "Copied. Paste it into WhatsApp or an email.";
  } catch {
    $("copied").textContent = "Your browser blocked copying. Select the payslip and copy it by hand.";
  }
}

async function start() {
  const now = new Date();
  $("month").value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  try {
    const res = await fetch(new URL("data/rates.json", import.meta.url));
    if (!res.ok) throw new Error(String(res.status));
    rates = await res.json();
  } catch {
    hideResult("The tax tables did not load. Check your connection and reload the page.");
    return;
  }
  $("pay-form").addEventListener("input", update);
  $("pay-form").addEventListener("submit", (e) => e.preventDefault());
  $("copy").addEventListener("click", copySlip);
  update();
}

start();

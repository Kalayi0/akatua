# Akatua

**Akatua** is Twi for *wages*.

Most small businesses in Ghana work out payroll in a spreadsheet that
somebody built years ago. The PAYE bands in it are whatever they were when it
was built. Then GRA changes them. The 2026 amendment took effect on
**1 September**, mid-year, so August and September payslips are calculated on
different tables. The spreadsheet finds out at the next audit.

**Try it: [kalayi0.github.io/akatua](https://kalayi0.github.io/akatua/)**. Type a
salary and the payslip appears, with the working shown. It runs in your browser
and nothing you type leaves the page.

Akatua is that calculation written down once, tested, and dated:

- **PAYE** on the graduated monthly bands, choosing the table by pay date
- **SSNIT**: 5.5% employee and 13% employer, on basic salary, capped at
  maximum insurable earnings, split 13.5% Tier 1 and 5% Tier 2
- **Tier 3** relief up to 16.5% of basic
- **Bonus** taxed at 5% up to 15% of annual basic, with the excess at
  graduated rates, tracked across the year
- **Overtime** for qualifying junior staff at 5% up to half of basic and 10%
  beyond
- **Non-residents** taxed at the flat 25%, and 20% on bonus and overtime

## Try it

```bash
uv venv --python 3.12 .venv
uv pip install --python .venv/bin/python -e '.[dev]'

.venv/bin/akatua slip 5000 --allowances 1000 --month 2026-10
.venv/bin/akatua run examples/staff.csv --month 2026-10 > payroll.csv
```

`slip` prints one payslip and shows the PAYE working band by band, so it can
be checked by hand against the GRA page:

```
  How the PAYE was worked out:
    0.00 to 588.00                   0.0%  on 588.00
    588.00 to 668.00                 5.0%  on 80.00
    668.00 to 768.00                10.0%  on 100.00
    768.00 to 3,668.00              17.5%  on 2,900.00
    3,668.00 to 19,668.00           25.0%  on 2,057.00
```

`run` reads a staff CSV (only `name` and `basic` are required; see
[`examples/staff.csv`](examples/staff.csv)). It writes one row per employee
plus a total, and prints what is due to GRA, SSNIT and the Tier 2 trustee.

## The web page

[`web/`](web) is a React + TypeScript site built with Vite and Tailwind. The
design decisions, and the research behind them, are in
[`web/DESIGN.md`](web/DESIGN.md). You type your salary straight into the
headline and your allowances just under it, and what reaches your account
rolls into place beneath them, digit by digit. Beside it are where the rest goes, how the September bands changed
your pay, and a WhatsApp share button. Scrolling on, "Follow your cedi" shows
your pay as 100 coins and shares them out between SSNIT, GRA and you. One set
of tabs holds the rest:

- **Payslip.** Every line, ready to copy into WhatsApp or print.
- **Tax bands.** A staircase that fills band by band, with the marginal rate
  set against the average rate.
- **Old vs new.** The same pay under the old table and the new one, with you
  marked on the curve.
- **Work backwards.** Type the take-home pay you want and it finds the basic salary
  that reaches it, exactly.
- **Employers.** Cost and what is owed to GRA, SSNIT and the Tier 2 trustee,
  scaled by headcount.

The only animation dependency is NumberFlow, about 6 kB. The springs are CSS
`linear()` curves, the panels swap with view transitions, and reduced motion
is respected throughout.

[`web/src/lib/akatua.js`](web/src/lib/akatua.js) follows the Python step for
step, but it keeps no rates of its own. It reads `web/src/data/rates.json`,
which `python -m akatua.export` writes from the Python tables.

The Python is the reference, and the browser code is checked against it.
`python -m akatua.export` also writes 400 worked payslips to
`tests/data/cases.json`, covering every band edge, both sides of the September
2026 change, the SSNIT cap, and the bonus and overtime limits.
`node --test tests/web.test.mjs` checks that the browser agrees on every field
of every one. CI fails if the exported files are stale or the two disagree, and
the Pages workflow runs the same check before it publishes.

```bash
cd web && npm install && npm run dev     # http://localhost:5173/akatua/
node --test tests/web.test.mjs           # from the repository root
```

## Where the numbers come from

Every rate lives in [`src/akatua/rates.py`](src/akatua/rates.py) with its
effective dates and its source. Every figure is also marked **verified**
(copied from the authority that publishes it) or not. When an unverified
figure is used, a warning goes on the payslip. All of them were last checked
on 30 November 2026.

| | from | verified |
|---|---|---|
| PAYE bands from 1 Sep 2026 | [GRA PAYE page](https://gra.gov.gh/domestic-tax/tax-types/paye/), Act 1178 | yes |
| PAYE bands 2024 to Aug 2026 | [GRA notice on Act 1111](https://gra.gov.gh/implementation-of-new-tax-laws-and-amendments/), annual bands ÷ 12 | yes |
| Bonus, overtime, non-resident, Tier 3 rules | GRA PAYE page | yes |
| SSNIT 5.5% / 13%, Tier 1 13.5% / Tier 2 5% | National Pensions Act, 2008 (Act 766) | yes |
| SSNIT maximum and minimum insurable earnings 2025, 2026 | [SSNIT public notice, 13 Jan 2026](https://www.ssnit.org.gh/wp-content/uploads/2026/01/Public-Notice-Min-Max-Insurable.pdf) | yes |

Two things the sources leave open. GRA's notice says the top 2024 band starts
above GH₵600,000 a year, but its band widths add up to GH₵605,000; Akatua
follows the widths. And SSNIT's minimum contribution (GH₵79.40) is not
exactly 13.5% of its minimum insurable earnings (GH₵587.80), so a basic
salary below the minimum is flagged on the payslip rather than topped up.

A month that no table covers is an error, not a guess.

## Rules about the code

- **Money is integer pesewas.** Not one float touches an amount. Tax is
  summed exactly across the bands and rounded once, half up.
- **The payslip always balances.** Net is gross minus SSNIT, minus Tier 3,
  minus tax, for every input. A property test checks that over thousands of
  generated payslips, along with "more income never means less tax".
- **Show the working.** Each payslip keeps its band-by-band charges and a
  note for every rule that changed the result.

```bash
.venv/bin/pytest
.venv/bin/ruff check . && .venv/bin/ruff format --check .
```

## Not here yet

- the GRA PAYE monthly return format, ready to upload
- annual reconciliation across twelve payslips
- relief for marriage, children, disability and old age, which need an
  employee's claim on file

This is a calculator, not tax advice. When a figure matters, check it
against the GRA page linked above.

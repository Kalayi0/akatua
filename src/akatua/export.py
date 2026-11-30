"""Write the rates, and a set of worked payslips, as JSON for the web page.

The web calculator runs in the browser, so it cannot import this package. It
reads the rates from ``web/src/data/rates.json`` instead of keeping its own copy, and its
tests check it against ``cases.json``: payslips computed here, by the Python
that the rest of the test suite already holds to the GRA tables. CI runs this
module and fails if either file is out of date, so the two cannot drift.

    python -m akatua.export          # writes web/src/data/rates.json, tests/data/cases.json
"""

from __future__ import annotations

import datetime as dt
import json
import random
import sys
from fractions import Fraction
from pathlib import Path

from akatua import rates
from akatua.payslip import Pay, compute


def _per_mille(rate: Fraction) -> int:
    """Rates go out as parts per thousand, so 17.5% is 175. Every GRA and SSNIT
    rate is a whole number of tenths of a percent; anything else is refused."""
    value = rate * 1000
    if value.denominator != 1:
        raise ValueError(f"{rate} is not a whole number of tenths of a percent")
    return int(value)


def rates_document() -> dict:
    return {
        "resident_tables": [
            {
                "name": t.name,
                "effective_from": t.effective_from.isoformat(),
                "effective_to": t.effective_to.isoformat() if t.effective_to else None,
                "bands": [
                    {"width": b.width, "per_mille": _per_mille(b.rate)} for b in t.monthly_bands
                ],
                "source": t.source,
                "verified": t.verified,
            }
            for t in rates.RESIDENT_TABLES
        ],
        "insurable_caps": [
            {
                "year": c.year,
                "monthly": c.monthly,
                "minimum": c.minimum,
                "source": c.source,
                "verified": c.verified,
            }
            for c in rates.INSURABLE_CAPS
        ],
        "per_mille": {
            name.lower(): _per_mille(getattr(rates, name))
            for name in (
                "NON_RESIDENT_RATE",
                "NON_RESIDENT_BONUS_OVERTIME_RATE",
                "BONUS_RATE",
                "BONUS_CAP_OF_ANNUAL_BASIC",
                "OVERTIME_RATE_WITHIN_HALF",
                "OVERTIME_RATE_BEYOND_HALF",
                "OVERTIME_HALF_OF_BASIC",
                "TIER3_DEDUCTIBLE_OF_BASIC",
                "SSNIT_EMPLOYEE_RATE",
                "SSNIT_EMPLOYER_RATE",
                "SSNIT_TIER1_RATE",
            )
        },
        "overtime_annual_income_limit": rates.OVERTIME_ANNUAL_INCOME_LIMIT,
    }


SLIP_FIELDS = (
    "gross",
    "ssnit_employee",
    "ssnit_employer",
    "tier1",
    "tier2",
    "tier3_relief",
    "chargeable",
    "paye",
    "bonus_tax",
    "overtime_tax",
    "net",
    "employer_cost",
)


def cases_document(count: int = 400, seed: int = 20261128) -> list[dict]:
    """Payslips over the ranges that matter: around every band edge, the bonus
    and overtime limits, the SSNIT cap, and both sides of the September 2026
    table change. Seeded, so the file only changes when the rules do."""
    rng = random.Random(seed)
    dates = [dt.date(2025, 6, 30), dt.date(2026, 8, 31), dt.date(2026, 9, 30)]
    edges = [0, 49000, 58800, 66800, 76800, 366800, 1966800, 5000000, 6900000, 10000000]

    def amount(scale: int) -> int:
        roll = rng.random()
        if roll < 0.15:
            return 0
        if roll < 0.35:
            return max(rng.choice(edges) + rng.randint(-2, 2), 0)
        return rng.randint(0, scale)

    out = []
    for i in range(count):
        pay = Pay(
            pay_date=dates[i % len(dates)],
            basic=amount(rng.choice([150000, 1000000, 12000000])),
            allowances=amount(500000),
            bonus=amount(1500000),
            overtime=amount(150000),
            tier3=amount(100000),
            resident=rng.random() > 0.15,
            junior_staff=rng.random() > 0.6,
            bonus_paid_earlier_this_year=amount(500000),
        )
        slip = compute(pay)
        out.append(
            {
                "pay": {
                    "pay_date": pay.pay_date.isoformat(),
                    "basic": pay.basic,
                    "allowances": pay.allowances,
                    "bonus": pay.bonus,
                    "overtime": pay.overtime,
                    "tier3": pay.tier3,
                    "resident": pay.resident,
                    "junior_staff": pay.junior_staff,
                    "bonus_paid_earlier_this_year": pay.bonus_paid_earlier_this_year,
                },
                "slip": {f: getattr(slip, f) for f in SLIP_FIELDS},
                "bands": [[b.lower, b.upper, b.taxed] for b in slip.bands],
                "warnings": len(slip.warnings),
            }
        )
    return out


def write(root: Path) -> None:
    rates_path = root / "web" / "src" / "data" / "rates.json"
    cases_path = root / "tests" / "data" / "cases.json"
    for path in (rates_path, cases_path):
        path.parent.mkdir(parents=True, exist_ok=True)
    rates_path.write_text(json.dumps(rates_document(), indent=2, ensure_ascii=False) + "\n")
    # One case per line: small, and a changed rule shows up as a readable diff.
    lines = (json.dumps(case, separators=(",", ":")) for case in cases_document())
    cases_path.write_text("[\n" + ",\n".join(lines) + "\n]\n")


if __name__ == "__main__":
    write(Path(sys.argv[1] if len(sys.argv) > 1 else "."))

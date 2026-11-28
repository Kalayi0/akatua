"""The published rates, dated, with where each one came from.

Ghana changes its PAYE bands by amendment, sometimes mid-year — the 2026 bands
took effect on 1 September, not 1 January. A payroll for August 2026 and one
for September 2026 must therefore use different tables, so every table here
carries the dates it applies between and the source it was copied from.
Nothing in this module is a guess; a figure that has not been checked against
the authority that publishes it says so in ``verified``.
"""

from __future__ import annotations

import datetime as dt
from dataclasses import dataclass
from fractions import Fraction

from akatua.money import parse_cedis, percent


@dataclass(frozen=True)
class Band:
    width: int | None  # pesewas; ``None`` for the open top band
    rate: Fraction


@dataclass(frozen=True)
class TaxTable:
    name: str
    effective_from: dt.date
    effective_to: dt.date | None  # inclusive; ``None`` while in force
    monthly_bands: tuple[Band, ...]
    source: str
    verified: bool

    def applies_on(self, day: dt.date) -> bool:
        return self.effective_from <= day and (
            self.effective_to is None or day <= self.effective_to
        )


def _bands(*rows: tuple[str | None, str]) -> tuple[Band, ...]:
    return tuple(Band(None if w is None else parse_cedis(w), percent(r)) for w, r in rows)


RESIDENT_TABLES: tuple[TaxTable, ...] = (
    TaxTable(
        name="Resident individuals, 2024 to August 2026",
        effective_from=dt.date(2024, 1, 1),
        effective_to=dt.date(2026, 8, 31),
        monthly_bands=_bands(
            ("490", "0"),
            ("110", "5"),
            ("130", "10"),
            ("3,166.67", "17.5"),
            ("16,000", "25"),
            ("30,520", "30"),
            (None, "35"),
        ),
        source="GRA monthly PAYE table for 2024; widely republished, not re-checked against GRA",
        verified=False,
    ),
    TaxTable(
        name="Resident individuals, from September 2026",
        effective_from=dt.date(2026, 9, 1),
        effective_to=None,
        monthly_bands=_bands(
            ("588", "0"),
            ("80", "5"),
            ("100", "10"),
            ("2,900", "17.5"),
            ("16,000", "25"),
            ("30,332", "30"),
            (None, "35"),
        ),
        source=(
            "https://gra.gov.gh/domestic-tax/tax-types/paye/"
            " (Income Tax (Amendment) Act, 2026, Act 1178), read 2026-11-28"
        ),
        verified=True,
    ),
)

# Flat rates, from the same GRA PAYE page.
NON_RESIDENT_RATE = percent("25")
NON_RESIDENT_BONUS_OVERTIME_RATE = percent("20")
BONUS_RATE = percent("5")
BONUS_CAP_OF_ANNUAL_BASIC = percent("15")
OVERTIME_RATE_WITHIN_HALF = percent("5")
OVERTIME_RATE_BEYOND_HALF = percent("10")
OVERTIME_HALF_OF_BASIC = percent("50")
OVERTIME_ANNUAL_INCOME_LIMIT = parse_cedis("18,000")
TIER3_DEDUCTIBLE_OF_BASIC = percent("16.5")


class NoTableError(LookupError):
    """No published table covers the date asked about."""


def resident_table_for(day: dt.date) -> TaxTable:
    for table in RESIDENT_TABLES:
        if table.applies_on(day):
            return table
    raise NoTableError(f"no PAYE table in akatua covers {day.isoformat()}")


# SSNIT, under the National Pensions Act, 2008 (Act 766): 18.5% of basic
# salary, 5.5% from the employee and 13% from the employer. Of the 18.5%,
# 13.5% goes to SSNIT (Tier 1, which passes 2.5% on to the NHIA) and 5% to
# the employer's Tier 2 trustee.
SSNIT_EMPLOYEE_RATE = percent("5.5")
SSNIT_EMPLOYER_RATE = percent("13")
SSNIT_TIER1_RATE = percent("13.5")


@dataclass(frozen=True)
class InsurableCap:
    year: int
    monthly: int  # pesewas
    source: str
    verified: bool


# Maximum insurable earnings: basic salary above this attracts no SSNIT.
# SSNIT announces it each year. These figures are from payroll guides, not
# from SSNIT itself, and are marked so until checked.
INSURABLE_CAPS: tuple[InsurableCap, ...] = (
    InsurableCap(2025, parse_cedis("61,000"), "payroll guides citing SSNIT, 2025", False),
    InsurableCap(2026, parse_cedis("69,000"), "payroll guides citing SSNIT, 2026", False),
)


def insurable_cap_for(day: dt.date) -> InsurableCap:
    for cap in INSURABLE_CAPS:
        if cap.year == day.year:
            return cap
    raise NoTableError(f"no SSNIT maximum insurable earnings in akatua for {day.year}")

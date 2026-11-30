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
        # GRA gives this table as annual bands: 5,880 / 1,320 / 1,560 / 38,000 /
        # 192,000 / 366,240, then 35%. These are those divided by twelve
        # (38,000 / 12 rounded to the pesewa). GRA's notice says the top band
        # starts above 600,000 a year, but its own widths add up to 605,000;
        # the widths are what the tax is worked from.
        source=(
            "https://gra.gov.gh/implementation-of-new-tax-laws-and-amendments/"
            " (Income Tax (Amendment) (No. 2) Act, 2023, Act 1111, from 1 January 2024),"
            " read 2026-11-30; replaced from 1 September 2026 by Act 1178 per"
            " https://gra.gov.gh/domestic-tax/tax-types/paye/"
        ),
        verified=True,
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
            " (Income Tax (Amendment) Act, 2026, Act 1178), read 2026-11-30"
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
    monthly: int  # pesewas: maximum insurable earnings
    minimum: int  # pesewas: minimum insurable earnings
    source: str
    verified: bool


SSNIT_NOTICE_2026 = (
    "https://www.ssnit.org.gh/wp-content/uploads/2026/01/Public-Notice-Min-Max-Insurable.pdf"
    " (SSNIT public notice, 13 January 2026), read 2026-11-30"
)

# Maximum insurable earnings: basic salary above this attracts no SSNIT.
# Minimum insurable earnings: SSNIT expects contributions on at least this
# much, which follows the national minimum wage. SSNIT's notice for 2026 gives
# both figures for 2026 and the 2025 figures they replaced. Its minimum
# contribution (GH₵79.40) is not exactly 13.5% of GH₵587.80 (GH₵79.35), so
# Akatua flags a basic below the minimum rather than guessing how SSNIT rounds.
INSURABLE_CAPS: tuple[InsurableCap, ...] = (
    InsurableCap(2025, parse_cedis("61,000"), parse_cedis("539.19"), SSNIT_NOTICE_2026, True),
    InsurableCap(2026, parse_cedis("69,000"), parse_cedis("587.80"), SSNIT_NOTICE_2026, True),
)


def insurable_cap_for(day: dt.date) -> InsurableCap:
    for cap in INSURABLE_CAPS:
        if cap.year == day.year:
            return cap
    raise NoTableError(f"no SSNIT maximum insurable earnings in akatua for {day.year}")

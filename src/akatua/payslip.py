"""One employee, one month: from pay to payslip.

The order matters and is the order GRA describes it in:

1. SSNIT comes off basic salary first (capped at maximum insurable earnings).
2. Voluntary Tier 3 contributions are relieved, up to 16.5% of basic.
3. Bonus up to 15% of annual basic is taxed flat at 5%; the excess joins
   ordinary income.
4. Overtime of qualifying junior staff is taxed flat at 5% up to half of
   basic, 10% beyond; for anyone else it joins ordinary income.
5. What is left is taxed on the graduated bands — or at 25% flat for a
   non-resident, whose bonus and overtime are taxed at 20%.

Every step is kept as a line on the payslip, so the figure can be checked by
somebody with the GRA page open and no trust in this code.
"""

from __future__ import annotations

import datetime as dt
from dataclasses import dataclass, field
from fractions import Fraction

from akatua import rates
from akatua.money import format_cedis, round_half_up
from akatua.paye import BandCharge, charge_by_band, graduated_tax


@dataclass(frozen=True)
class Pay:
    """What an employee is paid in a month. All amounts in pesewas."""

    pay_date: dt.date
    basic: int
    allowances: int = 0
    bonus: int = 0
    overtime: int = 0
    tier3: int = 0
    resident: bool = True
    junior_staff: bool = False
    bonus_paid_earlier_this_year: int = 0

    def __post_init__(self) -> None:
        for name in ("basic", "allowances", "bonus", "overtime", "tier3"):
            if getattr(self, name) < 0:
                raise ValueError(f"{name} cannot be negative")
        if self.bonus_paid_earlier_this_year < 0:
            raise ValueError("bonus_paid_earlier_this_year cannot be negative")


@dataclass(frozen=True)
class Line:
    label: str
    amount: int
    note: str = ""


@dataclass(frozen=True)
class Payslip:
    pay: Pay
    gross: int
    ssnit_employee: int
    ssnit_employer: int
    tier1: int
    tier2: int
    tier3_relief: int
    chargeable: int
    paye: int
    bonus_tax: int
    overtime_tax: int
    net: int
    employer_cost: int
    bands: list[BandCharge] = field(default_factory=list)
    lines: list[Line] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)

    @property
    def total_tax(self) -> int:
        return self.paye + self.bonus_tax + self.overtime_tax


def _at(rate: Fraction, amount: int) -> int:
    return round_half_up(rate * amount)


def compute(pay: Pay) -> Payslip:
    lines: list[Line] = []
    warnings: list[str] = []
    gross = pay.basic + pay.allowances + pay.bonus + pay.overtime

    # 1. SSNIT
    cap = rates.insurable_cap_for(pay.pay_date)
    insurable = min(pay.basic, cap.monthly)
    ssnit_employee = _at(rates.SSNIT_EMPLOYEE_RATE, insurable)
    ssnit_employer = _at(rates.SSNIT_EMPLOYER_RATE, insurable)
    tier1 = _at(rates.SSNIT_TIER1_RATE, insurable)
    tier2 = ssnit_employee + ssnit_employer - tier1
    if pay.basic > cap.monthly:
        lines.append(Line("Basic above SSNIT cap", pay.basic - cap.monthly, "no SSNIT on this"))
    if 0 < pay.basic < cap.minimum:
        warnings.append(
            f"Basic is below SSNIT's minimum insurable earnings for {cap.year}"
            f" (GH₵{format_cedis(cap.minimum)}); SSNIT expects contributions on at least that"
        )
    if not cap.verified:
        warnings.append(f"SSNIT cap for {cap.year} is not verified against SSNIT ({cap.source})")

    # 2. Tier 3
    tier3_limit = _at(rates.TIER3_DEDUCTIBLE_OF_BASIC, pay.basic)
    tier3_relief = min(pay.tier3, tier3_limit)
    if pay.tier3 > tier3_limit:
        lines.append(
            Line("Tier 3 above relief", pay.tier3 - tier3_limit, "over 16.5% of basic, taxed")
        )

    # 3 & 4. Bonus and overtime
    ordinary_extra = 0
    if pay.resident:
        annual_cap = _at(rates.BONUS_CAP_OF_ANNUAL_BASIC, pay.basic * 12)
        room = max(annual_cap - pay.bonus_paid_earlier_this_year, 0)
        flat_bonus = min(pay.bonus, room)
        bonus_tax = _at(rates.BONUS_RATE, flat_bonus)
        if pay.bonus > flat_bonus:
            ordinary_extra += pay.bonus - flat_bonus
            lines.append(
                Line("Bonus above 15% of annual basic", pay.bonus - flat_bonus, "graduated rates")
            )

        annual_income = (pay.basic + pay.allowances + pay.overtime) * 12
        qualifies = pay.junior_staff and annual_income <= rates.OVERTIME_ANNUAL_INCOME_LIMIT
        if qualifies:
            half = _at(rates.OVERTIME_HALF_OF_BASIC, pay.basic)
            within = min(pay.overtime, half)
            overtime_tax = _at(rates.OVERTIME_RATE_WITHIN_HALF, within) + _at(
                rates.OVERTIME_RATE_BEYOND_HALF, pay.overtime - within
            )
        else:
            overtime_tax = 0
            ordinary_extra += pay.overtime
            if pay.overtime:
                why = (
                    "not junior staff" if not pay.junior_staff else "income above GH₵ 18,000 a year"
                )
                lines.append(Line("Overtime at graduated rates", pay.overtime, why))
    else:
        bonus_tax = _at(rates.NON_RESIDENT_BONUS_OVERTIME_RATE, pay.bonus)
        overtime_tax = _at(rates.NON_RESIDENT_BONUS_OVERTIME_RATE, pay.overtime)

    # 5. Ordinary income
    chargeable = max(pay.basic + pay.allowances + ordinary_extra - ssnit_employee - tier3_relief, 0)
    bands: list[BandCharge] = []
    if pay.resident:
        table = rates.resident_table_for(pay.pay_date)
        bands = charge_by_band(chargeable, table.monthly_bands)
        paye = graduated_tax(chargeable, table)
        if not table.verified:
            warnings.append(f"PAYE table '{table.name}' is not verified against GRA")
    else:
        paye = _at(rates.NON_RESIDENT_RATE, chargeable)

    net = gross - ssnit_employee - pay.tier3 - paye - bonus_tax - overtime_tax
    return Payslip(
        pay=pay,
        gross=gross,
        ssnit_employee=ssnit_employee,
        ssnit_employer=ssnit_employer,
        tier1=tier1,
        tier2=tier2,
        tier3_relief=tier3_relief,
        chargeable=chargeable,
        paye=paye,
        bonus_tax=bonus_tax,
        overtime_tax=overtime_tax,
        net=net,
        employer_cost=gross + ssnit_employer,
        bands=bands,
        lines=lines,
        warnings=warnings,
    )

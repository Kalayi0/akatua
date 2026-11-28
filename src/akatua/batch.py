"""A month's payroll for a whole staff list, from a CSV.

The CSV is what a small business already keeps in a spreadsheet: one row per
employee, amounts in cedis. Only ``name`` and ``basic`` are required.
"""

from __future__ import annotations

import csv
import datetime as dt
import io
from dataclasses import dataclass
from typing import IO

from akatua.money import AmountError, format_cedis, parse_cedis
from akatua.payslip import Pay, Payslip, compute

AMOUNT_COLUMNS = (
    "basic",
    "allowances",
    "bonus",
    "overtime",
    "tier3",
    "bonus_paid_earlier_this_year",
)
TRUE = {"yes", "y", "true", "1"}
FALSE = {"no", "n", "false", "0", ""}


class RowError(ValueError):
    def __init__(self, row: int, message: str) -> None:
        super().__init__(f"row {row}: {message}")
        self.row = row


@dataclass(frozen=True)
class Employee:
    name: str
    slip: Payslip


@dataclass(frozen=True)
class Payroll:
    pay_date: dt.date
    employees: list[Employee]

    def total(self, attr: str) -> int:
        return sum(getattr(e.slip, attr) for e in self.employees)

    @property
    def due_to_gra(self) -> int:
        return self.total("total_tax")

    @property
    def due_to_ssnit(self) -> int:
        return self.total("tier1")

    @property
    def due_to_tier2(self) -> int:
        return self.total("tier2")


def _flag(value: str, row: int, column: str) -> bool:
    v = value.strip().lower()
    if v in TRUE:
        return True
    if v in FALSE:
        return False
    raise RowError(row, f"{column} should be yes or no, not {value!r}")


def read_payroll(stream: IO[str], pay_date: dt.date) -> Payroll:
    reader = csv.DictReader(stream)
    if not reader.fieldnames or not {"name", "basic"} <= {f.strip() for f in reader.fieldnames}:
        raise RowError(1, "the header needs at least 'name' and 'basic'")
    employees: list[Employee] = []
    for number, raw in enumerate(reader, start=2):
        row = {k.strip(): (v or "") for k, v in raw.items() if k}
        name = row.get("name", "").strip()
        if not name:
            raise RowError(number, "name is empty")
        amounts: dict[str, int] = {}
        for column in AMOUNT_COLUMNS:
            text = row.get(column, "").strip()
            try:
                amounts[column] = parse_cedis(text) if text else 0
            except AmountError as exc:
                raise RowError(number, f"{column}: {exc}") from None
        resident_text = row.get("resident", "").strip()
        try:
            pay = Pay(
                pay_date,
                resident=_flag(resident_text, number, "resident") if resident_text else True,
                junior_staff=_flag(row.get("junior_staff", ""), number, "junior_staff"),
                **amounts,
            )
        except ValueError as exc:
            if isinstance(exc, RowError):
                raise
            raise RowError(number, str(exc)) from None
        employees.append(Employee(name, compute(pay)))
    return Payroll(pay_date, employees)


OUTPUT_COLUMNS = (
    ("name", None),
    ("gross", "gross"),
    ("ssnit_employee", "ssnit_employee"),
    ("chargeable", "chargeable"),
    ("paye", "paye"),
    ("bonus_tax", "bonus_tax"),
    ("overtime_tax", "overtime_tax"),
    ("net", "net"),
    ("ssnit_employer", "ssnit_employer"),
    ("tier1", "tier1"),
    ("tier2", "tier2"),
    ("employer_cost", "employer_cost"),
)


def write_payroll(payroll: Payroll) -> str:
    out = io.StringIO()
    writer = csv.writer(out, lineterminator="\n")
    writer.writerow([c for c, _ in OUTPUT_COLUMNS])
    for e in payroll.employees:
        writer.writerow(
            [e.name, *(format_cedis(getattr(e.slip, a)) for _, a in OUTPUT_COLUMNS[1:])]
        )
    writer.writerow(["TOTAL", *(format_cedis(payroll.total(a)) for _, a in OUTPUT_COLUMNS[1:])])
    return out.getvalue()

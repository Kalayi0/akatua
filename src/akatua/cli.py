"""``akatua`` — a payslip, or a month's payroll, from the command line."""

from __future__ import annotations

import argparse
import calendar
import datetime as dt
import sys

from akatua.batch import RowError, read_payroll, write_payroll
from akatua.money import AmountError, format_cedis, parse_cedis
from akatua.payslip import Pay, Payslip, compute
from akatua.rates import NoTableError


def _month(text: str) -> dt.date:
    """``2026-10`` → the last day of October 2026, the usual pay date."""
    try:
        year, month = (int(p) for p in text.split("-"))
        return dt.date(year, month, calendar.monthrange(year, month)[1])
    except (ValueError, TypeError):
        raise argparse.ArgumentTypeError(f"expected YYYY-MM, got {text!r}") from None


def _cedis(text: str) -> int:
    try:
        return parse_cedis(text)
    except AmountError as exc:
        raise argparse.ArgumentTypeError(str(exc)) from None


def _this_month() -> dt.date:
    today = dt.date.today()
    return _month(f"{today.year}-{today.month}")


def render(slip: Payslip) -> str:
    w = 22

    def row(label: str, amount: int, note: str = "") -> str:
        text = f"  {label:<34}{format_cedis(amount):>{w}}"
        return f"{text}   {note}" if note else text

    pay = slip.pay
    out = [f"Payslip for {pay.pay_date:%B %Y}" + ("" if pay.resident else " (non-resident)"), ""]
    out.append(row("Basic salary", pay.basic))
    for label, amount in (
        ("Allowances", pay.allowances),
        ("Bonus", pay.bonus),
        ("Overtime", pay.overtime),
    ):
        if amount:
            out.append(row(label, amount))
    out += [row("Gross pay", slip.gross), ""]
    out.append(row("SSNIT, employee 5.5%", -slip.ssnit_employee))
    if pay.tier3:
        out.append(row("Tier 3 contribution", -pay.tier3))
    out.append(row("PAYE", -slip.paye, f"on {format_cedis(slip.chargeable)} chargeable"))
    if slip.bonus_tax:
        out.append(row("Tax on bonus", -slip.bonus_tax))
    if slip.overtime_tax:
        out.append(row("Tax on overtime", -slip.overtime_tax))
    out += [row("Net pay", slip.net), ""]
    out.append(row("SSNIT, employer 13%", slip.ssnit_employer))
    out.append(row("Cost to employer", slip.employer_cost))
    out += ["", row("Pension paid over, 18.5%", slip.tier1 + slip.tier2)]
    out.append(row("  to SSNIT, Tier 1 (13.5%)", slip.tier1))
    out.append(row("  to Tier 2 trustee (5%)", slip.tier2))
    if slip.bands:
        out += ["", "  How the PAYE was worked out:"]
        for b in slip.bands:
            span = f"{format_cedis(b.lower)} to " + (format_cedis(b.upper) if b.upper else "above")
            out.append(f"    {span:<30} {float(b.rate * 100):>5.1f}%  on {format_cedis(b.taxed)}")
    for line in slip.lines:
        out.append(f"  note: {line.label}: {format_cedis(line.amount)} ({line.note})")
    for warning in slip.warnings:
        out.append(f"  warning: {warning}")
    return "\n".join(out)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="akatua", description="Ghana PAYE and SSNIT.")
    sub = parser.add_subparsers(dest="command", required=True)

    one = sub.add_parser("slip", help="one employee's payslip")
    one.add_argument("basic", type=_cedis, help="basic salary in cedis")
    one.add_argument("--month", type=_month, default=None, help="YYYY-MM (default: this month)")
    for flag in ("allowances", "bonus", "overtime", "tier3"):
        one.add_argument(f"--{flag}", type=_cedis, default=0)
    one.add_argument("--bonus-paid-earlier", type=_cedis, default=0)
    one.add_argument("--non-resident", action="store_true")
    one.add_argument("--junior-staff", action="store_true")

    many = sub.add_parser("run", help="a month's payroll from a CSV of staff")
    many.add_argument("csv", type=argparse.FileType("r", encoding="utf-8-sig"))
    many.add_argument("--month", type=_month, default=None)

    args = parser.parse_args(argv)
    month = args.month or _this_month()
    try:
        if args.command == "slip":
            slip = compute(
                Pay(
                    month,
                    basic=args.basic,
                    allowances=args.allowances,
                    bonus=args.bonus,
                    overtime=args.overtime,
                    tier3=args.tier3,
                    resident=not args.non_resident,
                    junior_staff=args.junior_staff,
                    bonus_paid_earlier_this_year=args.bonus_paid_earlier,
                )
            )
            print(render(slip))
        else:
            payroll = read_payroll(args.csv, month)
            sys.stdout.write(write_payroll(payroll))
            print(
                f"\nDue for {month:%B %Y}:"
                f"\n  to GRA (all PAYE)      {format_cedis(payroll.due_to_gra):>16}"
                "   by the 15th of next month"
                f"\n  to SSNIT (Tier 1)      {format_cedis(payroll.due_to_ssnit):>16}"
                f"\n  to Tier 2 trustee      {format_cedis(payroll.due_to_tier2):>16}",
                file=sys.stderr,
            )
    except (RowError, NoTableError, ValueError) as exc:
        print(f"akatua: {exc}", file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

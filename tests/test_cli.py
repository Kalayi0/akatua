import datetime as dt
import io

import pytest

from akatua.batch import RowError, read_payroll, write_payroll
from akatua.cli import main
from akatua.money import parse_cedis as c

OCT = dt.date(2026, 10, 31)


def test_slip_prints_the_working(capsys):
    assert main(["slip", "5000", "--allowances", "1000", "--month", "2026-10"]) == 0
    out = capsys.readouterr().out
    assert "Payslip for October 2026" in out
    assert "4,689.25" in out  # net
    assert "How the PAYE was worked out" in out
    assert "925.00" in out  # 18.5% of basic, split between the tiers


def test_slip_refuses_a_bad_amount(capsys):
    with pytest.raises(SystemExit):
        main(["slip", "5,000.001"])


def test_a_month_without_a_table_is_an_error_not_a_guess(capsys):
    assert main(["slip", "5000", "--month", "2023-06"]) == 2
    assert "in akatua" in capsys.readouterr().err


def test_run_reads_the_example_and_totals_it(capsys):
    assert main(["run", "examples/staff.csv", "--month", "2026-10"]) == 0
    captured = capsys.readouterr()
    lines = captured.out.strip().splitlines()
    assert lines[0].startswith("name,gross")
    assert lines[-1].startswith("TOTAL")
    assert len(lines) == 7
    assert "to GRA" in captured.err


def test_totals_are_the_sum_of_the_rows():
    payroll = read_payroll(io.StringIO("name,basic\nA,1000\nB,2000\n"), OCT)
    assert payroll.due_to_gra == sum(e.slip.total_tax for e in payroll.employees)
    assert payroll.total("gross") == c("3,000")
    assert write_payroll(payroll).splitlines()[-1].startswith("TOTAL,3,000.00") is False  # quoted
    assert '"3,000.00"' in write_payroll(payroll).splitlines()[-1]


@pytest.mark.parametrize(
    ("body", "fragment"),
    [
        ("name,salary\nA,1\n", "header"),
        ("name,basic\n,1000\n", "row 2: name is empty"),
        ("name,basic\nA,1000\nB,lots\n", "row 3: basic"),
        ("name,basic,resident\nA,1000,maybe\n", "resident should be yes or no"),
        ("name,basic\nA,-5\n", "row 2: basic cannot be negative"),
    ],
)
def test_bad_rows_name_the_row(body, fragment):
    with pytest.raises(RowError, match=fragment):
        read_payroll(io.StringIO(body), OCT)

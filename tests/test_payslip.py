import datetime as dt
from dataclasses import replace

import pytest
from hypothesis import given
from hypothesis import strategies as st

from akatua.money import parse_cedis as c
from akatua.payslip import Pay, compute

OCT_2026 = dt.date(2026, 10, 31)


def test_an_ordinary_monthly_salary_by_hand():
    slip = compute(Pay(OCT_2026, basic=c("5,000"), allowances=c("1,000")))
    assert slip.gross == c("6,000")
    assert slip.ssnit_employee == c("275")  # 5.5% of basic, not of gross
    assert slip.chargeable == c("5,725")
    # 0 + 4 + 10 + 507.50 + (5,725 - 3,668) at 25% = 514.25
    assert slip.paye == c("1,035.75")
    assert slip.net == c("4,689.25")
    assert slip.ssnit_employer == c("650")
    assert slip.employer_cost == c("6,650")


def test_tiers_add_up_to_eighteen_and_a_half_percent():
    slip = compute(Pay(OCT_2026, basic=c("4,321.09")))
    assert slip.tier1 + slip.tier2 == slip.ssnit_employee + slip.ssnit_employer
    assert slip.tier1 == c("583.35")  # 13.5%, rounded


def test_ssnit_stops_at_maximum_insurable_earnings():
    slip = compute(Pay(OCT_2026, basic=c("100,000")))
    assert slip.ssnit_employee == c("3,795")  # 5.5% of 69,000
    assert any(line.label == "Basic above SSNIT cap" for line in slip.lines)


def test_tier3_relief_is_capped_but_the_whole_contribution_is_deducted():
    slip = compute(Pay(OCT_2026, basic=c("1,000"), tier3=c("200")))
    assert slip.tier3_relief == c("165")
    assert slip.net == slip.gross - slip.ssnit_employee - c("200") - slip.total_tax


def test_bonus_within_fifteen_percent_of_annual_basic_is_five_percent_flat():
    slip = compute(Pay(OCT_2026, basic=c("2,000"), bonus=c("3,000")))
    assert slip.bonus_tax == c("150")
    without = compute(Pay(OCT_2026, basic=c("2,000")))
    assert slip.paye == without.paye


def test_bonus_beyond_the_cap_joins_ordinary_income():
    # 15% of 24,000 is 3,600; 1,000 already paid leaves 2,600 of room.
    slip = compute(
        Pay(OCT_2026, basic=c("2,000"), bonus=c("3,000"), bonus_paid_earlier_this_year=c("1,000"))
    )
    assert slip.bonus_tax == c("130")
    assert slip.chargeable == c("2,000") - c("110") + c("400")


def test_junior_staff_overtime_is_five_then_ten_percent():
    # (800 + 600) x 12 = 16,800, inside the GH₵ 18,000 limit; half of basic is 400.
    slip = compute(Pay(OCT_2026, basic=c("800"), overtime=c("600"), junior_staff=True))
    assert slip.overtime_tax == c("20") + c("20")
    assert slip.chargeable == c("756")


def test_overtime_of_senior_staff_is_ordinary_income():
    slip = compute(Pay(OCT_2026, basic=c("1,000"), overtime=c("600")))
    assert slip.overtime_tax == 0
    assert slip.chargeable == c("1,545")


def test_junior_staff_above_the_income_limit_lose_the_overtime_rate():
    slip = compute(Pay(OCT_2026, basic=c("1,400"), overtime=c("200"), junior_staff=True))
    assert slip.overtime_tax == 0  # (1,400 + 200) x 12 = 19,200 > 18,000


def test_non_resident_is_flat():
    slip = compute(Pay(OCT_2026, basic=c("10,000"), bonus=c("1,000"), resident=False))
    assert slip.paye == c("2,362.50")  # 25% of 9,450
    assert slip.bonus_tax == c("200")
    assert slip.bands == []


def test_checked_figures_raise_no_warnings():
    assert compute(Pay(dt.date(2025, 3, 31), basic=c("3,000"))).warnings == []
    assert compute(Pay(OCT_2026, basic=c("3,000"))).warnings == []


def test_basic_below_ssnit_minimum_insurable_earnings_is_flagged():
    # SSNIT's minimum for 2026 is GH₵587.80
    assert any("minimum insurable" in w for w in compute(Pay(OCT_2026, basic=c("500"))).warnings)
    assert compute(Pay(OCT_2026, basic=c("587.80"))).warnings == []


def test_unchecked_figures_are_warned_about(monkeypatch):
    from akatua import rates

    unchecked = tuple(replace(cap, verified=False) for cap in rates.INSURABLE_CAPS)
    monkeypatch.setattr(rates, "INSURABLE_CAPS", unchecked)
    assert any("SSNIT" in w for w in compute(Pay(OCT_2026, basic=c("3,000"))).warnings)


def test_negative_pay_is_refused():
    with pytest.raises(ValueError):
        Pay(OCT_2026, basic=-1)


amounts = st.integers(min_value=0, max_value=c("200,000"))


@given(amounts, amounts, amounts, amounts, st.booleans(), st.booleans())
def test_the_payslip_always_balances(basic, allowances, bonus, overtime, resident, junior):
    slip = compute(
        Pay(OCT_2026, basic, allowances, bonus, overtime, resident=resident, junior_staff=junior)
    )
    assert slip.net == slip.gross - slip.ssnit_employee - slip.total_tax
    assert 0 <= slip.total_tax <= slip.gross
    assert slip.net >= 0
    assert sum(b.taxed for b in slip.bands) == (slip.chargeable if resident else 0)

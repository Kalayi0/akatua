import datetime as dt
import itertools

import pytest
from hypothesis import given
from hypothesis import strategies as st

from akatua.money import parse_cedis as c
from akatua.paye import charge_by_band, graduated_tax
from akatua.rates import RESIDENT_TABLES, NoTableError, resident_table_for

T2024 = resident_table_for(dt.date(2025, 6, 1))
T2026 = resident_table_for(dt.date(2026, 9, 1))


def test_tables_switch_on_the_first_of_september_2026():
    assert resident_table_for(dt.date(2026, 8, 31)) is T2024
    assert resident_table_for(dt.date(2026, 9, 1)) is T2026


def test_no_table_before_2024():
    with pytest.raises(NoTableError):
        resident_table_for(dt.date(2023, 12, 31))


def test_tables_do_not_overlap_or_leave_gaps():
    ordered = sorted(RESIDENT_TABLES, key=lambda t: t.effective_from)
    for earlier, later in itertools.pairwise(ordered):
        assert earlier.effective_to == later.effective_from - dt.timedelta(days=1)
    assert ordered[-1].effective_to is None


@pytest.mark.parametrize(
    ("table", "top"),
    [(T2024, "50,416.67"), (T2026, "50,000")],
)
def test_band_widths_sum_to_the_published_top_threshold(table, top):
    assert sum(b.width for b in table.monthly_bands if b.width) == c(top)
    assert table.monthly_bands[-1].width is None


@pytest.mark.parametrize(
    ("income", "tax"),
    [
        ("0", "0"),
        ("588", "0"),
        ("668", "4"),  # 80 at 5%
        ("768", "14"),  # + 100 at 10%
        ("3,668", "521.50"),  # + 2,900 at 17.5%
        ("19,668", "4,521.50"),  # + 16,000 at 25%
        ("50,000", "13,621.10"),  # + 30,332 at 30%
        ("60,000", "17,121.10"),  # + 10,000 at 35%
    ],
)
def test_2026_table_by_hand(income, tax):
    assert graduated_tax(c(income), T2026) == c(tax)


@pytest.mark.parametrize(
    ("income", "tax"),
    [
        ("490", "0"),
        ("600", "5.50"),
        ("730", "18.50"),
        ("3,896.67", "572.67"),  # 18.50 + 554.17 (3,166.67 at 17.5%, rounded once)
    ],
)
def test_2024_table_by_hand(income, tax):
    assert graduated_tax(c(income), T2024) == c(tax)


def test_working_lists_only_the_bands_reached():
    charges = charge_by_band(c("700"), T2026.monthly_bands)
    assert [ch.taxed for ch in charges] == [c("588"), c("80"), c("32")]


money = st.integers(min_value=0, max_value=c("1,000,000"))


@given(money, money)
def test_more_income_never_means_less_tax(a, b):
    lo, hi = sorted((a, b))
    for table in RESIDENT_TABLES:
        assert graduated_tax(lo, table) <= graduated_tax(hi, table)


@given(money)
def test_effective_rate_stays_below_the_top_rate(income):
    for table in RESIDENT_TABLES:
        assert graduated_tax(income, table) * 100 <= income * 35


@given(money)
def test_one_more_cedi_costs_at_most_35_pesewas_of_tax(income):
    for table in RESIDENT_TABLES:
        extra = graduated_tax(income + 100, table) - graduated_tax(income, table)
        assert 0 <= extra <= 36  # 35, plus at most one pesewa of rounding

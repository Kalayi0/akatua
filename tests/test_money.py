from fractions import Fraction

import pytest
from hypothesis import given
from hypothesis import strategies as st

from akatua.money import AmountError, format_cedis, parse_cedis, percent, round_half_up


@pytest.mark.parametrize(
    ("text", "pesewas"),
    [
        ("0", 0),
        ("490", 49000),
        ("3,166.67", 316667),
        ("1234.5", 123450),
        ("GH₵ 1,000.00", 100000),
        ("GHS 25", 2500),
        ("  12.05 ", 1205),
        ("-3.10", -310),
    ],
)
def test_parse_cedis(text, pesewas):
    assert parse_cedis(text) == pesewas


@pytest.mark.parametrize("text", ["", "abc", "1.234", "1..2", "12.", "--5", "1e3"])
def test_parse_cedis_refuses_what_is_not_money(text):
    with pytest.raises(AmountError):
        parse_cedis(text)


@given(st.integers(min_value=-(10**12), max_value=10**12))
def test_format_and_parse_round_trip(pesewas):
    assert parse_cedis(format_cedis(pesewas)) == pesewas
    assert parse_cedis(format_cedis(pesewas, symbol=True)) == pesewas


def test_format_groups_thousands():
    assert format_cedis(5041667) == "50,416.67"
    assert format_cedis(5, symbol=True) == "GH₵ 0.05"


@pytest.mark.parametrize(
    ("value", "expected"),
    [
        (Fraction(1, 2), 1),
        (Fraction(3, 2), 2),
        (Fraction(149, 100), 1),
        (Fraction(-1, 2), -1),
        (Fraction(7), 7),
    ],
)
def test_round_half_up(value, expected):
    assert round_half_up(value) == expected


def test_percent_is_exact():
    assert percent("17.5") == Fraction(7, 40)
    assert percent("5.5") * 100000 == 5500

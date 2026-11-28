"""Graduated PAYE on a month's chargeable income."""

from __future__ import annotations

from dataclasses import dataclass
from fractions import Fraction

from akatua.money import round_half_up
from akatua.rates import Band, TaxTable


@dataclass(frozen=True)
class BandCharge:
    lower: int  # pesewas, inclusive
    upper: int | None
    rate: Fraction
    taxed: int  # pesewas of income that fell in this band
    tax: Fraction  # exact; rounded once, by the caller


def charge_by_band(chargeable: int, bands: tuple[Band, ...]) -> list[BandCharge]:
    """Split ``chargeable`` pesewas across the bands, lowest first.

    Only bands the income reaches are returned, so the list reads as the
    working a payroll officer would write down.
    """
    if chargeable < 0:
        raise ValueError("chargeable income cannot be negative")
    charges: list[BandCharge] = []
    lower = 0
    remaining = chargeable
    for band in bands:
        if remaining <= 0:
            break
        taxed = remaining if band.width is None else min(remaining, band.width)
        upper = None if band.width is None else lower + band.width
        charges.append(BandCharge(lower, upper, band.rate, taxed, taxed * band.rate))
        remaining -= taxed
        lower = upper if upper is not None else lower
    return charges


def graduated_tax(chargeable: int, table: TaxTable) -> int:
    """Monthly PAYE in pesewas, rounded once to the nearest pesewa."""
    return round_half_up(
        sum((c.tax for c in charge_by_band(chargeable, table.monthly_bands)), Fraction(0))
    )

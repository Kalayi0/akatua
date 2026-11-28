"""Money is integer pesewas, everywhere.

A cedi is 100 pesewas. Floats cannot represent 0.10 exactly, and a payroll
that is a pesewa out on one payslip is a payroll somebody has to reconcile by
hand at the end of the year. So amounts are parsed once, at the edge, into an
``int`` of pesewas, and only turned back into text for display.
"""

from __future__ import annotations

import re
from fractions import Fraction

_AMOUNT = re.compile(r"^(?P<sign>-)?(?P<cedis>\d+)(?:\.(?P<pesewas>\d{1,2}))?$")


class AmountError(ValueError):
    """Text that is not an amount of cedis."""


def parse_cedis(text: str) -> int:
    """Parse ``"1,234.5"`` or ``"GH₵ 1234.50"`` into pesewas (``123450``).

    More than two decimal places is refused rather than rounded: an amount
    with a third decimal is a typo or a spreadsheet artefact, and quietly
    rounding it hides which.
    """
    cleaned = text.strip()
    for prefix in ("GH₵", "GH¢", "GHS", "GHC", "₵", "¢"):
        if cleaned.upper().startswith(prefix.upper()):
            cleaned = cleaned[len(prefix) :]
            break
    cleaned = cleaned.replace(",", "").replace(" ", "")
    match = _AMOUNT.match(cleaned)
    if not match:
        raise AmountError(f"not an amount of cedis: {text!r}")
    pesewas = int(match["cedis"]) * 100 + int((match["pesewas"] or "0").ljust(2, "0"))
    return -pesewas if match["sign"] else pesewas


def format_cedis(pesewas: int, *, symbol: bool = False) -> str:
    """``123450`` → ``"1,234.50"`` (or ``"GH₵ 1,234.50"``)."""
    sign = "-" if pesewas < 0 else ""
    cedis, rem = divmod(abs(pesewas), 100)
    body = f"{sign}{cedis:,}.{rem:02d}"
    return f"GH₵ {body}" if symbol else body


def round_half_up(value: Fraction) -> int:
    """Round an exact fraction of pesewas to the nearest pesewa, halves up.

    Tax is computed exactly as a fraction and rounded once at the end, so the
    order the bands are added in cannot change the answer.
    """
    if value < 0:
        return -round_half_up(-value)
    whole, rem = divmod(value.numerator, value.denominator)
    return whole + (1 if 2 * rem >= value.denominator else 0)


def percent(rate: str) -> Fraction:
    """``percent("17.5")`` → ``Fraction(7, 40)``. Rates are written as on the GRA table."""
    return Fraction(rate) / 100

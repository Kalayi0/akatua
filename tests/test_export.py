import json
from pathlib import Path

from akatua.export import cases_document, rates_document

ROOT = Path(__file__).resolve().parent.parent


def test_the_web_page_has_the_current_rates():
    on_disk = json.loads((ROOT / "web" / "src" / "data" / "rates.json").read_text())
    assert on_disk == rates_document(), "run: python -m akatua.export"


def test_the_shared_cases_are_current():
    on_disk = json.loads((ROOT / "tests" / "data" / "cases.json").read_text())
    assert on_disk == cases_document(), "run: python -m akatua.export"


def test_the_cases_reach_every_rule():
    cases = cases_document()
    slips = [c["slip"] for c in cases]
    assert any(s["bonus_tax"] for s in slips)
    assert any(s["overtime_tax"] for s in slips)
    assert any(not c["pay"]["resident"] for c in cases)
    assert any(c["pay"]["basic"] > 6900000 for c in cases)  # above the SSNIT cap
    assert any(len(c["bands"]) == 7 for c in cases)  # into the 35% band
    assert {c["pay"]["pay_date"][:7] for c in cases} >= {"2026-08", "2026-09"}

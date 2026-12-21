"""
Phase 0 safety check for Baba Astrologer.

Run from the project root:
    python -m tests.check_consistency

It checks three things:
1. The natal chart (astrology/engine.py) matches the transit module
   (astrology/transits.py) when the transit moment = the birth moment.
2. Both match an independent Swiss Ephemeris calculation (Lahiri).
3. Lahiri Ayanamsa and Mean Rahu/Ketu are still in use.

If anything is wrong, it prints FAIL and exits with an error.
"""

import sys
import swisseph as swe

from astrology.engine import calculate_birth_chart
from astrology.transits import calculate_transits

# Allowed difference in degrees. PyJHora and raw Swiss Ephemeris can
# differ by a few thousandths of a degree; a planet mix-up differs by
# many degrees, so 0.05 catches real errors without false alarms.
TOLERANCE = 0.05

# Sample birth used throughout the project's tests.
BIRTH = ("2015-09-25", "13:29:13", "Bangalore", 12.972, 77.594, 5.5)

PLANETS = {
    "Sun": swe.SUN,
    "Moon": swe.MOON,
    "Mars": swe.MARS,
    "Mercury": swe.MERCURY,
    "Jupiter": swe.JUPITER,
    "Venus": swe.VENUS,
    "Saturn": swe.SATURN,
}


def angle_difference(a, b):
    """Smallest difference between two longitudes (handles 359 vs 1)."""
    return abs((a - b + 180) % 360 - 180)


def main():
    chart = calculate_birth_chart(*BIRTH)
    transit = calculate_transits(*BIRTH, *BIRTH)

    # Independent reference: pure Swiss Ephemeris with Lahiri.
    swe.set_sid_mode(swe.SIDM_LAHIRI)
    hours = 13 + 29 / 60 + 13 / 3600 - 5.5  # local time -> UTC
    jd = swe.julday(2015, 9, 25, hours)

    reference = {
        name: swe.calc_ut(jd, pid, swe.FLG_SIDEREAL | swe.FLG_SWIEPH)[0][0]
        for name, pid in PLANETS.items()
    }
    rahu = swe.calc_ut(jd, swe.MEAN_NODE, swe.FLG_SIDEREAL | swe.FLG_SWIEPH)[0][0]
    reference["Rahu"] = rahu
    reference["Ketu"] = (rahu + 180) % 360

    failures = 0
    print(f"{'Planet':8}{'Chart':>10}{'Transit':>10}{'Reference':>11}  Result")

    for name, expected in reference.items():
        natal = chart["planets"][name]["absolute_longitude"]
        moving = transit["planetary_transits"][name]["absolute_longitude"]

        ok = (
            angle_difference(natal, expected) <= TOLERANCE
            and angle_difference(moving, expected) <= TOLERANCE
        )
        failures += 0 if ok else 1

        print(
            f"{name:8}{natal:10.3f}{moving:10.3f}{expected:11.3f}  "
            f"{'ok' if ok else 'FAIL'}"
        )

    settings_ok = (
        chart["ayanamsa"] == "Lahiri"
        and "Mean" in chart["node_mode"]
        and transit["ayanamsa"] == "Lahiri"
    )
    print("\nLahiri + Mean nodes reported:", "ok" if settings_ok else "FAIL")
    failures += 0 if settings_ok else 1

    if failures:
        print(f"\nFAIL: {failures} problem(s) found.")
        sys.exit(1)

    print("\nPASS: chart, transits and reference all agree.")


if __name__ == "__main__":
    main()

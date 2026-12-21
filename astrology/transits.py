
import swisseph as swe
from datetime import datetime

from jhora.panchanga import drik
from astrology.engine import calculate_birth_chart


SIGNS = [
    "Aries", "Taurus", "Gemini", "Cancer",
    "Leo", "Virgo", "Libra", "Scorpio",
    "Sagittarius", "Capricorn", "Aquarius", "Pisces"
]

PLANETS = {
    swe.SUN: "Sun",
    swe.MOON: "Moon",
    swe.MARS: "Mars",
    swe.MERCURY: "Mercury",
    swe.JUPITER: "Jupiter",
    swe.VENUS: "Venus",
    swe.SATURN: "Saturn"
}


def create_julian_day(date, time, timezone):
    """Convert local date and time into Julian Day."""

    dt = datetime.strptime(
        f"{date} {time}",
        "%Y-%m-%d %H:%M:%S"
    )

    jd = swe.julday(
        dt.year,
        dt.month,
        dt.day,
        dt.hour + dt.minute / 60 + dt.second / 3600
    )

    return jd, jd - timezone / 24


def calculate_transits(
    date_of_birth,
    time_of_birth,
    birth_place_name,
    birth_latitude,
    birth_longitude,
    birth_timezone,
    transit_date,
    transit_time,
    transit_place_name,
    transit_latitude,
    transit_longitude,
    transit_timezone
):
    """
    Calculate planetary transits relative to a natal chart.

    All date strings: YYYY-MM-DD
    All time strings: HH:MM:SS
    Timezones: UTC offsets, e.g. India = 5.5
    """

    try:
        drik.set_ayanamsa_mode("LAHIRI")

        # 1. Calculate natal D1 chart
        natal_chart = calculate_birth_chart(
            date_of_birth=date_of_birth,
            time_of_birth=time_of_birth,
            place_name=birth_place_name,
            latitude=birth_latitude,
            longitude=birth_longitude,
            timezone=birth_timezone
        )

        natal_lagna = SIGNS.index(
            natal_chart["lagna"]["sign"]
        )

        natal_moon = natal_chart["planets"]["Moon"]

        natal_moon_sign = SIGNS.index(
            natal_moon["sign"]
        )

        # 2. Calculate transit Julian Day
        transit_timezone = float(transit_timezone)

        if not -12 <= transit_timezone <= 14:
            raise ValueError("Invalid transit timezone.")

        jd, jd_utc = create_julian_day(
            transit_date,
            transit_time,
            transit_timezone
        )

        transit_place = drik.Place(
            transit_place_name,
            float(transit_latitude),
            float(transit_longitude),
            transit_timezone
        )

        # 3. Calculate planetary positions
        results = {}

        for planet_id, planet_name in PLANETS.items():

            longitude = drik.sidereal_longitude(
                jd_utc,
                planet_id,
                transit_place
            )

            results[planet_name] = create_transit_position(
                longitude,
                natal_lagna,
                natal_moon_sign
            )

        # 4. Calculate Mean Rahu
        rahu_longitude = drik.sidereal_longitude(
            jd_utc,
            swe.MEAN_NODE,
            transit_place
        )

        results["Rahu"] = create_transit_position(
            rahu_longitude,
            natal_lagna,
            natal_moon_sign
        )

        # 5. Ketu is opposite Rahu
        ketu_longitude = (rahu_longitude + 180) % 360

        results["Ketu"] = create_transit_position(
            ketu_longitude,
            natal_lagna,
            natal_moon_sign
        )

        return {
            "transit_date": transit_date,
            "transit_time": transit_time,
            "transit_location": transit_place_name,
            "ayanamsa": "Lahiri",
            "node_mode": "Mean Nodes",
            "natal_ascendant": natal_chart["lagna"]["sign"],
            "natal_moon_sign": natal_moon["sign"],
            "planetary_transits": results
        }

    except Exception as error:
        raise RuntimeError(
            f"Transit calculation failed: {error}"
        ) from error


def create_transit_position(
    longitude,
    natal_lagna,
    natal_moon_sign
):
    """Format transit position and natal-house relationships."""

    longitude = float(longitude) % 360

    sign_index = int(longitude // 30)

    degree = longitude % 30

    house_from_lagna = (
        sign_index - natal_lagna
    ) % 12 + 1

    house_from_moon = (
        sign_index - natal_moon_sign
    ) % 12 + 1

    return {
        "sign": SIGNS[sign_index],
        "degree": round(degree, 4),
        "absolute_longitude": round(longitude, 4),
        "house_from_natal_lagna": house_from_lagna,
        "house_from_natal_moon": house_from_moon
    }

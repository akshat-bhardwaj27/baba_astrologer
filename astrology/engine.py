import swisseph as swe #yeh hai Swiss Ephemeris, a bahut mastly accurate library for planet positions
from datetime import datetime

from jhora.panchanga import drik

drik.set_ayanamsa_mode("LAHIRI")
SIGNS = [
    "Aries", "Taurus", "Gemini", "Cancer",
    "Leo", "Virgo", "Libra", "Scorpio",
    "Sagittarius", "Capricorn", "Aquarius", "Pisces"
]

# Swiss Ephemeris planet IDs -> names.
# (Same approach as astrology/transits.py. This does not depend on
# PyJHora's internal planet numbering, which was mislabelling
# Mars, Mercury, Jupiter and Venus.)
SWISS_PLANET_NAMES = {
    swe.SUN: "Sun",
    swe.MOON: "Moon",
    swe.MARS: "Mars",
    swe.MERCURY: "Mercury",
    swe.JUPITER: "Jupiter",
    swe.VENUS: "Venus",
    swe.SATURN: "Saturn"
}


#if user give latitude amd longitude for location
def format_position(longitude, lagna_sign):
    """Convert planetary longitude into sign, degree and house."""

    longitude = float(longitude) % 360

    sign_index = int(longitude // 30)
    degree = longitude % 30

    house = (sign_index - lagna_sign) % 12 + 1

    return {
        "sign": SIGNS[sign_index],
        "degree": round(degree, 4),
        "absolute_longitude": round(longitude, 4),
        "house": int(house)
    }


def calculate_birth_chart(
    date_of_birth,
    time_of_birth,
    place_name,
    latitude,
    longitude,
    timezone
):
    """
    Calculate a basic Vedic birth chart using PyJHora.

    Date: YYYY-MM-DD
    Time: HH:MM:SS
    Timezone: UTC offset (India = 5.5)
    """

    try:
        birth = datetime.strptime(
            f"{date_of_birth} {time_of_birth}",
            "%Y-%m-%d %H:%M:%S"
        )

        timezone = float(timezone)

        if not -12 <= timezone <= 14:
            raise ValueError("Invalid UTC timezone offset.")

        # Julian Day in local civil time
        jd = swe.julday(
            birth.year,
            birth.month,
            birth.day,
            birth.hour
            + birth.minute / 60
            + birth.second / 3600
        )

        place = drik.Place(
            place_name,
            float(latitude),
            float(longitude),
            timezone
        )

        # Calculate Ascendant
        ascendant = drik.ascendant(jd, place)

        lagna_sign = int(ascendant[0])

        lagna = {
            "sign": SIGNS[lagna_sign],
            "degrees": round(float(ascendant[1]), 4),
            "nakshatra_index": int(ascendant[2]),
            "pada": int(ascendant[3])
        }

        # Convert local Julian Day to UTC
        jd_utc = jd - timezone / 24

        planets = {}

        # Calculate the seven classical planets.
        # Rahu and Ketu are calculated separately below (Mean nodes).
        for swiss_id, planet_name in SWISS_PLANET_NAMES.items():

            planetary_longitude = drik.sidereal_longitude(
                jd_utc,
                swiss_id,
                place
            )

            planets[planet_name] = format_position(
                planetary_longitude,
                lagna_sign
            )

        # Calculate Mean Rahu directly using Swiss Ephemeris
        rahu_longitude = drik.sidereal_longitude(
            jd_utc,
            swe.MEAN_NODE,
            place
        )

        planets["Rahu"] = format_position(
            rahu_longitude,
            lagna_sign
        )

        # Ketu is exactly opposite Rahu
        ketu_longitude = (rahu_longitude + 180) % 360

        planets["Ketu"] = format_position(
            ketu_longitude,
            lagna_sign
        )

        return {
            "birth_details": {
                "date": date_of_birth,
                "time": time_of_birth,
                "place": place_name,
                "latitude": latitude,
                "longitude": longitude,
                "timezone": timezone
            },
            "ayanamsa": "Lahiri",
            "node_mode": "Mean Rahu / Mean Ketu",
            "house_system": "Whole Sign",
            "lagna": lagna,
            "planets": planets
        }
#Error handling absic
    except Exception as error:
        raise RuntimeError(
            f"Birth chart calculation failed: {error}"
        ) from error

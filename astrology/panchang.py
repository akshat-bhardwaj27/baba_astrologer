
import swisseph as swe
from jhora.panchanga import drik


TITHI_NAMES = [
    "Pratipada", "Dwitiya", "Tritiya", "Chaturthi",
    "Panchami", "Shashthi", "Saptami", "Ashtami",
    "Navami", "Dashami", "Ekadashi", "Dwadashi",
    "Trayodashi", "Chaturdashi"
]

NAKSHATRA_NAMES = [
    "Ashwini", "Bharani", "Krittika", "Rohini",
    "Mrigashira", "Ardra", "Punarvasu", "Pushya",
    "Ashlesha", "Magha", "Purva Phalguni",
    "Uttara Phalguni", "Hasta", "Chitra", "Swati",
    "Vishakha", "Anuradha", "Jyeshtha", "Mula",
    "Purva Ashadha", "Uttara Ashadha", "Shravana",
    "Dhanishtha", "Shatabhisha", "Purva Bhadrapada",
    "Uttara Bhadrapada", "Revati"
]

YOGA_NAMES = [
    "Vishkambha", "Priti", "Ayushman", "Saubhagya",
    "Shobhana", "Atiganda", "Sukarma", "Dhriti",
    "Shula", "Ganda", "Vriddhi", "Dhruva",
    "Vyaghata", "Harshana", "Vajra", "Siddhi",
    "Vyatipata", "Variyana", "Parigha", "Shiva",
    "Siddha", "Sadhya", "Shubha", "Shukla",
    "Brahma", "Indra", "Vaidhriti"
]

MOVABLE_KARANAS = [
    "Bava", "Balava", "Kaulava", "Taitila",
    "Garaja", "Vanija", "Vishti"
]

VAARA_NAMES = [
    "Sunday", "Monday", "Tuesday", "Wednesday",
    "Thursday", "Friday", "Saturday"
]


def karana_name(number):
    """Convert the 1-60 Karana index into its traditional name."""

    if number == 1:
        return "Kimstughna"

    if 2 <= number <= 57:
        return MOVABLE_KARANAS[(number - 2) % 7]

    final_karanas = {
        58: "Shakuni",
        59: "Chatushpada",
        60: "Naga"
    }

    return final_karanas.get(number, "Unknown")


def tithi_name(number):
    """Return Tithi name and Paksha."""

    paksha = "Shukla" if number <= 15 else "Krishna"
    index = number if number <= 15 else number - 15

    if index == 15:
        name = "Purnima" if paksha == "Shukla" else "Amavasya"
    else:
        name = TITHI_NAMES[index - 1]

    return name, paksha


def format_local_hours(value):
    """
    Convert hours from local midnight into a readable time.

    Also preserves the day offset in case a time crosses midnight.
    """

    if value is None:
        return None

    total_seconds = round(float(value) * 3600)

    day_offset, seconds = divmod(total_seconds, 86400)

    hours, remainder = divmod(seconds, 3600)
    minutes, seconds = divmod(remainder, 60)

    return {
        "time": f"{hours:02d}:{minutes:02d}:{seconds:02d}",
        "day_offset": day_offset
    }


def timing_data(start, end):
    return {
        "starts_at": format_local_hours(start),
        "ends_at": format_local_hours(end)
    }


def calculate_panchang(
    date,
    time,
    place_name,
    latitude,
    longitude,
    timezone
):
    """
    Calculate moment-specific Vedic Panchang.

    Date: YYYY-MM-DD
    Time: HH:MM:SS
    Timezone: UTC offset (India = 5.5)
    """

    try:
        # Keep calculation settings consistent with D1 and D9.
        drik.set_ayanamsa_mode("LAHIRI")

        # Create Julian Day from local civil time.
        year, month, day = map(int, date.split("-"))
        hour, minute, second = map(int, time.split(":"))

        timezone = float(timezone)

        if not -12 <= timezone <= 14:
            raise ValueError("Invalid timezone offset.")

        jd = swe.julday(
            year,
            month,
            day,
            hour + minute / 60 + second / 3600
        )

        # PyJHora requires a Place object.
        place = drik.Place(
            place_name,
            float(latitude),
            float(longitude),
            timezone
        )

        # Sunrise and sunset
        sunrise_result = drik.sunrise(jd, place)
        sunset_result = drik.sunset(jd, place)

        # Tithi
        tithi_result = drik.tithi(jd, place)

        tithi_number = int(tithi_result[0])
        tithi, paksha = tithi_name(tithi_number)

        # Nakshatra
        nakshatra_result = drik.nakshatra(jd, place)

        nakshatra_number = int(nakshatra_result[0])
        nakshatra_pada = int(nakshatra_result[1])

        nakshatra = NAKSHATRA_NAMES[nakshatra_number - 1]

        # Actual indices in installed PyJHora 5.0.6
        nakshatra_start = float(nakshatra_result[2])
        nakshatra_end = float(nakshatra_result[3])

        # Calculate remaining fraction independently
        current_hours = (
            hour + minute / 60 + second / 3600
        )

        nakshatra_duration = nakshatra_end - nakshatra_start

        if nakshatra_duration <= 0:
            raise ValueError("Invalid Nakshatra duration.")
            

        fraction_remaining = max(
            0.0,
            min(
                1.0,
                (nakshatra_end - current_hours) / nakshatra_duration
            )
        )

        # Yoga
        yoga_result = drik.yogam(jd, place)

        yoga_number = int(yoga_result[0])
        yoga = YOGA_NAMES[yoga_number - 1]

        # Karana
        karana_result = drik.karana(jd, place)

        karana_number = int(karana_result[0])

        # Vaara
        vaara_number = int(drik.vaara(jd, place))
        vaara = VAARA_NAMES[vaara_number]

        return {
            "input": {
                "date": date,
                "time": time,
                "place": place_name,
                "latitude": latitude,
                "longitude": longitude,
                "timezone": timezone
            },

            "ayanamsa": "Lahiri",
            "calculation_mode": "Moment-specific",

            "vaara": {
                "number": vaara_number,
                "name": vaara
            },

            "sunrise": {
                "local_time": sunrise_result[1],
                "hours_from_midnight": float(sunrise_result[0])
            },

            "sunset": {
                "local_time": sunset_result[1],
                "hours_from_midnight": float(sunset_result[0])
            },

            "tithi": {
                "number": tithi_number,
                "name": tithi,
                "paksha": paksha,
                **timing_data(
                    tithi_result[1],
                    tithi_result[2]
                )
            },

            "nakshatra": {
                "number": nakshatra_number,
                "name": nakshatra,
                "pada": nakshatra_pada,
                "fraction_remaining": round(fraction_remaining, 6),
                **timing_data(
                    nakshatra_start,
                    nakshatra_end
                )
            },

            "yoga": {
                "number": yoga_number,
                "name": yoga,
                "fraction_remaining": float(yoga_result[3]),
                **timing_data(
                    yoga_result[1],
                    yoga_result[2]
                )
            },

            "karana": {
                "number": karana_number,
                "name": karana_name(karana_number),
                **timing_data(
                    karana_result[1],
                    karana_result[2]
                )
            }
        }

    except Exception as error:
        raise RuntimeError(
            f"Panchang calculation failed: {error}"
        ) from error

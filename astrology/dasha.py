#mathematics to calculate diff dashas of insaan using details
from jhora.horoscope.dhasa.graha import vimsottari
from jhora.panchanga import drik


def calculate_vimshottari_dasha(
    date_of_birth,
    time_of_birth,
    place_name,
    latitude,
    longitude,
    timezone
):
    """
    Calculate Vimshottari Mahadasha and Antardasha.

    Date: YYYY-MM-DD
    Time: HH:MM:SS
    Timezone: UTC offset (India = 5.5)
    """

    try:
        # Keep the same Ayanamsa as the D1 and D9 engines
        drik.set_ayanamsa_mode("LAHIRI")

        # Convert birth date into tuples
        year, month, day = map(
            int, date_of_birth.split("-")
        )

        hour, minute, second = map(
            int, time_of_birth.split(":")
        )

        dob = (year, month, day)
        tob = (hour, minute, second)

        # PyJHora place format
        place = drik.Place(
         place_name,
         float(latitude),
         float(longitude),
         float(timezone)
        )

        # Calculate Dasha and Antardasha
        balance, periods = vimsottari.get_dhasa_antardhasa(
         dob,
         tob,
         place,
        divisional_chart_factor=1,
        dhasa_level_index=2,
        return_exact_bounds=True
        )

        return {
            "birth_details": {
                "date": date_of_birth,
                "time": time_of_birth,
                "place": place_name
            },
            "system": "Vimshottari Dasha",
            "ayanamsa": "Lahiri",
            "balance": balance,
            "periods": periods
        }

    except Exception as error:
        raise RuntimeError(
            f"Dasha calculation failed: {error}"
        ) from error

#Panchange ka positives negatives se muhurat nikalna, very calculations
from datetime import datetime, timedelta

from astrology.panchang import calculate_panchang


def score_panchang(panchang, rules):
    """
    Score a Panchang result using user-configured rules.

    Each rule can contain:
    - preferred: values receiving positive points
    - avoided: values receiving negative points
    - weight: points assigned to the rule
    """

    fields = {
        "vaara": panchang["vaara"]["name"],
        "tithi": panchang["tithi"]["name"],
        "nakshatra": panchang["nakshatra"]["name"],
        "yoga": panchang["yoga"]["name"],
        "karana": panchang["karana"]["name"]
    }

    total_score = 0
    explanations = []

    for category, rule in rules.items():

        if category not in fields:
            continue

        current_value = fields[category]

        preferred = rule.get("preferred", [])
        avoided = rule.get("avoided", [])
        weight = float(rule.get("weight", 10))

        if current_value in avoided:

            total_score -= weight

            explanations.append({
                "category": category,
                "value": current_value,
                "result": "Avoided",
                "points": -weight
            })

        elif current_value in preferred:

            total_score += weight

            explanations.append({
                "category": category,
                "value": current_value,
                "result": "Preferred",
                "points": weight
            })

    return {
        "score": total_score,
        "explanations": explanations
    }


def search_muhurta_candidates(
    start_date,
    end_date,
    place_name,
    latitude,
    longitude,
    timezone,
    rules,
    start_time="09:00:00",
    end_time="17:00:00",
    interval_minutes=30,
    limit=10
):
    """
    Search and rank candidate time slots.

    Dates: YYYY-MM-DD
    Times: HH:MM:SS
    All times are local to the specified location.

    This returns sampled candidate times, not exact
    continuous Muhurta boundaries.
    """

    start = datetime.strptime(start_date, "%Y-%m-%d")
    end = datetime.strptime(end_date, "%Y-%m-%d")

    daily_start = datetime.strptime(
        start_time, "%H:%M:%S"
    ).time()

    daily_end = datetime.strptime(
        end_time, "%H:%M:%S"
    ).time()

    if end < start:
        raise ValueError("End date must not precede start date.")

    if (end - start).days > 30:
        raise ValueError("Maximum search range is 31 calendar days.")

    if interval_minutes <= 0 or interval_minutes > 1440:
        raise ValueError("Invalid sampling interval.")

    if daily_end <= daily_start:
        raise ValueError("End time must be after start time.")

    candidates = []

    current_date = start

    while current_date <= end:

        current_time = datetime.combine(
            current_date.date(),
            daily_start
        )

        daily_end_datetime = datetime.combine(
            current_date.date(),
            daily_end
        )

        while current_time <= daily_end_datetime:

            date_string = current_time.strftime("%Y-%m-%d")
            time_string = current_time.strftime("%H:%M:%S")

            panchang = calculate_panchang(
                date=date_string,
                time=time_string,
                place_name=place_name,
                latitude=latitude,
                longitude=longitude,
                timezone=timezone
            )

            evaluation = score_panchang(
                panchang,
                rules
            )

            candidates.append({
                "date": date_string,
                "time": time_string,
                "score": evaluation["score"],
                "explanations": evaluation["explanations"],
                "panchang": {
                    "vaara": panchang["vaara"]["name"],
                    "tithi": panchang["tithi"]["name"],
                    "paksha": panchang["tithi"]["paksha"],
                    "nakshatra": panchang["nakshatra"]["name"],
                    "yoga": panchang["yoga"]["name"],
                    "karana": panchang["karana"]["name"]
                }
            })

            current_time += timedelta(
                minutes=interval_minutes
            )

        current_date += timedelta(days=1)

    # Highest score first; chronological order for ties
    candidates.sort(
        key=lambda item: (-item["score"], item["date"], item["time"])
    )

    return {
        "search": {
            "start_date": start_date,
            "end_date": end_date,
            "place": place_name,
            "interval_minutes": interval_minutes
        },
        "total_candidates_evaluated": len(candidates),
        "top_candidates": candidates[:limit]
    }

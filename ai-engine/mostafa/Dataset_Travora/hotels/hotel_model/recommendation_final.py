
import numpy as np
import pandas as pd
import joblib
from pathlib import Path

from sklearn.metrics.pairwise import cosine_similarity
from preprocessing import FACILITY_COLUMNS
from preference_evidence import requested_preferences, preference_evidence

def recommend_v2(
    city="All",
    budget=4000,
    guests=2,
    facilities=None,
    property_type="All",
    preferences="",
    min_rating=None,
    segment="All",
    require_all_facilities=True,
    exclude_unrated=False,
    top_n=10,
    weights=None,
    hotel_ids=None,
    allow_fallback=False
):

    if budget <= 0 or guests < 1 or top_n < 1:
        raise ValueError("Invalid budget or guest count")

    bundle = joblib.load(
        Path(__file__).with_name("models") / "recommendation_model.pkl"
    )

    data = bundle["data"].copy()
    matrix = bundle["matrix"]
    vectorizer = bundle["vectorizer"]

    facilities = facilities or []

    if weights is None:
        weights = {
            "similarity": 0.20,
            "rating": 0.30,
            "price": 0.20,
            "facilities": 0.30
        }

    selected = [
        f for f in facilities
        if f in FACILITY_COLUMNS
    ]

    # Mandatory filters

    mask = (
        data["min_egp_price_per_night"].le(budget)
        & data["max_guests"].ge(guests)
    )

    if hotel_ids is not None:
        mask &= data["hotel_id"].astype(str).isin({str(value) for value in hotel_ids})

    if city != "All":
        mask &= data["city"].eq(city)

    if property_type != "All":
        mask &= data["property_type_enriched"].eq(
            property_type
        )

    if segment != "All":
        mask &= data["property_segment"].eq(segment)

    if min_rating is not None:
        mask &= data["review_score"].ge(min_rating)

    if exclude_unrated:
        mask &= data["has_rating"].eq(1)

    if selected and require_all_facilities:

        mask &= data[selected].eq(1).all(axis=1)

    indices = np.flatnonzero(mask.to_numpy())

    using_fallback = len(indices) == 0 and allow_fallback
    if using_fallback:
        fallback_mask = pd.Series(True, index=data.index)
        if hotel_ids is not None:
            fallback_mask &= data["hotel_id"].astype(str).isin({str(value) for value in hotel_ids})
        indices = np.flatnonzero(fallback_mask.to_numpy())

    if len(indices) == 0:
        return pd.DataFrame()

    candidates = data.iloc[indices].copy()
    candidates["is_alternative"] = using_fallback
    candidates["unmet_conditions"] = ""

    # Content similarity

    query = " ".join([
        preferences,
        *[f.replace("_", " ") for f in selected]
    ])

    query_vector = vectorizer.transform([query])

    candidates["content_score"] = cosine_similarity(
        query_vector,
        matrix[indices]
    ).flatten()

    recognized = requested_preferences(preferences)
    candidates["preference_support"] = 0.0
    candidates["preference_conflict"] = 0.0
    candidates["preference_notes"] = ""
    if recognized:
        evidence = [
            preference_evidence(row.title, row.description, recognized)
            for row in candidates.itertuples()
        ]
        candidates["preference_support"] = [item[0] for item in evidence]
        candidates["preference_conflict"] = [item[1] for item in evidence]
        candidates["preference_notes"] = [item[2] for item in evidence]
        candidates["content_score"] = (
            0.25 * candidates["content_score"]
            + 0.75 * candidates["preference_support"]
        )

    # Bayesian rating

    global_rating = data["review_score"].mean()

    votes = candidates["number_of_reviews"].fillna(0)

    rating = candidates["review_score"].fillna(
        global_rating
    )

    m = 20

    candidates["rating_score"] = (
        (votes * rating + m * global_rating)
        / (votes + m)
    ) / 10

    # Price score

    candidates["price_score"] = (
        1 -
        candidates["min_egp_price_per_night"] / budget
    ).clip(0, 1)

    # Facilities score

    if selected:

        candidates["facilities_score"] = (
            candidates[selected].sum(axis=1)
            / len(selected)
        )

    else:
        candidates["facilities_score"] = 0.0

    # Disable irrelevant weights

    weights = weights.copy()

    if not preferences.strip() and not selected:
        weights["similarity"] = 0

    if query_vector.nnz == 0 and not recognized:
        weights["similarity"] = 0

    if not selected:
        weights["facilities"] = 0

    total_weight = sum(weights.values())

    if total_weight <= 0:
        raise ValueError("Total weight must be positive")

    weights = {
        key: value / total_weight
        for key, value in weights.items()
    }

    # Final ranking

    candidates["recommendation_score"] = 100 * (
        weights["similarity"]
        * candidates["content_score"]

        + weights["rating"]
        * candidates["rating_score"]

        + weights["price"]
        * candidates["price_score"]

        + weights["facilities"]
        * candidates["facilities_score"]
    )

    # Explicit contradictory claims reduce the match score for the requested preference.
    candidates["recommendation_score"] *= (
        1 - 0.5 * candidates["preference_conflict"]
    )

    if using_fallback:
        def unmet(row):
            reasons = []
            if city != "All" and row["city"] != city:
                reasons.append(f"Different city: {row['city']} (requested {city})")
            if row["min_egp_price_per_night"] > budget:
                excess = row["min_egp_price_per_night"] - budget
                reasons.append(f"Over budget by EGP {excess:,.0f}")
            if row["max_guests"] < guests:
                reasons.append(f"Capacity {row['max_guests']:.0f}, requested {guests}")
            if property_type != "All" and row["property_type_enriched"] != property_type:
                reasons.append(f"Different property type: {row['property_type_enriched']}")
            if segment != "All" and row["property_segment"] != segment:
                reasons.append(f"Different segment: {row['property_segment']}")
            if min_rating is not None and not row["review_score"] >= min_rating:
                reasons.append(f"Original rating unavailable or below {min_rating}")
            if exclude_unrated and row["has_rating"] != 1:
                reasons.append("No original guest rating")
            if require_all_facilities:
                reasons.extend(f"Requested service unavailable in data: {f.replace('_', ' ')}"
                               for f in selected if row[f] != 1)
            return reasons

        reasons = candidates.apply(unmet, axis=1)
        candidates["unmet_conditions"] = reasons.map(lambda values: "\n".join(values))
        candidates["unmet_count"] = reasons.map(len)
        candidates["budget_excess"] = (
            candidates["min_egp_price_per_night"] - budget
        ).clip(lower=0)
        return candidates.sort_values(
            ["unmet_count", "budget_excess", "recommendation_score"],
            ascending=[True, True, False], kind="stable"
        ).head(top_n)

    return candidates.sort_values(
        "recommendation_score",
        ascending=False
    ).head(top_n)

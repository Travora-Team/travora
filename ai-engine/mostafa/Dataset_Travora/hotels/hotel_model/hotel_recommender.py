"""Notebook interface to the saved model used by Streamlit."""
from recommendation_final import recommend_v2

def recommend_hotels(data=None, city="All", budget=4000, guests=2,
                     facilities=None, min_rating=None, top_n=10,
                     rating_weight=None, preferences="", exclude_unrated=False,
                     allow_fallback=False):
    """Optional data restricts hotel IDs. Property values come from the saved model."""
    weights = None
    if rating_weight is not None:
        if not 0 <= rating_weight <= 1:
            raise ValueError("rating_weight must be between 0 and 1")
        weights = dict(similarity=0, facilities=0, rating=rating_weight,
                       price=1-rating_weight)
    services = ["pool" if name == "swimming_pool" else name
                for name in (facilities or [])]
    result = recommend_v2(city=city, budget=budget, guests=guests,
        facilities=services, min_rating=min_rating, top_n=top_n,
        weights=weights, preferences=preferences, exclude_unrated=exclude_unrated,
        hotel_ids=None if data is None else data["hotel_id"],
        allow_fallback=allow_fallback).copy()
    result["final_score"] = result.get("recommendation_score", 0) / 100
    result["review_score_original"] = result.get("review_score", float("nan"))
    return result

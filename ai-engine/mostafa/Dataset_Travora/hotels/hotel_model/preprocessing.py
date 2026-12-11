import json
from pathlib import Path
import numpy as np
import pandas as pd

from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import (
    StandardScaler,
    OneHotEncoder
)
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline


DATA_PATH = "Egypt_Hotels_Enriched.csv"

FACILITIES = {
    "wifi": ["wifi", "wi-fi"],
    "pool": ["swimming pool"],
    "parking": ["parking"],
    "gym": ["fitness center", "gym"],
    "spa": ["spa"],
    "restaurant": ["restaurant"],
    "airport_shuttle": ["airport shuttle"],
    "family_rooms": ["family rooms"],
    "air_conditioning": ["air conditioning"],
    "beach": ["beachfront", "private beach"],
    "breakfast": ["breakfast"],
    "kitchen": ["kitchen", "kitchenette"],
    "room_service": ["room service"],
    "non_smoking": ["non-smoking"]
}

FACILITY_COLUMNS = list(FACILITIES.keys())

NUMERIC_FEATURES = [
    "review_score",
    "log_reviews",
    "facility_count",
    "max_guests",
    "room_type_count",
    "has_rating",
    "metro_railway_access",
] + FACILITY_COLUMNS

CATEGORICAL_FEATURES = [
    "city",
    "property_type_enriched"
]

CLUSTER_FEATURES = [
    "log_price"
] + NUMERIC_FEATURES + CATEGORICAL_FEATURES

PRICE_FEATURES = (
    NUMERIC_FEATURES + CATEGORICAL_FEATURES
)


def load_data(path=DATA_PATH, *, recommendation_inputs=False):

    df = pd.read_csv(path)

    df = df.drop_duplicates(
        subset="hotel_id"
    ).reset_index(drop=True)

    numeric_columns = [
        "min_egp_price_per_night",
        "max_egp_price_per_night",
        "average_egp_price_per_night",
        "review_score",
        "number_of_reviews",
        "facility_count",
        "max_guests",
        "room_type_count"
    ]

    for col in numeric_columns:
        df[col] = pd.to_numeric(
            df[col], errors="coerce"
        )

    if recommendation_inputs:
        df["has_rating"] = df["has_rating"].astype(str).str.lower().map(
            {"true": 1, "false": 0, "1": 1, "0": 0}
        ).astype(int)
        df["review_score"] = df["review_score"].where(df["has_rating"].eq(1))
        df["metro_distance_m"] = pd.to_numeric(df["metro_distance_m"]).mask(
            lambda distance: distance.lt(0)
        )
        df["star_rating"] = pd.to_numeric(df["star_rating"]).replace(0, np.nan)
    else:
        df["has_rating"] = df["review_score"].notna().astype(int)

    df["log_reviews"] = np.log1p(
        df["number_of_reviews"].clip(lower=0)
    )

    df["log_price"] = np.log1p(
        df["average_egp_price_per_night"]
        .where(df["average_egp_price_per_night"] > 0)
    )

    df["metro_railway_access"] = (
        df["metro_railway_access"]
        .astype(str)
        .str.lower()
        .map({"true": 1, "false": 0})
    )

    facilities_text = (
        df["most_popular_facilities"]
        .fillna("").astype(str)
        + " "
        + df["popular_facilities"]
        .fillna("").astype(str)
    ).str.lower()

    for name, keywords in FACILITIES.items():

        source = {"wifi": "wifi", "pool": "swimming_pool", "gym": "gym"}.get(name)
        if recommendation_inputs and source:
            df[name] = df[source].astype(str).str.lower().map(
                {"true": 1, "false": 0, "1": 1, "0": 0}
            ).astype(int)
            continue
        df[name] = facilities_text.apply(
            lambda text: int(
                any(word in text for word in keywords)
            )
        )

    for col in CATEGORICAL_FEATURES:
        df[col] = df[col].fillna("Unknown").astype(str)

    return df


def load_recommendation_data(path=Path(__file__).with_name("Egypt_Hotels_Completed.csv")):
    return load_data(path, recommendation_inputs=True)


def build_preprocessor(features):

    numeric = [
        col for col in features
        if col not in CATEGORICAL_FEATURES
    ]

    categorical = [
        col for col in features
        if col in CATEGORICAL_FEATURES
    ]

    numeric_pipeline = Pipeline([
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler())
    ])

    categorical_pipeline = Pipeline([
        ("imputer", SimpleImputer(
            strategy="most_frequent"
        )),
        ("encoder", OneHotEncoder(
            handle_unknown="ignore",
            sparse_output=False
        ))
    ])

    return ColumnTransformer([
        ("numeric", numeric_pipeline, numeric),
        ("categorical", categorical_pipeline, categorical)
    ])


if __name__ == "__main__":

    df = load_data()

    print("Dataset shape:", df.shape)

    print(df[CLUSTER_FEATURES].head())

    print("\nMissing Values:")
    print(df[CLUSTER_FEATURES].isna().sum())

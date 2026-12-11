
import streamlit as st
import pandas as pd
import numpy as np
import joblib
import plotly.express as px

from pathlib import Path
from sklearn.metrics.pairwise import cosine_similarity
from recommendation_final import recommend_v2
from preprocessing import FACILITY_COLUMNS


# ==========================================
# PAGE CONFIGURATION
# ==========================================

st.set_page_config(
    page_title="Egypt Hotels AI",
    page_icon="🏨",
    layout="wide"
)

st.markdown("""
<style>
.stApp {
    background-color: #f5f7fb;
    color: #172033;
}
[data-testid="stSidebar"] {
    background-color: #e8edf5;
}
[data-testid="stMetric"] {
    background-color: white;
    padding: 18px;
    border-radius: 12px;
    border: 1px solid #dce3ed;
}
.stButton > button {
    background-color: #2457c5;
    color: white;
    border-radius: 8px;
    width: 100%;
}
</style>
""", unsafe_allow_html=True)


# ==========================================
# LOAD MODELS
# ==========================================

@st.cache_resource
def load_model(model_modified_at):

    return joblib.load(
        "models/recommendation_model.pkl"
    )


if not Path("models/recommendation_model.pkl").exists():

    st.error("Recommendation model not found.")
    st.stop()


bundle = load_model(Path("models/recommendation_model.pkl").stat().st_mtime_ns)

df = bundle["data"].copy()
matrix = bundle["matrix"]
cluster_metrics = pd.read_csv("outputs/completed_clustering_metrics.csv")

cities = sorted(df["city"].dropna().unique())

property_types = sorted(
    df["property_type_enriched"].dropna().unique()
)

segments = sorted(
    df["property_segment"].dropna().unique()
)


# ==========================================
# SIDEBAR
# ==========================================

st.sidebar.title("Egypt Hotels AI")

st.sidebar.caption(
    "Machine Learning & Recommendation System"
)

page = st.sidebar.radio(
    "Navigation",
    [
        "Hotel Recommendation",
        "Similar Hotels",
        "Cluster Analysis",
        "Hotel Explorer",
        "Model Performance"
    ]
)

st.sidebar.info(
    "Services include synthetic additions. Ratings use original reviews. "
    "Displayed minimum prices and maximum capacity may refer to different room options."
)

st.sidebar.divider()

st.sidebar.metric("Properties", len(df))

st.sidebar.metric("Cities", df["city"].nunique())

st.sidebar.caption(
    "Prices are recorded dataset values, "
    "not verified live booking prices."
)


# ==========================================
# PAGE 1: HOTEL RECOMMENDATION
# ==========================================

if page == "Hotel Recommendation":

    st.title("Find Your Ideal Stay")

    st.caption(
        "Personalized hotel recommendations "
        "based on your preferences."
    )

    with st.form("recommendation_form"):

        c1, c2, c3 = st.columns(3)

        city = c1.selectbox(
            "Destination",
            ["All"] + cities
        )

        budget = c2.number_input(
            "Maximum Budget (EGP / Night)",
            min_value=100,
            value=3000,
            step=100
        )

        guests = c3.number_input(
            "Number of Guests",
            min_value=1,
            max_value=30,
            value=2
        )

        c1, c2 = st.columns(2)

        property_type = c1.selectbox(
            "Property Type",
            ["All"] + property_types
        )

        segment = c2.selectbox(
            "Property Segment",
            ["All"] + segments
        )

        facilities = st.multiselect(
            "Preferred Facilities",
            FACILITY_COLUMNS,
            format_func=lambda x: x.replace(
                "_", " "
            ).title()
        )

        preferences = st.text_area(
            "Additional Preferences (English)",
            placeholder=(
                "Quiet, comfortable, near the beach..."
            )
        )

        use_min_rating = st.checkbox(
            "Set minimum rating",
            value=True
        )

        min_rating = st.slider(
            "Minimum Rating",
            1.0,
            10.0,
            8.0,
            step=0.5
        )

        strict_facilities = st.checkbox(
            "Require all selected facilities",
            value=True
        )

        exclude_unrated = st.checkbox(
            "Exclude unrated properties",
            value=True
        )

        top_n = st.slider(
            "Number of Results",
            1,
            30,
            10
        )

        submitted = st.form_submit_button(
            "Find Recommended Hotels"
        )

    if submitted:

        results = recommend_v2(
            city=city,
            budget=budget,
            guests=guests,
            facilities=facilities,
            property_type=property_type,
            preferences=preferences,
            min_rating=(
                min_rating if use_min_rating else None
            ),
            segment=segment,
            require_all_facilities=strict_facilities,
            exclude_unrated=exclude_unrated,
            top_n=top_n,
            allow_fallback=True
        )

        st.session_state["recommendation_results"] = results

    if "recommendation_results" in st.session_state:

        results = st.session_state[
            "recommendation_results"
        ]

        if results.empty:

            st.warning(
                "No matching properties found. "
                "Try changing your filters."
            )

        else:

            alternatives = results.get("is_alternative", pd.Series(False, index=results.index)).any()
            if alternatives:
                st.info("Closest alternatives are shown. Review the changed conditions on each property.")
            st.subheader(f"{len(results)} " + ("Closest Alternatives" if alternatives else "Recommended Properties"))

            c1, c2, c3 = st.columns(3)

            c1.metric(
                "Average Rating",
                f'{results["review_score"].mean():.2f}/10'
            )

            c2.metric(
                "Average Minimum Price",
                f'{results["min_egp_price_per_night"].mean():,.0f} EGP'
            )

            c3.metric(
                "Average Match Score",
                f'{results["recommendation_score"].mean():.1f}/100'
            )

            for rank, (_, hotel) in enumerate(
                results.iterrows(), start=1
            ):

                with st.container(border=True):

                    st.subheader(
                        f'{rank}. {hotel["title"]}'
                    )
                    if hotel.get("is_alternative", False):
                        st.warning(hotel["unmet_conditions"])

                    st.caption(
                        f'{hotel["city"]} | '
                        f'{hotel["property_type_enriched"]}'
                    )

                    c1, c2, c3 = st.columns(3)

                    c1.metric(
                        "Minimum Recorded Price",
                        f'{hotel["min_egp_price_per_night"]:,.0f} EGP'
                    )

                    rating = hotel["review_score"]

                    c2.metric(
                        "Guest Rating",
                        f"{rating:.1f}/10"
                        if pd.notna(rating)
                        else "Unrated"
                    )

                    c3.metric(
                        "Match Score",
                        f'{hotel["recommendation_score"]:.1f}/100'
                    )

                    st.progress(
                        float(np.clip(
                            hotel["recommendation_score"] / 100,
                            0, 1
                        ))
                    )

                    st.write(
                        "Property Segment:",
                        hotel["property_segment"]
                    )

                    st.write(
                        "Quality Segment:",
                        hotel["quality_segment"]
                    )

                    st.write(
                        "Number of Reviews:",
                        hotel["number_of_reviews"]
                    )

                    available_facilities = [
                        f.replace("_", " ").title()
                        for f in FACILITY_COLUMNS
                        if hotel.get(f, 0) == 1
                    ]

                    st.write(
                        "Reported Facilities:",
                        ", ".join(available_facilities)
                    )

                    if hotel.get("preference_notes", ""):
                        with st.expander("Preference evidence"):
                            st.text(hotel["preference_notes"])

                    with st.expander("Score Breakdown"):

                        scores = pd.DataFrame({
                            "Factor": [
                                "Text and Preference Match",
                                "Rating",
                                "Price",
                                "Facilities"
                            ],
                            "Score": [
                                hotel["content_score"],
                                hotel["rating_score"],
                                hotel["price_score"],
                                hotel["facilities_score"]
                            ]
                        })

                        fig = px.bar(
                            scores,
                            x="Score",
                            y="Factor",
                            orientation="h",
                            range_x=[0, 1]
                        )

                        st.plotly_chart(
                            fig,
                            use_container_width=True,
                            key=f"score_{rank}"
                        )
                        if hotel.get("preference_conflict", 0) > 0:
                            st.caption("An explicit conflicting claim reduced the final score.")

                    with st.expander("Property Description"):

                        description = hotel.get(
                            "description", ""
                        )

                        st.write(
                            description
                            if pd.notna(description)
                            else "Not available"
                        )

                    url = hotel.get("url")

                    if isinstance(url, str) and url.startswith(
                        ("https://", "http://")
                    ):

                        st.link_button(
                            "View Property",
                            url
                        )

            st.download_button(
                "Download Recommendations",
                results.to_csv(index=False).encode("utf-8-sig"),
                "recommended_hotels.csv",
                "text/csv"
            )

            st.caption(
                "Match scores are ranking scores, "
                "not statistical accuracy. "
                "Price and capacity are not jointly verified "
                "for a specific available room."
            )


# ==========================================
# PAGE 2: SIMILAR HOTELS
# ==========================================

elif page == "Similar Hotels":

    st.title("Discover Similar Properties")

    hotel_options = {
        i: f'{row["title"]} — {row["city"]}'
        for i, row in df.reset_index(drop=True).iterrows()
    }

    hotel_index = st.selectbox(
        "Select a Property",
        list(hotel_options.keys()),
        format_func=lambda x: hotel_options[x]
    )

    top_n = st.slider(
        "Number of Similar Properties",
        1, 20, 10
    )

    same_city = st.checkbox(
        "Only show properties in the same city",
        value=True
    )

    if st.button("Find Similar Properties"):

        scores = cosine_similarity(
            matrix[hotel_index],
            matrix
        ).flatten()

        results = df.reset_index(drop=True).copy()

        results["similarity_score"] = scores

        selected = results.iloc[hotel_index]

        results = results.drop(index=hotel_index)

        if same_city:

            results = results[
                results["city"] == selected["city"]
            ]

        results = results.sort_values(
            "similarity_score",
            ascending=False
        ).head(top_n)

        st.subheader(
            f'Similar to {selected["title"]}'
        )

        st.dataframe(
            results[[
                "title",
                "city",
                "property_type_enriched",
                "review_score",
                "min_egp_price_per_night",
                "similarity_score"
            ]],
            hide_index=True,
            use_container_width=True
        )

        fig = px.bar(
            results,
            x="similarity_score",
            y="title",
            orientation="h",
            range_x=[0, 1],
            title="Content Similarity"
        )

        fig.update_layout(
            yaxis={"categoryorder": "total ascending"}
        )

        st.plotly_chart(
            fig,
            use_container_width=True
        )


# ==========================================
# PAGE 3: CLUSTER ANALYSIS
# ==========================================

elif page == "Cluster Analysis":

    st.title("Hotel Clustering Analysis")

    c1, c2, c3 = st.columns(3)

    c1.metric("Property Clusters", df["property_cluster"].nunique())
    c2.metric("Quality Clusters", df.loc[df.has_rating.eq(1), "quality_cluster"].nunique())
    c3.metric("Total Properties", len(df))

    tab1, tab2 = st.tabs([
        "Property Clustering",
        "Quality Clustering"
    ])

    with tab1:

        st.subheader("K-Means Segmentation")

        c1, c2, c3 = st.columns(3)

        c1.metric("Silhouette Score", f"{cluster_metrics.loc[cluster_metrics.algorithm.eq('KMeans'), 'silhouette'].max():.4f}")
        c2.metric("Features", 2)
        c3.metric("Seed", 42)

        fig = px.scatter(
            df,
            x="average_egp_price_per_night",
            y="completed_facility_count",
            color="property_segment",
            hover_name="title",
            hover_data=[
                "city",
                "review_score"
            ],
            title="Price vs Facilities",
            labels={
                "average_egp_price_per_night":
                    "Recorded Midrange Price (EGP)",
                "completed_facility_count":
                    "Number of Facilities",
                "property_segment":
                    "Property Segment"
            }
        )

        st.plotly_chart(
            fig,
            use_container_width=True
        )

        profile = df.groupby(
            "property_segment"
        ).agg(
            properties=("hotel_id", "count"),
            average_price=(
                "average_egp_price_per_night", "mean"
            ),
            average_rating=("review_score", "mean"),
            average_facilities=("completed_facility_count", "mean")
        ).reset_index()

        st.dataframe(
            profile.round(2),
            hide_index=True,
            use_container_width=True
        )

        fig = px.pie(
            profile,
            names="property_segment",
            values="properties",
            hole=0.45,
            title="Property Segment Distribution"
        )

        st.plotly_chart(
            fig,
            use_container_width=True
        )

        st.caption(
            "Segments are exploratory because the "
            "recorded prices have not been verified."
        )

    with tab2:

        st.subheader("Hierarchical Clustering")

        c1, c2 = st.columns(2)

        c1.metric("Silhouette Score", f"{cluster_metrics.loc[cluster_metrics.algorithm.eq('Hierarchical'), 'silhouette'].max():.4f}")
        c2.metric("Rated properties", int(df.has_rating.sum()))

        quality_profile = df.groupby(
            "quality_segment"
        ).agg(
            properties=("hotel_id", "count"),
            average_rating=("review_score", "mean"),
            average_reviews=("number_of_reviews", "mean")
        ).reset_index()

        fig = px.pie(
            quality_profile,
            names="quality_segment",
            values="properties",
            hole=0.45,
            title="Quality Segment Distribution"
        )

        st.plotly_chart(
            fig,
            use_container_width=True
        )

        st.dataframe(
            quality_profile.round(2),
            hide_index=True,
            use_container_width=True
        )

        st.caption(
            "Unrated properties are not necessarily "
            "low-quality properties."
        )


# ==========================================
# PAGE 4: HOTEL EXPLORER
# ==========================================

elif page == "Hotel Explorer":

    st.title("Explore Hotel Dataset")

    search = st.text_input(
        "Search by Property Name"
    )

    c1, c2, c3 = st.columns(3)

    city = c1.selectbox(
        "City",
        ["All"] + cities
    )

    property_type = c2.selectbox(
        "Property Type",
        ["All"] + property_types
    )

    segment = c3.selectbox(
        "Property Segment",
        ["All"] + segments
    )

    filtered = df.copy()

    if search:

        filtered = filtered[
            filtered["title"].str.contains(
                search,
                case=False,
                na=False,
                regex=False
            )
        ]

    if city != "All":

        filtered = filtered[
            filtered["city"] == city
        ]

    if property_type != "All":

        filtered = filtered[
            filtered["property_type_enriched"]
            == property_type
        ]

    if segment != "All":

        filtered = filtered[
            filtered["property_segment"] == segment
        ]

    st.metric("Matching Properties", len(filtered))

    st.dataframe(
        filtered[[
            "title",
            "city",
            "property_type_enriched",
            "min_egp_price_per_night",
            "max_egp_price_per_night",
            "review_score",
            "number_of_reviews",
            "completed_facility_count",
            "max_guests",
            "property_segment",
            "quality_segment"
        ]],
        hide_index=True,
        use_container_width=True
    )

    if not filtered.empty:

        city_counts = filtered["city"].value_counts()

        fig = px.bar(
            x=city_counts.index,
            y=city_counts.values,
            labels={
                "x": "City",
                "y": "Properties"
            },
            title="Properties by City"
        )

        st.plotly_chart(
            fig,
            use_container_width=True
        )

    st.download_button(
        "Download Filtered Dataset",
        filtered.to_csv(index=False).encode("utf-8-sig"),
        "filtered_hotels.csv",
        "text/csv"
    )


# ==========================================
# PAGE 5: MODEL PERFORMANCE
# ==========================================

elif page == "Model Performance":

    st.title("Machine Learning Performance")

    st.caption(
        "Metrics from the completed training experiments."
    )

    st.subheader("Clustering experiments")
    st.dataframe(pd.read_csv("outputs/completed_clustering_metrics.csv"),
                 hide_index=True, use_container_width=True)
    st.caption("Silhouette scores use different feature sets for property and rating groups.")

    st.subheader("Recommendation checks")
    checks = pd.read_csv("outputs/completed_recommendation_metrics.csv")
    st.dataframe(checks.drop(columns=["query", "hotel_ids"]),
                 hide_index=True, use_container_width=True)
    st.caption("Matching counts measure filter compliance against the completed dataset. "
               "User satisfaction requires relevance feedback.")

    st.subheader("Synthetic price prediction")
    st.dataframe(pd.read_csv("outputs/scenario_price_metrics.csv"),
                 hide_index=True, use_container_width=True)
    st.caption("Holdout metrics use simulated quotes for 143 hotels. "
               "This experiment has no validation against current market prices.")

    st.subheader("TF-IDF Model")

    c1, c2 = st.columns(2)

    c1.metric("Documents", matrix.shape[0])
    c2.metric("Text Features", matrix.shape[1])


# ==========================================
# FOOTER
# ==========================================

st.divider()

st.caption(
    "Egypt Hotels AI | Machine Learning Project | "
    "K-Means, Hierarchical Clustering, TF-IDF "
    "and Content-Based Recommendation"
)

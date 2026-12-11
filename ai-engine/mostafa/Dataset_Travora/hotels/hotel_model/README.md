# Egypt Hotels

The application recommends accommodation from 712 properties using required filters, TF-IDF, observed review scores, recorded minimum prices and description evidence for selected English preferences.

## Run the application

Open PowerShell in this project folder and run:

```powershell
.\.venv\Scripts\python.exe -m streamlit run app.py
```

The existing virtual environment contains the installed dependencies. Select its Python interpreter when opening notebooks in VS Code.

## Files to use

- `Egypt_Hotels_Enriched.csv` contains the original source dataset.
- `Egypt_Hotels_Completed.csv` contains original values and synthetic additions.
- `data_sources.csv` identifies each added value and its method.
- `preprocessing.py` prepares completed data through `load_recommendation_data()`.
- `recommendation_final.py` contains the shared recommendation function `recommend_v2()`.
- `hotel_recommender.py` provides the notebook interface to that same function.
- `preference_evidence.py` implements phrase evidence and contradiction handling.
- `models/recommendation_model.pkl` stores the properties, vectorizer and aligned matrix used by both entry points.
- `app.py` contains the Streamlit application.

## Notebook record

1. `01_data_review.ipynb` records the original step-by-step exercises. It contains earlier local function definitions.
2. `02_completed_experiments.ipynb` prepares data, trains clusters, rebuilds recommendation artifacts and runs synthetic-price experiments.
3. `03_ranking_evaluation.ipynb` compares four weight settings and calculates agreement with assistant relevance judgments.
4. `04_preference_evidence.ipynb` tests phrase handling and compares rankings within the previously judged pool.
5. `05_final_validation.ipynb` records the ten additional reviews, new request checks, entry-point parity and Streamlit checks.

Executed outputs are stored in these notebooks. Re-running a notebook executes the current Python modules and can change its CSV outputs. The initial captured ranking baseline is in `outputs/preference_baseline_candidates.csv`. Re-running candidate generation can introduce unreviewed hotels; relevance scores stay pending for those rows.

To rebuild the model after editing source data, run notebook 02 in this folder, then validate with notebook 05. The saved price model is a synthetic experiment and the app presents its evaluation metrics.

## Use from a notebook

```python
from hotel_recommender import recommend_hotels

results = recommend_hotels(
    city="Cairo",
    budget=3000,
    guests=2,
    facilities=["wifi"],
    preferences="quiet",
    min_rating=8,
    top_n=5,
)
display(results[["title", "city", "final_score", "preference_notes"]])
```

Default weights and unrated handling match Streamlit. The optional `data` argument restricts eligible hotel IDs; the saved model supplies property attributes. Changing a DataFrame alone therefore does not update saved attributes. `swimming_pool` is accepted as an alias for `pool`. `final_score` is the application score divided by 100. An explicit `rating_weight` requests a custom rating/price weighting.

## Evaluation evidence

- Constraint checks assess the stored data and do not establish room availability.
- The initial synthetic Random Forest holdout MAE was approximately EGP 1,080, close to the median baseline. The split contained 143 test hotels.
- The initial assistant weight review favored text priority on development requests, with nDCG@5 approximately 0.812. Its held-out-request score was approximately 0.604.
- Description refinement raised retrospective fixed-pool nDCG@5 from approximately 0.744 to 0.852. Those requests and labels had already informed development.
- The final new requests test constraints and agreement between notebook and application entry points. They have no independent user satisfaction labels.

Assistant grades and reasons are in `outputs/ranking_review.csv` and `outputs/ranking_additional_review.csv`. Fresh request results and checks are in `outputs/final_request_results.csv` and `outputs/final_request_checks.csv`. Application checks are in `outputs/final_app_checks.csv`.

## Data interpretation

Streamlit enables closest alternatives when the complete filter set has zero matches.
Each alternative lists its unmet conditions, including city, budget, capacity, rating,
type, segment and required services. Alternatives are ordered by the number of unmet
conditions, then budget excess and ranking score. Capacity shortfalls require a
different room arrangement and do not establish availability for the requested group.
Python callers can enable this behavior with `allow_fallback=True`.

565 properties have original review scores. The remaining 147 synthetic scores are excluded from the observed rating component. Unrated properties can still be recommended using the global rating prior unless excluded by the request.

Some services were generated synthetically. Transport distances refer to fictional grid nodes. Metro distance -1 indicates non-applicability in the simulation. Star rating 0 means no simulated star class. Date markers such as unknown and not_checked describe missing observation metadata.

Minimum recorded price and maximum guest capacity can refer to different rooms. They do not establish a matching room quote for a date. Description evidence includes unverified source claims. Phrase recognition covers quiet, sea view, Nile view, pyramids view and garden in English; unsupported wording uses TF-IDF.

The preference evidence mixture uses 25% TF-IDF and 75% phrase support, with up to a 50% score reduction for explicit conflicting claims. These choices are experimental. Real booking evaluation needs dated room quotes and independent relevance feedback.

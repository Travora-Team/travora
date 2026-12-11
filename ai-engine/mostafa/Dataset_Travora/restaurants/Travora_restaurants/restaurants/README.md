# Travora Restaurants
Extract all files directly into the restaurants folder. Open that folder in VS Code.
PowerShell commands:

    python -m venv .venv
    .\.venv\Scripts\python.exe -m pip install -r requirements.txt
    .\.venv\Scripts\python.exe -m unittest -v
    .\.venv\Scripts\python.exe -m streamlit run app.py

The CSV is an unchanged copy of the supplied dataset. Preprocessing occurs at load time. The recommendation engine uses strict categorical and budget filters and weighted ranking of budget proximity, distance and data quality flags. Higher score means greater fit under these rules, not customer satisfaction. No user interactions or ratings are provided; this is not collaborative filtering or a trained predictive model. Midpoint is a range midpoint, not an actual meal price. Coordinates and branches are not independently verified. The flag filter does not guarantee verification. All results are from the supplied dataset.

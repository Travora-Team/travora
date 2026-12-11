# Travora

Travora is a Streamlit travel planner for Egypt. It combines hotel, restaurant, attraction, religious-site, and wellness recommendations with configurable budget allocations. The app presents estimated subtotals based on the available data.

## Setup

Install Git LFS before cloning so Git can download the large data files.

```powershell
git lfs install
git clone https://github.com/Travora-Team/travora.git
cd travora/ai-engine/mostafa
git lfs pull
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-integration.txt
.\.venv\Scripts\python.exe -m streamlit run travora_app.py
```

Run the test suite from the repository root.

```powershell
.\.venv\Scripts\python.exe -m unittest discover -v
```

## Project contents

- `travora_app.py` and `ai_engine/` contain the Streamlit interface and recommendation engine.
- `Dataset_Travora/` and `data/` contain source and processed datasets. Git LFS stores `data.zip`, which includes the original `data/raw/egypt.gpkg`.
- `models/` and the dataset modules contain serialized model files.
- `notebooks/` and the dataset modules include exploration and training notebooks.
- The root `test_*.py` files cover integration, destination coverage, and wellness budgets.

See [integration notes](README_INTEGRATION.md), [demo coverage](README_DUMMY.md), and [wellness budget notes](README_WELLNESS.md) for details on the individual modules and their assumptions.


## Restore the raw geographic dataset

From this directory, run `git lfs pull` followed by `python -m zipfile -e data.zip .`. The archive contains the original `data/raw/egypt.gpkg`. Its SHA-256 is `0386f1c800c41ddd68f38ac95d69f272acceacaec43a3fb56b162b14c6c966a2`.

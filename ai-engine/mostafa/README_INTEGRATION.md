# Travora integration (v1)
Extract this patch into the existing Travora root (D:\MyProjects\Travora). It adds a new ai_engine package, travora_app.py, requirements-integration.txt and test_integration.py. Keep the original Dataset_Travora tree unchanged. The app uses paths relative to its own root; do not run it from a separate copy without the datasets.

PowerShell (use a fresh environment if the existing one has conflicting package versions):

```powershell
cd 'D:\MyProjects\Travora'
python -m venv .venv_integration
.\.venv_integration\Scripts\python.exe -m pip install -r requirements-integration.txt
.\.venv_integration\Scripts\python.exe -m unittest test_integration -v
.\.venv_integration\Scripts\python.exe -m streamlit run travora_app.py --server.port 8500
```

Existing hotel pickle requires pyarrow and compatible versions of pandas/scikit-learn/numpy; no retraining or model changes were performed. If loading fails, use the existing hotel environment or match its versions. Only load trusted pickle files.

The integration reuses hotel, restaurant, attraction, Islamic and Christian engines and ports the wellness scoring from the HTML interface, with city/radius constraints. It produces separate recommendations and a partial estimated subtotal. It does not promise bookability, medically valid treatments, current prices, or a combined conflict-free itinerary. Costs for Christian visits, wellness and travel are not fully included. Attraction and Islamic day plans are separate. Budget allocations are configurable; unused allocations are not redistributed. All travelers use the selected adult ticket category; Arabic visitor category maps to foreign for the Islamic module (the original supports Egyptian/foreign only). Restaurant cost assumes two meals per person per day at the first result's midpoint; hotel cost assumes one property's recorded minimum per night, not verified room availability. City centers are approximate fixed reference points, not road distances. No automatic integration of recipes or geographic catalog.

Tests in the analysis environment: 8 of 9 passed; hotel test blocked by missing pyarrow. Streamlit not tested interactively. See integration_test_log.txt. On the local machine, rerun all tests after installation.

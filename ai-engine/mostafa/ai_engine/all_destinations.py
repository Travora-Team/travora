from dataclasses import replace
from .demo_coverage import run_with_demo

def run_all(req, cities, enabled=True):
    # Each city is a separate alternative using the full original budget.
    results = {}
    for city in dict.fromkeys(cities):
        results[city] = run_with_demo(replace(req, city=city), enabled=enabled)
    return results

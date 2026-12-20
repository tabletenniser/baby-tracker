"""Tests for direct breast-volume entry + CSV round-trip.

Run: BABY_DATA_FILE=/tmp/bt-test-*.json .venv/bin/python test_breast_volume.py
Uses the endpoint functions directly (no HTTP / TestClient needed).
"""
import os
import tempfile

os.environ["BABY_DATA_FILE"] = os.path.join(tempfile.mkdtemp(), "data.json")

import csvio
from main import LogRequest, create_feeding, feeding_breast, feeding_view, log_events
from models import FeedingCreate

failures = []


def check(name, cond):
    print(("PASS" if cond else "FAIL"), name)
    if not cond:
        failures.append(name)


# 1. Direct volume via FeedingCreate
rec = create_feeding(FeedingCreate(
    datetime="2026-12-20T10:00", type="breast", directBreastMl=60,
))
check("direct feeding_breast total=60, no split", feeding_breast(rec) == (60.0, 0.0, 0.0))
check("direct view breastMl=60", rec["breastMl"] == 60.0)
check("direct view no weights", not rec.get("weights"))

# 2. Weight method still works
rec2 = create_feeding(FeedingCreate(
    datetime="2026-12-20T11:00", type="breast",
    weights=[{"weight": 5000, "side": "na"},
             {"weight": 5030, "side": "left"},
             {"weight": 5060, "side": "right"}],
))
check("weight feeding_breast 30/30/60", feeding_breast(rec2) == (60.0, 30.0, 30.0))
check("weight view breastMl=60", rec2["breastMl"] == 60.0)

# 3. /api/log direct volume -> directBreastMl record, no synthetic weights
res = log_events(LogRequest(datetime="2026-12-20T12:00", breastMl=45))
import store
logged = [f for f in store.read()["feedings"] if f["datetime"] == "2026-12-20T12:00"][0]
check("log direct stored as directBreastMl", logged.get("directBreastMl") == 45.0)
check("log direct has no weights", not logged.get("weights"))
check("log direct breastMl via view", feeding_view(logged)["breastMl"] == 45.0)

# 4. CSV import: total-only (no before) -> direct; total+before -> weights (growth)
text = (
    "date,time,breast_ml,left_ml,right_ml,before_weight,left_time,right_time,"
    "formula_ml,bottle_breast_ml,sleep_hours,pee,poop,poop_size,poop_watery,shower,supplement,remarks\n"
    "2026-12-20,09:00,60,,,,,,30,,,,,,,,\n"
    "2026-12-20,13:00,60,,,5000,,,,,,,,,,,,\n"
    "2026-12-20,15:00,,29,31,5000,,,,,,,,,,,,\n"
)
records, summary = csvio.import_csv(text)
feedings = [p for k, p in records if k == "feedings"]
check("csv total-only -> directBreastMl", any(p.get("directBreastMl") == 60.0 for p in feedings))
check("csv total+before -> weights", any(p.get("weights") and p["weights"][0]["weight"] == 5000 and len(p["weights"]) == 2 for p in feedings))
check("csv split -> weights L/R", any(p.get("weights") and len(p["weights"]) == 3 for p in feedings))

# 5. CSV export round-trip preserves direct total
data = store.read()
# import the parsed records the way the endpoint would
for kind, payload in records:
    if kind == "feedings":
        data["feedings"].append({**payload, "id": f"csv-{len(data['feedings'])}"})
exported = csvio.export_csv(data)
check("export contains 60 ml total-only row", "2026-12-20,09:00,60.0,,,,,,30.0" in exported.replace(" ", ""))

print("\n%d failure(s)" % len(failures))
raise SystemExit(1 if failures else 0)

import csv
import json
import unittest
from pathlib import Path

RAW = Path(__file__).resolve().parents[1] / "research/raw"

class ResearchTests(unittest.TestCase):
    def test_activity_parity_and_references(self):
        activities = json.loads((RAW / "exercise_library.json").read_text())["activities"]
        sources = json.loads((RAW / "research_sources.json").read_text())["sources"]
        source_ids = {s["source_id"] for s in sources}
        self.assertEqual(len(source_ids), 29)
        self.assertEqual(len({a["activity_id"] for a in activities}), 32)
        with (RAW / "exercise_library.csv").open(newline="") as f:
            rows = {a["activity_id"]: a for a in csv.DictReader(f)}
        self.assertEqual(len(rows), 32)
        for a in activities:
            self.assertLessEqual(set(a["source_ids"]), source_ids)
            for key, value in a.items():
                csv_value = rows[a["activity_id"]][key]
                if isinstance(value, list):
                    self.assertEqual(value, [v.strip() for v in csv_value.split(";") if v.strip()])
                else:
                    self.assertEqual(str(value).strip().lower(), csv_value.strip().lower())

"""Checks for the narrow, static patient-evidence export and project links."""
import json
import math
from html.parser import HTMLParser
from pathlib import Path
import re
import unittest
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "static/projects/pd-research-companion"


def payload():
    text = (SITE / "assets/patient-evidence-data.js").read_text()
    return json.loads(text.split("window.PD_PATIENT_EVIDENCE = ", 1)[1].rstrip(";\n"))


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids, self.refs, self.images = [], [], []
        self.feed(path.read_text())

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "id" in attrs:
            self.ids.append(attrs["id"])
        for key in ["href", "src", "data-figure-open"]:
            if key in attrs:
                self.refs.append(attrs[key])
        if tag == "img":
            self.images.append(attrs)


class CompanionTests(unittest.TestCase):
    def test_export_contract(self):
        data = payload()
        self.assertEqual([c["id"] for c in data["paper1"]], ["P1-A", "P1-B"])
        self.assertEqual([c["id"] for c in data["paper2"]], list("ABCD"))
        for cases in data.values():
            for case in cases:
                self.assertTrue(9 <= case["gap"] <= 15)
                self.assertTrue(all(-24 <= h["month"] <= 0 for h in case["history"]))
                cutoff = [h["value"] for h in case["history"] if h["month"] == 0]
                self.assertEqual(len(cutoff), 1)
                self.assertTrue(math.isclose(cutoff[0], case["baseline"], abs_tol=.0001))
                self.assertLessEqual(case["uq"]["low"], case["uq"]["center"])
                self.assertLessEqual(case["uq"]["center"], case["uq"]["high"])
                self.assertTrue(all(s["age"] is None or s["age"] >= 0 for s in case["sources"]))
        serialized = json.dumps(data, allow_nan=False)
        for forbidden in ["PATNO", "cutoff_month", "anchor_month", "INFODT", "tie_hash", "/scratch/", "/home1/"]:
            self.assertNotIn(forbidden, serialized)

    def test_only_public_display_fields(self):
        data = payload()
        common = {"id", "motor", "sources", "history", "baseline", "gap", "observed", "forecasts", "uq"}
        for paper, cases in data.items():
            extras = {"slope", "visits", "span", "axes", "futureMotor"} if paper == "paper1" else {
                "leftSbr", "rightSbr", "leftMotor", "rightMotor", "imaging"}
            for case in cases:
                self.assertEqual(set(case), common | extras)
                self.assertTrue(all(set(p) == {"month", "value"} for p in case["history"]))
        self.assertIsNone(re.search(r"\b(?:19|20)\d{2}-\d{2}-\d{2}\b", json.dumps(data)))

    def test_paper1_missingness_and_freshness(self):
        a, b = payload()["paper1"]
        self.assertEqual((a["motor"], b["motor"]), (10, 11))
        self.assertIsNone(b["sources"][0]["value"])
        self.assertIsNone(a["sources"][2]["value"])
        self.assertEqual(b["sources"][2]["value"], 1300)
        self.assertEqual(b["sources"][-1]["age"], 14)
        self.assertEqual(len(a["sources"]), len(b["sources"]))
        self.assertEqual((a["gap"], a["observed"]), (9, 16))
        self.assertEqual((b["gap"], b["observed"]), (12, 8))

    def test_measured_side_conventions(self):
        for case in payload()["paper2"]:
            self.assertAlmostEqual(case["imaging"], (case["rightSbr"] - case["leftSbr"]) /
                (case["rightSbr"] + case["leftSbr"]), places=3)
            self.assertAlmostEqual(case["baseline"], (case["rightMotor"] - case["leftMotor"]) /
                (case["rightMotor"] + case["leftMotor"]), places=3)

    def test_mixed_forecast_outcomes_not_curated_successes(self):
        cases = {c["id"]: c for c in payload()["paper2"]}
        error = lambda r, i: abs(r["forecasts"][i]["value"] - r["observed"])
        self.assertGreater(error(cases["A"], 3), error(cases["A"], 0))
        self.assertLess(error(cases["B"], 3), error(cases["B"], 0))
        self.assertGreater(error(cases["D"], 3), error(cases["D"], 2))
        self.assertEqual((cases["C"]["uq"]["low"], cases["C"]["uq"]["high"]), (-1, 1))

    def test_context_is_not_promoted_to_forecast_input(self):
        for case in payload()["paper2"]:
            for source in case["sources"][1:4]:
                self.assertIn("Context only", source["role"])
            self.assertNotEqual(case["uq"]["center"], case["forecasts"][3]["value"])

    def test_local_links_and_fragments(self):
        for path in SITE.rglob("*.html"):
            page = Page(path)
            self.assertEqual(len(page.ids), len(set(page.ids)), path)
            for link in page.refs:
                parsed = urlsplit(link)
                if parsed.scheme or parsed.netloc or parsed.path.startswith("/"):
                    continue
                target = (path.parent / parsed.path).resolve() if parsed.path else path.resolve()
                if target.is_dir():
                    target = target / "index.html"
                self.assertTrue(target.exists(), (path.name, link))
                if parsed.fragment:
                    self.assertIn(parsed.fragment, Page(target).ids, (path.name, link))
            self.assertTrue(all(img.get("alt") for img in page.images))

    def test_source_glossaries_and_repository_access_are_explicit(self):
        for slug in ["pd-validity-gates", "pd-signed-laterality"]:
            source = (SITE / slug / "index.html").read_text()
            self.assertIn("access required", source)
            self.assertIn("https://github.com/CVC-Lab/" + slug, source)
            self.assertIn("available from the authors on request", source)
            self.assertIn("<caption>", source)
        laterality = (SITE / "pd-signed-laterality/index.html").read_text()
        self.assertIn("separate exploratory context comparisons", laterality)
        self.assertIn("not inputs to these focused forecasts", laterality)


    def test_security_csp_and_interactive_mounts(self):
        disallowed_js_patterns = (
            "innerHTML",
            "outerHTML",
            "insertAdjacentHTML",
            "document.write",
            "localStorage",
            "sessionStorage",
            "eval(",
            "new Function",
        )
        for js_path in sorted((SITE / "assets").glob("*.js")):
            src = js_path.read_text(encoding="utf-8")
            for pat in disallowed_js_patterns:
                self.assertNotIn(pat, src, f"{js_path.name} uses disallowed sink/API: {pat}")

        html_specs = {
            SITE / "index.html": [
                "data-program-architecture",
                "data-count-target",
                "data-motion-toggle",
                "companion-visuals.css",
                "companion-visuals.js",
            ],
            SITE / "pd-validity-gates" / "index.html": [
                "data-gate-simulator",
                "data-era-uq-explorer",
                "data-motion-toggle",
                "companion-visuals.css",
                "companion-visuals.js",
                "10.64898/2026.09.23.26363849",
            ],
            SITE / "pd-signed-laterality" / "index.html": [
                "data-pathway-explorer",
                "data-sign-collapse",
                "data-discordance-explorer",
                "data-motion-toggle",
                "companion-visuals.css",
                "companion-visuals.js",
                "10.64898/2026.09.23.753983",
            ],
        }
        for html_path, required_markers in html_specs.items():
            text = html_path.read_text(encoding="utf-8")
            self.assertIn('http-equiv="Content-Security-Policy"', text, f"{html_path} missing CSP meta")
            self.assertIn("object-src 'none'", text, f"{html_path} CSP missing object-src 'none'")
            self.assertIn('name="referrer"', text, f"{html_path} missing referrer policy meta")
            self.assertIn("TODO(security)", text, f"{html_path} missing server-header TODO comment")
            self.assertNotRegex(text, r"\sstyle\s*=", f"{html_path} contains inline style= attribute")
            self.assertNotRegex(text, r"\son[a-z]+\s*=", f"{html_path} contains inline on* handler attribute")
            for marker in required_markers:
                self.assertIn(marker, text, f"{html_path} missing interactive marker: {marker}")


    def test_human_first_person_prose_and_no_instructional_slop(self):
        banned = (
            "How to read the program",
            "Read each record as",
            "not one headline score",
            "A large archive is not",
            "The scientific output is",
            "Run pulse #",
            "Coverage !=",
            "What this work does not claim",
            "These are not 365 misdiagnoses",
            "File presence alone is not",
            "DECUSATTING",
            "Select. UQ",
            "t <= t0",
        )
        sources = {
            path: path.read_text(encoding="utf-8")
            for path in [
                SITE / "index.html",
                SITE / "pd-validity-gates" / "index.html",
                SITE / "pd-signed-laterality" / "index.html",
                SITE / "assets" / "companion-visuals.js",
                SITE / "assets" / "patient-evidence.js",
            ]
        }
        for path, text in sources.items():
            for phrase in banned:
                self.assertNotIn(phrase, text, f"{path.name} still contains robotic phrase: {phrase}")
        for path, text in sources.items():
            if path.suffix != ".html":
                continue
            visible = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", text, flags=re.S)
            visible = re.sub(r"<!--.*?-->", " ", visible, flags=re.S)
            visible = re.sub(r"<[^>]+>", " ", visible)
            self.assertRegex(visible, r"\b[Ww]e\b", f"{path} should speak in first person plural")
            self.assertRegex(visible, r"\b[Oo]ur\b", f"{path} should speak in first person plural")
            negatives = len(re.findall(r"\bnot\b", visible, flags=re.I))
            self.assertLessEqual(negatives, 6, f"{path} leans on negations ({negatives} uses of 'not')")


    def test_3d_renders_figures_and_algorithm_mounts(self):
        images = SITE / "assets" / "images"
        renders = [
            "body_L.png", "body_R.png", "body_neutral.png",
            "brain_L.png", "brain_R.png", "brain_neutral.png",
            "pathway.png", "reference_pathways.png",
        ]
        figures = [
            "paper1_patient_anatomy.png", "paper1_region_pathway_evidence.png",
            "paper1_validity_gates_visual.png", "paper2_patient_to_pathway_annotated.png",
            "paper2_regional_source_comparison.png", "paper2_verified_examination_profiles.png",
            "concept_contralateral_anatomy.png", "concept_time_valid_patient.png",
        ]
        for name in renders:
            path = images / "renders" / name
            self.assertTrue(path.is_file() and path.stat().st_size > 10000, f"missing render {name}")
        for name in figures:
            path = images / name
            self.assertTrue(path.is_file() and path.stat().st_size > 10000, f"missing figure {name}")
        script = (SITE / "assets" / "companion-3d.js").read_text(encoding="utf-8")
        for name in set(re.findall(r"['\"]((?:body|brain)_[A-Za-z]+\.png|reference_pathways\.png)['\"]", script)):
            self.assertTrue((images / "renders" / name).is_file(), f"companion-3d.js references missing {name}")
        for rel, markers in {
            "index.html": ["data-multiscale-theater", "companion-3d.js"],
            "pd-validity-gates/index.html": ["data-p1-algorithms", "data-p1-results-animator", "companion-3d.js", 'id="algorithms"'],
            "pd-signed-laterality/index.html": ["data-pathway-explorer", "data-p2-algorithms", "companion-3d.js", 'id="algorithms"'],
        }.items():
            text = (SITE / rel).read_text(encoding="utf-8")
            for marker in markers:
                self.assertIn(marker, text, f"{rel} missing {marker}")


if __name__ == "__main__":
    unittest.main()

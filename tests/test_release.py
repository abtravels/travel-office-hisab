"""Offline release checks; these do not create bookings or contact services."""
import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class ReleaseChecks(unittest.TestCase):
    def test_embedded_worker_matches_source(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        worker = (ROOT / "pricebot-worker.js").read_text(encoding="utf-8")
        match = re.search(r'var TELEGRAM_WORKER_CODE = ("(?:\\.|[^"\\])*");', html)
        self.assertIsNotNone(match, "Embedded Worker is missing")
        self.assertEqual(json.loads(match.group(1)).replace("\r\n", "\n"), worker.replace("\r\n", "\n"))

    def test_multicity_proxy_route(self):
        worker = (ROOT / "pricebot-worker.js").read_text(encoding="utf-8")
        self.assertIn('if (path === "/search") return proxyIgnav(request, env, "/fares/search", hdrs);', worker)

    def test_meezab_budget(self):
        worker = (ROOT / "pricebot-worker.js").read_text(encoding="utf-8")
        self.assertIn("MEZ_DAILY_CAP", worker)
        self.assertIn("const MEZ_CACHE_TTL = 600;", worker)
        self.assertIn('code: "budget"', worker)
        body = worker[worker.index("async function mezRunSearch("):worker.index("async function meezabSearch(")]
        self.assertIn("if (used >= cap) throw mezBudgetError(cap);", body)
        self.assertNotIn("used >= 60", body)
        # A unit is spent only after the portal accepted the search.
        self.assertGreater(body.index("await mezBudgetDo(env, true)"), body.index("if (!state?.SearchID)"))
        # Pages are capped (10 by default) and fetched one at a time so
        # nothing is dropped and the Worker's memory limit is not crossed.
        self.assertIn("const envCap = Number(env.MEZ_MAX_PAGES) > 0", body)
        self.assertIn("const MAX_PAGES = wantPages > 0 ? Math.min(wantPages, envCap) : envCap;", body)
        # Country runs may ask for fewer pages (v3.39) to stay inside the
        # Worker's memory limit; the request carries it as `pages`.
        self.assertIn("const wantPages = Math.max(0, Math.min(20, Math.floor(Number(opts && opts.pages) || 0)));", body)
        self.assertIn("for (let p = 1; p <= jobCount; p++)", body)
        self.assertNotIn("PAGE_BATCH", body)
        # v3.54: polls never JSON.parse the (16-40 MB) reply; only the small
        # SearchUpdateResult value and totalResultCount are read.
        self.assertIn("async function mezPollStatus(cookie, pageBody)", worker)
        self.assertIn('const MEZ_POLL_STATUS_KEY = "SearchUpdateResult";', worker)
        self.assertIn("function mezReadStatus(rest)", worker)
        self.assertIn("if (st.complete) {", body)
        self.assertIn("zeroDone", body)
        self.assertNotIn("stable >= 5", body)

        self.assertIn("const writeCache = !fresh;", body)
        self.assertIn("if (output.complete && !output.capped && writeCache) {", body)
        self.assertNotIn("if (output.complete) {", body)
        # Tracker state and Meezab budget live in the Durable Object, not KV.
        self.assertIn('trackDoCall(env, "track-save", "", { tracker: t })', worker)
        self.assertNotIn('env.KV.put("tr:"', worker)
        self.assertIn('async function mezBudgetDo(env, consume)', worker)
        self.assertNotIn("await env.KV.put(budgetKey", worker)

    def test_share_has_no_caption_and_sidebar_autohides(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertNotIn("invCaption", html)
        self.assertNotIn("fileCaption", html)
        self.assertEqual(html.count("navigator.share({ files:[file] })"), 3,
                         "invoice, ticket file and fare-screenshot shares must send only the file")
        self.assertNotIn("title:name", html)
        self.assertNotIn("title:f.name", html)
        self.assertIn('<body class="side-min">', html)
        self.assertIn("body.side-min nav#tabs", html)
        self.assertIn("var SIDE_HIDE_MS = 5500", html)
        self.assertIn("body.wide-register main{max-width:none;}", html)
        self.assertIn("main{max-width:none;}", html)
        self.assertIn("body.wide-register .sheet-grid{width:100%; table-layout:fixed;}", html)
        # v3.60 restored the classic horizontal-sheet table on mobile.
        self.assertIn("table.sheet-grid{width:auto; min-width:100%;", html)
        self.assertIn("navAutoLater(SIDE_HIDE_MS)", html)
        self.assertNotIn("sheet-m-sum", html)
        staff = (ROOT / "staff-worker/public/index.html").read_text(encoding="utf-8")
        self.assertNotIn("fileCaption", staff)
        self.assertIn("navigator.share({files:[file]})", staff)
        self.assertNotIn("title:file.name", staff)

    def test_tracker_schedule_from_start(self):
        """v3.55: a 5-minute tracker must not drift to 6 minutes because the
        previous search took 40-60 s. The schedule counts from the start."""
        worker = (ROOT / "pricebot-worker.js").read_text(encoding="utf-8")
        self.assertIn("const TRACK_DUE_SLACK_MS = 5000;", worker)
        self.assertIn("function trackDue(t, now)", worker)
        self.assertIn(">= every * 60000 - TRACK_DUE_SLACK_MS;", worker)
        body = worker[worker.index("async function trackCheck("):worker.index("/* Alert bhejein")]
        self.assertLess(body.index("t.lastCheckAt = Date.now();"),
                        body.index("const res = await mezRunSearch("))
        self.assertIn("t.lastCheckDoneAt = now;", body)


if __name__ == "__main__":
    unittest.main()

# Travel Office Hisab

- Production data must never be used for tests. Never inject records, run simulated changes, or replace state on the live site or in a user's browser profile. Verify releases from the deployed HTML and CI status only.
- Use the offline test build in an isolated temporary browser profile with synthetic fixtures and mocked services. Verify `OFFICE_TEST` and the OFFLINE TEST badge before interacting. Never connect tests to the office sync repository, messaging, or real customer records.
- Edit `app/` sources, rebuild via `python tools/embed_worker.py`, and run `python tools/embed_worker.py --check` and the release tests before publishing.

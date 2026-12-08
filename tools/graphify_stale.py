"""Fail when graphify-out/graph.json is older than the code it describes.

Reads graphify-out/.graphify_sources.json (sha256 of the sources written by
tools/graphify_refresh.py) and compares it with the files on disk. Needed
because the graph is committed: a stale graph silently misleads agents that
trust it. No graphify import, so CI can run this without the package.

    python tools/graphify_stale.py          # exit 1 when stale
"""

import hashlib
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RECORD = ROOT / "graphify-out" / ".graphify_sources.json"


def digest(path: Path) -> str:
    # Normalize CRLF: the graph is often built on Windows and checked on Linux,
    # and the same file must hash the same on both.
    return hashlib.sha256(path.read_bytes().replace(b"\r\n", b"\n")).hexdigest()


def main() -> int:
    if not RECORD.exists():
        print("No graphify-out/.graphify_sources.json - run python tools/graphify_refresh.py")
        return 1
    recorded = json.loads(RECORD.read_text(encoding="utf-8"))
    stale = []
    for name, expected in recorded.items():
        path = ROOT / name
        if not path.exists():
            stale.append(f"{name}: missing")
        elif digest(path) != expected:
            stale.append(f"{name}: changed")
    if stale:
        print("Graph is stale for: " + ", ".join(stale))
        print("Run: python tools/graphify_refresh.py")
        return 1
    print(f"Graph is up to date with {len(recorded)} source files")
    return 0


if __name__ == "__main__":
    sys.exit(main())

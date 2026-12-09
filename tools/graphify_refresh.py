"""Rebuild graphify-out/ for this repository.

Why a script: index.html holds the whole app, but graphify classifies .html as a
document, so its inline JavaScript is written to graphify-out/inline-app.js and
extracted as code. A plain `graphify update .` does not know that step and would
silently drop the app from the graph.

Run from the repo root:

    python tools/graphify_refresh.py

Needs the graphify package in the Python that runs it (uv tool python on this
machine). Community names come from graphify-out/.graphify_labels.json when it
exists; communities that are new in this build get a generic "Community N" name,
so read GRAPH_REPORT.md afterwards and fix the names if the clusters moved.
"""

import json
import hashlib
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

from graphify.analyze import god_nodes, suggest_questions, surprising_connections
from graphify.build import build_from_json
from graphify.cli import _stamped_manifest_files
from graphify.cluster import cluster, score_all
from graphify.detect import detect, save_manifest
from graphify.diagnostics import diagnose_extraction, format_diagnostic_report
from graphify.export import to_json
from graphify.extract import collect_files, extract
from graphify.paths import out_path
from graphify.report import generate
from graphify.watch import _read_build_excludes, _read_build_gitignore

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "graphify-out"
SKIP_SUBSTRINGS = ("pdf.worker.min.js", "graphify-out")


def main() -> int:
    OUT.mkdir(exist_ok=True)
    (OUT / ".graphify_python").write_text(sys.executable, encoding="utf-8")
    (OUT / ".graphify_root").write_text(str(ROOT), encoding="utf-8")

    detection = detect(
        ROOT,
        extra_excludes=_read_build_excludes(out_path()),
        gitignore=_read_build_gitignore(out_path()),
    )
    (OUT / ".graphify_detect.json").write_text(json.dumps(detection), encoding="utf-8")

    code_files = []
    skipped = []
    for f in detection["files"].get("code", []):
        p = Path(f)
        if any(s in p.as_posix() for s in SKIP_SUBSTRINGS):
            skipped.append(p.name)
            continue
        code_files.extend(collect_files(p) if p.is_dir() else [p])

    html = (ROOT / "index.html").read_text(encoding="utf-8", errors="replace")
    blocks = re.findall(r"<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>", html, re.S)
    inline = "\n;\n".join(b for b in blocks if b.strip())
    inline_path = OUT / "inline-app.js"
    inline_path.write_text(inline, encoding="utf-8")
    code_files.append(inline_path)

    # parallel=False: the process pool fails to bootstrap on Windows here.
    ast = extract(code_files, cache_root=ROOT, root=ROOT, parallel=False)
    extraction = {
        "nodes": ast["nodes"],
        "edges": ast["edges"],
        "hyperedges": [],
        "input_tokens": 0,
        "output_tokens": 0,
    }
    (OUT / ".graphify_extract.json").write_text(
        json.dumps(extraction, ensure_ascii=False), encoding="utf-8"
    )

    summary = diagnose_extraction(extraction, directed=False, root=str(ROOT))
    print(format_diagnostic_report(summary))

    G = build_from_json(extraction, root=str(ROOT), directed=False)
    if G.number_of_nodes() == 0:
        print("ERROR: graph is empty after extraction.")
        return 1
    if G.number_of_edges() == 0:
        print("ERROR: graph has nodes but no edges.")
        return 1

    communities = cluster(G)
    cohesion = score_all(G, communities)
    tokens = {"input": 0, "output": 0}

    labels_path = OUT / ".graphify_labels.json"
    members_path = OUT / ".graphify_label_members.json"
    past_members = {}
    if members_path.exists():
        past_members = {
            k: set(v) for k, v in json.loads(members_path.read_text(encoding="utf-8")).items()
        }

    # Cluster ids shift between runs, so a name is matched to a cluster by member
    # overlap, not by id. With no member record yet, trust the id mapping.
    cluster_members = {
        cid: {G.nodes[n].get("label") or n for n in members}
        for cid, members in communities.items()
    }
    if past_members:
        labels = {}
        taken = set()
        for cid, members in sorted(cluster_members.items(), key=lambda kv: -len(kv[1])):
            best, score = None, 0.0
            for name, past in past_members.items():
                if name in taken:
                    continue
                overlap = len(members & past) / len(members)
                if overlap > score:
                    best, score = name, overlap
            if best and score >= 0.5:
                labels[cid] = best
                taken.add(best)
            else:
                labels[cid] = f"Community {cid}"
    else:
        saved = json.loads(labels_path.read_text(encoding="utf-8")) if labels_path.exists() else {}
        labels = {cid: saved.get(str(cid), f"Community {cid}") for cid in communities}

    questions = suggest_questions(G, communities, labels)
    report = generate(
        G, communities, cohesion, labels, god_nodes(G), surprising_connections(G, communities),
        detection, tokens, str(ROOT), suggested_questions=questions,
    )
    (OUT / "GRAPH_REPORT.md").write_text(report, encoding="utf-8")
    labels_path.write_text(json.dumps({str(k): v for k, v in labels.items()}, ensure_ascii=False), encoding="utf-8")
    members_path.write_text(
        json.dumps({labels[cid]: sorted(m) for cid, m in cluster_members.items()}, ensure_ascii=False),
        encoding="utf-8",
    )

    if not to_json(G, communities, str(OUT / "graph.json"), community_labels=labels):
        print("ERROR: refused to shrink graphify-out/graph.json (delete it first if the corpus really shrank).")
        return 1

    corpus = detection.get("all_files") or detection["files"]
    manifest_files = _stamped_manifest_files(corpus, extraction, ROOT)
    save_manifest(
        manifest_files, root=str(ROOT), scan_corpus={f for fl in corpus.values() for f in fl}
    )

    cost_path = OUT / "cost.json"
    cost = json.loads(cost_path.read_text(encoding="utf-8")) if cost_path.exists() else {
        "runs": [], "total_input_tokens": 0, "total_output_tokens": 0,
    }
    cost["runs"].append({
        "date": datetime.now(timezone.utc).isoformat(),
        "input_tokens": 0, "output_tokens": 0,
        "files": detection.get("total_files", 0),
    })
    cost_path.write_text(json.dumps(cost, indent=2), encoding="utf-8")

    for name in (".graphify_detect.json", ".graphify_extract.json"):
        (OUT / name).unlink(missing_ok=True)

    # Fingerprint only the files the graph is built from, so tools/graphify_stale.py
    # reports code changes and not image or scratch-directory noise.
    sources = {}
    for f in code_files:
        p = Path(f).resolve()
        # graphify-out/ holds generated files (inline-app.js); a fresh CI clone
        # does not have them, so they must not be part of the fingerprint.
        if p.is_file() and p.is_relative_to(ROOT) and not p.is_relative_to(OUT.resolve()):
            sources[p.relative_to(ROOT).as_posix()] = hashlib.sha256(
                p.read_bytes().replace(b"\r\n", b"\n")
            ).hexdigest()
    sources["index.html"] = hashlib.sha256(
        (ROOT / "index.html").read_bytes().replace(b"\r\n", b"\n")
    ).hexdigest()
    (OUT / ".graphify_sources.json").write_text(json.dumps(sources, indent=2, sort_keys=True), encoding="utf-8")

    generic = sum(1 for v in labels.values() if v.startswith("Community "))
    print(f"Graph: {G.number_of_nodes()} nodes, {G.number_of_edges()} edges, "
          f"{len(communities)} communities, {generic} unnamed")
    print(f"skipped: {skipped}")
    if generic:
        print("Rename the unnamed communities in GRAPH_REPORT.md and .graphify_labels.json.")
    return 0


if __name__ == "__main__":
    sys.exit(main())

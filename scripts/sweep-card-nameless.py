#!/usr/bin/env python3
"""Parallel, resumable-in-practice accessible-name sweep for all card fragments.

Each worker gets a deterministic, disjoint slice of cards and writes its full
harness output to a separate file under /tmp. Workers still use test-card's
40-card isolation batches. This cuts wall time on multicore CI without merging
browser state across processes. Exit status is nonzero if any worker fails.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_LOG_DIR = Path(os.environ.get("TMPDIR", "/tmp")) / "card-nameless-sweep"


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--jobs", type=int, default=min(4, os.cpu_count() or 1),
                        help="parallel isolated harness processes (default: up to 4)")
    parser.add_argument("--batch", type=int, default=40,
                        help="cards per harness browser batch (default: 40)")
    parser.add_argument("--log-dir", type=Path, default=DEFAULT_LOG_DIR,
                        help=f"directory for full worker logs (default: {DEFAULT_LOG_DIR})")
    args = parser.parse_args()
    if args.jobs < 1 or args.batch < 1:
        parser.error("--jobs and --batch must be positive")

    catalogue = json.loads((ROOT / "cards/cards.json").read_text(encoding="utf-8"))
    files = [item["path"] for item in catalogue]
    workers = min(args.jobs, len(files))
    shards = [files[i::workers] for i in range(workers)]
    args.log_dir.mkdir(parents=True, exist_ok=True)

    def run(index: int, shard: list[str]) -> tuple[int, int, str, int]:
        log = args.log_dir / f"worker-{index + 1:02d}.log"
        # Launch Node directly; one process owns each shard and all its browser batches.
        command = ["node", "--max-old-space-size=4096", "scripts/test-card.js",
                   *shard, "--nameless", f"--batch={args.batch}"]
        with log.open("w", encoding="utf-8") as output:
            result = subprocess.run(command, cwd=ROOT, stdout=output,
                                    stderr=subprocess.STDOUT, check=False)
        text = log.read_text(encoding="utf-8", errors="replace")
        summary = re.findall(r"(\d+) control\(s\)/field\(s\) across (\d+) card\(s\) have no accessible name", text)
        unnamed_controls = sum(int(control_count) for control_count, _ in summary)
        unnamed_cards = sum(int(card_count) for _, card_count in summary)
        passed = re.findall(r"ALL PASSED \((\d+) cards\)", text)
        passed_cards = int(passed[-1]) if passed else 0
        return index, passed_cards, f"{unnamed_controls} unnamed fields / {unnamed_cards} cards", result.returncode

    print(f"Checking {len(files)} cards in {workers} isolated workers; complete logs: {args.log_dir}", flush=True)
    results = []
    with ThreadPoolExecutor(max_workers=workers) as pool:
        futures = [pool.submit(run, index, shard) for index, shard in enumerate(shards)]
        for future in as_completed(futures):
            result = future.result()
            results.append(result)
            index, passed_cards, unnamed, code = result
            print(f"worker {index + 1}: {passed_cards} passed; {unnamed}; exit {code}", flush=True)

    total_passed = sum(result[1] for result in results)
    total_controls = sum(int(result[2].split()[0]) for result in results)
    total_cards = sum(int(result[2].split()[4]) for result in results)
    print(f"TOTAL: {total_passed}/{len(files)} cards passed; {total_controls} unnamed fields across {total_cards} cards", flush=True)
    return 1 if any(result[3] != 0 for result in results) or total_passed != len(files) else 0


if __name__ == "__main__":
    raise SystemExit(main())

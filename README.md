# Question Ledger

An independent exact sensitivity analysis of publicly reported question-count margins in the VisionPal diary study, plus a review and data-request desk.

[Website](https://harsh23kashyap.github.io/question-ledger/) · [Paper](https://arxiv.org/abs/2602.13469v1) · [Findings](FINDINGS.md)

The public counts do not identify a participant-weighted documented-error summary. Under only the published margins, its sharp range is 10.185% to 41.613%. That is not a confidence interval or an observed participant rate. Its all-question denominator differs from the paper's answerable-question denominator. The interface keeps those distinctions visible and allows constrained hypothetical transfers and a source-bound export.

## Reproduce

Python 3.12+ standard library only:

```sh
python3 analyze.py results/new-run
python3 check.py results/new-run
python3 check_site.py
python3 -m http.server 8000 --directory website
```

Choose a new output directory; analysis never overwrites one. The rational allocator is checked by an independent integer dynamic program at every one of 627 totals, with four exhaustive small fixtures. First and fresh results are byte-identical. `FREEZE.json` preserves four prospective input files; protocol `070cdba` and seal `ce6b966` preceded calculation.

`public-counts.json` transcribes Table 3 and Section 5.4 of Gonzalez Penuela, Jung, Lin, Hu and Azenkot's CHI 2026 paper. The full paper was read and physical pages 8, 14, 15, and 16 visually checked. Counts that differ across sections are preserved as unresolved source differences, not silently corrected. No private diaries, original participant pictures, new human study or model calls are involved. The bounds use only stated margins; additional unavailable diary constraints could narrow them. Source-paper ownership and attribution remain with its authors. No endorsement or collaboration implied.

The website loads local numerical evidence with a checksum, offers both endpoint witnesses, constrained one-unit transfers, clearly marked counterfactual budgets and a privacy-preserving data-request export. Notes stay in the browser. See `QA.md` for observed checks and manual gaps.

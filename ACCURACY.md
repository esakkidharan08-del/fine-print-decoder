# Synthetic accuracy report

> These documents were written for this repository. No real agreement, client data, or legal decision is involved. This is a rule-label check, not a measure of legal accuracy.

Generated from `fixtures/documents.json` (56 synthetic documents).

## Label-level results

| Scope | Fixtures | Present labels | Found | Recall | Labelled false positives | Missing labels | Found | Recall |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| rental | 14 | 25 | 25 | 100.0% | 0 | 7 | 7 | 100.0% |
| employment | 14 | 22 | 22 | 100.0% | 0 | 5 | 5 | 100.0% |
| terms | 14 | 20 | 20 | 100.0% | 0 | 6 | 6 | 100.0% |
| loan | 14 | 20 | 20 | 100.0% | 0 | 6 | 6 | 100.0% |
| all | 56 | 87 | 87 | 100.0% | 0 | 24 | 24 | 100.0% |

Precision on labelled positives and negatives is 100.0%. Rules outside the three label sets are reported as unlabelled and are not counted as errors.

## Fixtures with a label miss

None. Every labelled rule was classified as intended.

## What this does not prove

- It does not prove that a clause is illegal or enforceable in any jurisdiction.
- It does not test real contracts, scanned PDFs, or OCR quality.
- It does not replace review by a qualified professional.

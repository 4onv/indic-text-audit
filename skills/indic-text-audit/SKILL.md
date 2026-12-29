---
name: indic-text-audit
description: Audit Indic text corpora (Malayalam, Devanagari, Bengali, Tamil, Telugu, Kannada, Gujarati, Gurmukhi, Odia) for encoding variants that break search/dedupe — legacy chillu, decomposed vowel signs, nukta forms, anusvara variants, stray joiners/controls — find encoding-duplicate clusters, emit search keys, and apply offset-preserving fixes. Use when cleaning CSV/JSONL/text corpora, preparing ML/search data, or gating CI on text quality.
---

# indic-text-audit

Offline CLI + library. Zero runtime dependencies, Node >= 20.
Not on npm yet: clone https://github.com/Ajayprakashk7/indic-text-audit,
`npm install && npm run build`, then run `node dist/cli.js ...`.

## Workflow

1. Audit first, never fix blind:
   `node dist/cli.js analyze <path...> --fields title,body`
   (CSV/JSONL fields are explicit; .txt/.md and directories also work.)
2. Read the verdict, per-rule counts and duplicate clusters. Encoding
   clusters = same search key, different raw text (the duplicates exact
   dedupe misses).
3. For search indexing: `node dist/cli.js keys <path> --fields body --out keys.csv`
4. To fix: `node dist/cli.js fix <path> --fields title,body --out fixed/`
   Writes corrected copies plus `<file>.offsets.json` per-change offset
   maps. Originals are untouched unless `--in-place` is explicit.
5. CI gate: exit 1 at/above `--fail-on` (default `error`). Suppress known
   legacy issues with `--baseline baseline.json`; every suppression needs
   an `expires` date and stops applying after it.

## Policy guardrails

- Safe fixes only by default. Anusvara conversion (`--anusvara`), stray
  ZWNJ removal (`--strip-stray-zwnj`) and spacing (`--fix-spacing`) are
  opt-in policy flags — ask before enabling them on someone's corpus.
- ZWNJ after a virama and mixed-script/digit findings are never auto-fixed.
- Malayalam/Bengali nasal conjuncts are standard orthography; the tool
  deliberately does not flag them. Do not "fix" them manually either.
- Search keys are for matching only, never display them as text.
- Use fictional examples in reports/issues; treat report excerpts with the
  same sensitivity as the corpus.

## Library use

```ts
import { auditText, fixText, searchKey, clusterDuplicates } from "indic-text-audit";
```

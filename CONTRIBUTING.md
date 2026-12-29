# Contributing

Thanks for helping make Indic text corpora trustworthy.

## Setup

```bash
git clone https://github.com/Ajayprakashk7/indic-text-audit.git
cd indic-text-audit
npm install
npm test
```

Node.js >= 20. TypeScript is the only dev dependency; the published package
has zero runtime dependencies — please keep it that way.

## Ground rules

- **Fixtures are fictional.** Invent names, places and sentences. Never commit
  real corpus data, personal text, or scraped content.
- **Indic fixtures use `\uXXXX` escapes in tests**, so editors and diffs
  cannot silently mangle chillu/joiner sequences. Add a codepoint assertion
  when you add a fixture.
- **Never silently change meaning.** New rules must declare a fix class
  (safe-fix / policy-fix / report-only) and justify it in `docs/rules.md`.
  Anything orthographic is policy or report-only.
- **Verify Unicode claims in tests** against `String.normalize` where
  applicable (see the nukta and vowel-sign tests).
- Keep `fixText` idempotent and the offset map exact; add tests for both
  when touching the fix engine.
- Deterministic output: sorted walks, stable ordering, no timestamps except
  the explicit `--as-of` date.

## Adding a rule

1. Add the table/entry in `src/rules/tables.ts` if needed.
2. Add the catalogue entry in `src/rules/catalogue.ts` (next free ITA id).
3. Detect it in `src/audit.ts`; fix it in `src/fix.ts` if safe/policy.
4. Document it in `docs/rules.md` and the README table.
5. Tests: detection, fix behaviour, idempotence, and a clean-text negative.

## Pull requests

Small, focused PRs with tests. Describe the encoding variant, link a
Unicode reference if you have one, and state the fix class rationale.

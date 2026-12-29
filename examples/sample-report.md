# indic-text-audit report

- Verdict: **FAIL** (fail-on: error)
- As of: 2026-12-30
- Files: 1, records: 17, findings: 14
- Severity: 9 error, 3 warning, 2 info

## Findings by rule

| Rule | Severity | Fix class | Count |
|---|---|---|---|
| ITA002 malayalam-legacy-chillu | error | safe-fix | 1 |
| ITA003 malayalam-chillu-stray-joiner | error | safe-fix | 1 |
| ITA005 two-part-vowel-decomposed | error | safe-fix | 2 |
| ITA006 nukta-precomposed | error | safe-fix | 1 |
| ITA007 bengali-nukta-precomposed | error | safe-fix | 2 |
| ITA008 anusvara-nasal-variant | warning | policy-fix | 1 |
| ITA013 zwsp | warning | safe-fix | 1 |
| ITA014 bom | error | safe-fix | 1 |
| ITA016 bidi-control | error | safe-fix | 1 |
| ITA018 mixed-script-word | warning | report-only | 1 |
| ITA019 digit-mixing | info | report-only | 1 |
| ITA020 double-space | info | policy-fix | 1 |

## Files

### examples/corpus.csv

- SHA-256: `b980bebb55583342d4c1ea99624687fc5330a68b8ace8df894325415a9046d54` (767 bytes, 17 records)
- Findings: 9 error, 3 warning, 2 info
  - ITA002 [error] record `ml-002` field `body` @2: Legacy chillu (chillu-n) encoded as consonant + virama + ZWJ; atomic form is U+0D7B. Match: `U+0D28 U+0D4D U+200D` in “അവന്‍ പുസ്തകം വായ…”
  - ITA005 [error] record `ml-004` field `body` @5: Malayalam two-part vowel sign stored decomposed; composed form is U+0D4A (NFC composes this pair). Match: `U+0D46 U+0D3E` in “അവൻ കൊടി കണ്ടു”
  - ITA003 [error] record `ml-005` field `body` @2: Atomic chillu followed by a stray joiner. Match: `U+0D7B U+200D` in “അവൻ‍ പുസ്തകം​ വ…”
  - ITA020 [info] record `ml-005` field `body` @4: 2 consecutive spaces. Match: `U+0020 U+0020` in “അവൻ‍ പുസ്തകം​ വായ…”
  - ITA013 [warning] record `ml-005` field `body` @13: Zero Width Space. Match: `U+200B` in “…വൻ‍ പുസ്തകം​ വായിച്ചു”
  - ITA018 [warning] record `ml-006` field `title` @0: Word mixes scripts: Latin + Malayalam. Possible lookalike character typed in the wrong script. Match: `U+0D2E U+0D32 U+0061 U+0D2F U+0D3E U+0D33 U+0D02` in “മലaയാളം”
  - ITA019 [info] record `ml-006` field `body` @5: Token mixes digit systems: ASCII + Malayalam. Match: `U+0D68 U+0030 U+0032 U+0036` in “വർഷം ൨026”
  - ITA008 [warning] record `hi-002` field `body` @1: Devanagari nasal + virama before a homorganic stop; anusvara U+0902 is the alternative spelling (policy choice). Match: `U+0919 U+094D` in “सङ्गीत कथा”
  - ITA006 [error] record `hi-003` field `body` @0: Devanagari precomposed nukta letter; NFC canonical form is U+0915 U+093C. Match: `U+0958` in “क़िला पुराना ह…”
  - ITA005 [error] record `hi-005` field `title` @1: Devanagari two-part vowel sign stored decomposed; composed form is U+094B (NFC does not compose this pair). Match: `U+0947 U+093E` in “केाना”
  - ITA007 [error] record `bn-001` field `body` @2: Bengali precomposed nukta letter; NFC canonical form is U+09AF U+09BC. Match: `U+09DF` in “মেয়েটি বই পড়ে”
  - ITA007 [error] record `bn-001` field `body` @11: Bengali precomposed nukta letter; NFC canonical form is U+09A1 U+09BC. Match: `U+09DC` in “মেয়েটি বই পড়ে”
  - ITA016 [error] record `bn-003` field `title` @5: Bidirectional control character. Match: `U+202E` in “বাংলা‮ বই”
  - ITA014 [error] record `bn-003` field `title` @7: Byte Order Mark / ZWNBSP inside text. Match: `U+FEFF` in “বাংলা‮ বই”

## Duplicate clusters

- **encoding** cluster, key `क़िला पुराना है`, 2 records (2 distinct raw texts): `hi-003`, `hi-004`
  - First difference: `U+0958` vs `U+0915 U+093C`
- **encoding** cluster, key `संगीत कथा`, 2 records (2 distinct raw texts): `hi-001`, `hi-002`
  - First difference: `U+0902` vs `U+0919 U+094D`
- **encoding** cluster, key `মেয়েটি বই পড়ে`, 3 records (2 distinct raw texts): `bn-001`, `bn-002`, `bn-003`
  - First difference: `U+09DF U+09C7 U+099F U+09BF U+0020 U+09AC U+0987 U+0020 U+09AA U+09DC` vs `U+09AF U+09BC U+09C7 U+099F U+09BF U+0020 U+09AC U+0987 U+0020 U+09AA U+09A1 U+09BC`
- **encoding** cluster, key `അവൻ കൊടി കണ്ടു`, 2 records (2 distinct raw texts): `ml-003`, `ml-004`
  - First difference: `U+0D4A` vs `U+0D46 U+0D3E`
- **encoding** cluster, key `അവൻ പുസ്തകം വായിച്ചു`, 3 records (3 distinct raw texts): `ml-001`, `ml-002`, `ml-005`
  - First difference: `U+0D7B` vs `U+0D28 U+0D4D U+200D`

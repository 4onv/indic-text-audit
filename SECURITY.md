# Security Policy

## Supported versions

The latest release on the default branch is supported with security fixes.

## Reporting a vulnerability

Please report vulnerabilities privately via GitHub Security Advisories on
this repository rather than a public issue. Include reproduction steps and
the affected version. You should receive an acknowledgement within a week.

## Scope notes

- The tool is offline and has zero runtime dependencies; it reads local
  files and writes reports/fixed copies only where you point it.
- Reports embed excerpts of your input text (HTML-escaped in HTML reports).
  Treat report files with the same sensitivity as the corpus itself.
- Bidi-control findings (ITA016) exist partly because those codepoints are
  a text-spoofing vector; the fix removes them.

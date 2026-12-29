import { auditText } from "./audit.js";
import { clusterDuplicates } from "./cluster.js";
import type { LoadedFile } from "./io.js";
import { RULE_BY_ID } from "./rules/catalogue.js";
import type { DuplicateCluster, Finding, SearchKeyOptions, Severity } from "./types.js";
import { SEVERITY_RANK } from "./types.js";

export interface BaselineEntry {
  ruleId: string;
  /** Optional display-path substring the suppression applies to. */
  file?: string;
  recordId?: string;
  /** ISO date (YYYY-MM-DD). Suppression stops applying after this date. */
  expires: string;
  reason?: string;
}

export interface Baseline {
  suppressions: BaselineEntry[];
}

export interface FileReport {
  file: string;
  kind: string;
  sha256: string;
  bytes: number;
  records: number;
  countsByRule: Record<string, number>;
  countsBySeverity: Record<Severity, number>;
  examples: Finding[];
}

export interface CorpusReport {
  tool: "indic-text-audit";
  version: string;
  generatedFor: string; // as-of date, for deterministic reports
  verdict: "PASS" | "FAIL";
  failOn: Severity | "never";
  totals: {
    files: number;
    records: number;
    findings: number;
    suppressed: number;
    countsByRule: Record<string, number>;
    countsBySeverity: Record<Severity, number>;
  };
  files: FileReport[];
  clusters: DuplicateCluster[];
  expiredBaselineEntries: BaselineEntry[];
}

export interface AnalyzeOptions {
  failOn?: Severity | "never";
  baseline?: Baseline;
  /** ISO date used for baseline expiry. Default: today (UTC). */
  asOf?: string;
  maxExamplesPerRule?: number;
  searchKeyOptions?: SearchKeyOptions;
  version?: string;
}

function isSuppressed(f: Finding, baseline: Baseline | undefined, asOf: string): boolean {
  if (!baseline) return false;
  return baseline.suppressions.some((entry) => {
    if (entry.ruleId !== f.ruleId) return false;
    if (entry.expires < asOf) return false; // expired suppressions do not suppress
    if (entry.file && !(f.file ?? "").includes(entry.file)) return false;
    if (entry.recordId && entry.recordId !== f.recordId) return false;
    return true;
  });
}

export function analyzeCorpus(files: LoadedFile[], options: AnalyzeOptions = {}): CorpusReport {
  const failOn = options.failOn ?? "error";
  const asOf = options.asOf ?? new Date().toISOString().slice(0, 10);
  const maxExamples = options.maxExamplesPerRule ?? 5;
  const fileReports: FileReport[] = [];
  const totals = {
    files: files.length,
    records: 0,
    findings: 0,
    suppressed: 0,
    countsByRule: {} as Record<string, number>,
    countsBySeverity: { error: 0, warning: 0, info: 0 } as Record<Severity, number>,
  };

  for (const file of files) {
    const countsByRule: Record<string, number> = {};
    const countsBySeverity: Record<Severity, number> = { error: 0, warning: 0, info: 0 };
    const examples: Finding[] = [];
    const exampleCounts: Record<string, number> = {};
    totals.records += file.records.length;
    for (const record of file.records) {
      const result = auditText(record.text);
      for (const finding of result.findings) {
        const enriched: Finding = { ...finding, recordId: record.id, field: record.field, file: file.display };
        if (isSuppressed(enriched, options.baseline, asOf)) {
          totals.suppressed++;
          continue;
        }
        countsByRule[finding.ruleId] = (countsByRule[finding.ruleId] ?? 0) + 1;
        countsBySeverity[finding.severity]++;
        totals.countsByRule[finding.ruleId] = (totals.countsByRule[finding.ruleId] ?? 0) + 1;
        totals.countsBySeverity[finding.severity]++;
        totals.findings++;
        if ((exampleCounts[finding.ruleId] ?? 0) < maxExamples) {
          examples.push(enriched);
          exampleCounts[finding.ruleId] = (exampleCounts[finding.ruleId] ?? 0) + 1;
        }
      }
    }
    fileReports.push({
      file: file.display,
      kind: file.kind,
      sha256: file.sha256,
      bytes: file.bytes,
      records: file.records.length,
      countsByRule,
      countsBySeverity,
      examples,
    });
  }

  const allRecords = files.flatMap((f) => f.records);
  const clusters = clusterDuplicates(allRecords, options.searchKeyOptions);
  const expiredBaselineEntries = (options.baseline?.suppressions ?? []).filter((e) => e.expires < asOf);

  let verdict: "PASS" | "FAIL" = "PASS";
  if (failOn !== "never") {
    const threshold = SEVERITY_RANK[failOn];
    const worst = (Object.keys(totals.countsBySeverity) as Severity[])
      .filter((s) => totals.countsBySeverity[s] > 0)
      .reduce((max, s) => Math.max(max, SEVERITY_RANK[s]), 0);
    if (worst >= threshold) verdict = "FAIL";
  }

  return {
    tool: "indic-text-audit",
    version: options.version ?? "1.0.0",
    generatedFor: asOf,
    verdict,
    failOn,
    totals,
    files: fileReports,
    clusters,
    expiredBaselineEntries,
  };
}

function ruleLabel(ruleId: string): string {
  const rule = RULE_BY_ID.get(ruleId);
  return rule ? `${ruleId} ${rule.name}` : ruleId;
}

export function renderMarkdown(report: CorpusReport): string {
  const lines: string[] = [];
  lines.push(`# indic-text-audit report`);
  lines.push("");
  lines.push(`- Verdict: **${report.verdict}** (fail-on: ${report.failOn})`);
  lines.push(`- As of: ${report.generatedFor}`);
  lines.push(`- Files: ${report.totals.files}, records: ${report.totals.records}, findings: ${report.totals.findings}` +
    (report.totals.suppressed ? `, suppressed by baseline: ${report.totals.suppressed}` : ""));
  lines.push(`- Severity: ${report.totals.countsBySeverity.error} error, ${report.totals.countsBySeverity.warning} warning, ${report.totals.countsBySeverity.info} info`);
  lines.push("");
  lines.push(`## Findings by rule`);
  lines.push("");
  lines.push(`| Rule | Severity | Fix class | Count |`);
  lines.push(`|---|---|---|---|`);
  for (const ruleId of Object.keys(report.totals.countsByRule).sort()) {
    const rule = RULE_BY_ID.get(ruleId);
    lines.push(`| ${ruleLabel(ruleId)} | ${rule?.severity ?? ""} | ${rule?.fixClass ?? ""} | ${report.totals.countsByRule[ruleId]} |`);
  }
  if (Object.keys(report.totals.countsByRule).length === 0) lines.push(`| (none) | | | 0 |`);
  lines.push("");
  lines.push(`## Files`);
  lines.push("");
  for (const file of report.files) {
    lines.push(`### ${file.file}`);
    lines.push("");
    lines.push(`- SHA-256: \`${file.sha256}\` (${file.bytes} bytes, ${file.records} records)`);
    lines.push(`- Findings: ${file.countsBySeverity.error} error, ${file.countsBySeverity.warning} warning, ${file.countsBySeverity.info} info`);
    for (const ex of file.examples) {
      lines.push(`  - ${ex.ruleId} [${ex.severity}] record \`${ex.recordId}\`${ex.field ? ` field \`${ex.field}\`` : ""} @${ex.offset}: ${ex.message} Match: \`${ex.codepoints}\` in “${ex.excerpt}”`);
    }
    lines.push("");
  }
  lines.push(`## Duplicate clusters`);
  lines.push("");
  if (report.clusters.length === 0) lines.push("No duplicate clusters.");
  for (const cluster of report.clusters) {
    lines.push(`- **${cluster.kind}** cluster, key \`${cluster.key}\`, ${cluster.members.length} records (${cluster.distinctRawTexts} distinct raw texts): ${cluster.members.map((m) => `\`${m.id}\``).join(", ")}`);
    if (cluster.diff) {
      lines.push(`  - First difference: \`${cluster.diff.aCodepoints}\` vs \`${cluster.diff.bCodepoints}\``);
    }
  }
  lines.push("");
  if (report.expiredBaselineEntries.length > 0) {
    lines.push(`## Expired baseline suppressions (no longer applied)`);
    lines.push("");
    for (const entry of report.expiredBaselineEntries) {
      lines.push(`- ${entry.ruleId}${entry.file ? ` in ${entry.file}` : ""} expired ${entry.expires}${entry.reason ? ` — ${entry.reason}` : ""}`);
    }
    lines.push("");
  }
  return lines.join("\n");
}

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function renderHtml(report: CorpusReport): string {
  const ruleRows = Object.keys(report.totals.countsByRule).sort().map((ruleId) => {
    const rule = RULE_BY_ID.get(ruleId);
    return `<tr><td>${esc(ruleLabel(ruleId))}</td><td>${esc(rule?.severity ?? "")}</td><td>${esc(rule?.fixClass ?? "")}</td><td>${report.totals.countsByRule[ruleId]}</td></tr>`;
  }).join("\n");
  const fileSections = report.files.map((file) => {
    const examples = file.examples.map((ex) =>
      `<li><strong>${esc(ex.ruleId)}</strong> [${esc(ex.severity)}] record <code>${esc(ex.recordId ?? "")}</code> @${ex.offset}: ${esc(ex.message)} Match: <code>${esc(ex.codepoints)}</code> in “${esc(ex.excerpt)}”</li>`,
    ).join("\n");
    return `<section><h3>${esc(file.file)}</h3>
<p>SHA-256: <code>${esc(file.sha256)}</code> (${file.bytes} bytes, ${file.records} records)<br>
Findings: ${file.countsBySeverity.error} error, ${file.countsBySeverity.warning} warning, ${file.countsBySeverity.info} info</p>
<ul>${examples}</ul></section>`;
  }).join("\n");
  const clusterItems = report.clusters.map((cluster) =>
    `<li><strong>${esc(cluster.kind)}</strong> cluster, key <code>${esc(cluster.key)}</code>: ${cluster.members.map((m) => `<code>${esc(m.id)}</code>`).join(", ")}` +
    (cluster.diff ? `<br>First difference: <code>${esc(cluster.diff.aCodepoints)}</code> vs <code>${esc(cluster.diff.bCodepoints)}</code>` : "") +
    `</li>`,
  ).join("\n");
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>indic-text-audit report — ${report.verdict}</title>
<style>body{font-family:system-ui,sans-serif;margin:2rem;line-height:1.5}code{background:#f0f0f0;padding:0 .25em}table{border-collapse:collapse}td,th{border:1px solid #ccc;padding:.25em .6em}.fail{color:#b00020}.pass{color:#0a6c03}</style>
</head>
<body>
<h1>indic-text-audit report</h1>
<p>Verdict: <strong class="${report.verdict.toLowerCase()}">${report.verdict}</strong> (fail-on: ${esc(report.failOn)}), as of ${esc(report.generatedFor)}<br>
Files: ${report.totals.files}, records: ${report.totals.records}, findings: ${report.totals.findings}${report.totals.suppressed ? `, suppressed: ${report.totals.suppressed}` : ""}<br>
Severity: ${report.totals.countsBySeverity.error} error, ${report.totals.countsBySeverity.warning} warning, ${report.totals.countsBySeverity.info} info</p>
<h2>Findings by rule</h2>
<table><tr><th>Rule</th><th>Severity</th><th>Fix class</th><th>Count</th></tr>
${ruleRows || '<tr><td colspan="4">(none)</td></tr>'}
</table>
<h2>Files</h2>
${fileSections}
<h2>Duplicate clusters</h2>
<ul>${clusterItems || "<li>No duplicate clusters.</li>"}</ul>
</body>
</html>
`;
}

export { auditText } from "./audit.js";
export { fixText } from "./fix.js";
export { searchKey } from "./searchkey.js";
export { clusterDuplicates, codepointDiff } from "./cluster.js";
export { analyzeCorpus, renderHtml, renderMarkdown } from "./report.js";
export type { AnalyzeOptions, Baseline, BaselineEntry, CorpusReport, FileReport } from "./report.js";
export { loadFile, loadInputs, expandInputs, parseCsv, parseJsonl, serializeCsv } from "./io.js";
export type { LoadedFile, LoadOptions, InputKind } from "./io.js";
export { RULES, RULE_BY_ID } from "./rules/catalogue.js";
export type {
  AuditOptions,
  AuditResult,
  Change,
  ClusterMember,
  CodepointDiff,
  DuplicateCluster,
  Finding,
  FixClass,
  FixResult,
  PolicyOptions,
  RuleInfo,
  SearchKeyOptions,
  Severity,
  TextRecord,
} from "./types.js";

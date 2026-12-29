export type Severity = "error" | "warning" | "info";
export type FixClass = "safe-fix" | "policy-fix" | "report-only";

export interface RuleInfo {
  id: string;
  name: string;
  severity: Severity;
  fixClass: FixClass;
  scripts: string;
  codepoints: string;
  explanation: string;
}

export interface Finding {
  ruleId: string;
  severity: Severity;
  fixClass: FixClass;
  /** UTF-16 code-unit offset in the audited text (matches JS string indexing). */
  offset: number;
  /** Length in UTF-16 code units. */
  length: number;
  /** The exact matched text. */
  match: string;
  /** Codepoint dump of `match`, e.g. "U+0D28 U+0D4D U+200D". */
  codepoints: string;
  /** Short surrounding excerpt for humans. */
  excerpt: string;
  message: string;
  recordId?: string;
  field?: string;
  file?: string;
}

export interface PolicyOptions {
  /** Convert Devanagari nasal+virama before a homorganic stop to anusvara. Default false (report only). */
  anusvaraToAnusvara?: boolean;
  /** Remove stray ZWNJ (not after a virama). Default false. ZWNJ after virama is never removed. */
  stripStrayZwnj?: boolean;
  /** Remove ZWSP. Default true (search-safe; affects line-break hints only). */
  stripZwsp?: boolean;
  /** Collapse double spaces and remove space before punctuation. Default false. */
  fixSpacing?: boolean;
}

export interface AuditOptions {
  /** Cap examples kept per rule in aggregated reports. Default 5. auditText returns all findings regardless. */
  maxExamplesPerRule?: number;
}

export interface AuditResult {
  findings: Finding[];
  countsByRule: Record<string, number>;
  countsBySeverity: Record<Severity, number>;
  /** Highest severity present, or null when clean. */
  maxSeverity: Severity | null;
}

export interface Change {
  ruleId: string;
  /** UTF-16 offset in the original text where `before` starts. */
  originalOffset: number;
  /** UTF-16 offset in the fixed text where `after` starts. */
  newOffset: number;
  before: string;
  after: string;
  beforeCodepoints: string;
  afterCodepoints: string;
}

export interface FixResult {
  text: string;
  changes: Change[];
}

export interface SearchKeyOptions {
  /** Also fold nasal+virama to anusvara outside Devanagari. Default false. */
  foldAnusvaraAllScripts?: boolean;
  /** Keep punctuation instead of folding it to spaces. Default false. */
  keepPunctuation?: boolean;
}

export interface TextRecord {
  id: string;
  text: string;
  source?: string;
  field?: string;
}

export interface ClusterMember {
  id: string;
  text: string;
  source?: string;
  field?: string;
}

export interface CodepointDiff {
  /** First differing UTF-16 offset in `a` / `b`. */
  offsetA: number;
  offsetB: number;
  aMiddle: string;
  bMiddle: string;
  aCodepoints: string;
  bCodepoints: string;
}

export interface DuplicateCluster {
  key: string;
  kind: "encoding" | "exact";
  members: ClusterMember[];
  distinctRawTexts: number;
  /** Diff between the first two distinct raw texts (encoding clusters only). */
  diff?: CodepointDiff;
}

export const SEVERITY_RANK: Record<Severity, number> = { info: 1, warning: 2, error: 3 };

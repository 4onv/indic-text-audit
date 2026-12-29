import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { basename, extname, join, relative } from "node:path";
import type { TextRecord } from "./types.js";

export type InputKind = "text" | "csv" | "jsonl";

export interface LoadedFile {
  path: string;
  /** Display name (relative to cwd when possible). */
  display: string;
  kind: InputKind;
  sha256: string;
  bytes: number;
  raw: string;
  records: TextRecord[];
  /** Parsed rows for csv/jsonl, kept so `fix` can rewrite them. */
  rows?: Array<Record<string, unknown>>;
  headers?: string[];
}

export interface LoadOptions {
  /** Text fields to audit in csv/jsonl. Default: all string fields except the id field. */
  fields?: string[];
  idField?: string;
}

const EXT_KIND: Record<string, InputKind> = {
  ".txt": "text",
  ".md": "text",
  ".csv": "csv",
  ".jsonl": "jsonl",
  ".ndjson": "jsonl",
};

/** Expand files/directories (recursive, sorted, deterministic) to input paths. */
export function expandInputs(inputs: string[]): string[] {
  const out: string[] = [];
  const walk = (path: string) => {
    const stat = statSync(path);
    if (stat.isDirectory()) {
      for (const entry of readdirSync(path).sort()) {
        if (entry.startsWith(".")) continue;
        walk(join(path, entry));
      }
    } else if (EXT_KIND[extname(path).toLowerCase()]) {
      out.push(path);
    }
  };
  for (const input of inputs) walk(input);
  return [...new Set(out)].sort();
}

export function parseCsv(raw: string): { headers: string[]; rows: Array<Record<string, string>> } {
  const table: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;
  const text = raw.replace(/^\uFEFF/, "");
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; }
        else inQuotes = false;
      } else cell += ch;
    } else if (ch === '"' && cell === "") {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell); cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.length > 1 || row[0] !== "") table.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.length > 1 || row[0] !== "") table.push(row);
  if (table.length === 0) return { headers: [], rows: [] };
  const headers = table[0];
  const rows = table.slice(1).map((cells) => {
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => { obj[h] = cells[idx] ?? ""; });
    return obj;
  });
  return { headers, rows };
}

export function serializeCsv(headers: string[], rows: Array<Record<string, unknown>>): string {
  const esc = (value: unknown): string => {
    const s = value === null || value === undefined ? "" : String(value);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers.join(","), ...rows.map((r) => headers.map((h) => esc(r[h])).join(","))].join("\n") + "\n";
}

export function parseJsonl(raw: string): Array<Record<string, unknown>> {
  const rows: Array<Record<string, unknown>> = [];
  raw.split(/\r?\n/).forEach((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      throw new Error(`Invalid JSON on line ${idx + 1}`);
    }
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      throw new Error(`JSONL line ${idx + 1} is not an object`);
    }
    rows.push(parsed as Record<string, unknown>);
  });
  return rows;
}

function recordsFromRows(
  rows: Array<Record<string, unknown>>,
  source: string,
  options: LoadOptions,
): TextRecord[] {
  const idField = options.idField ?? "id";
  const records: TextRecord[] = [];
  rows.forEach((row, idx) => {
    const id = row[idField] !== undefined && row[idField] !== "" ? String(row[idField]) : `row-${idx + 1}`;
    const fields = options.fields ?? Object.keys(row).filter((k) => k !== idField && typeof row[k] === "string");
    for (const field of fields) {
      const value = row[field];
      if (typeof value === "string" && value.length > 0) {
        records.push({ id, text: value, source, field });
      }
    }
  });
  return records;
}

export function loadFile(path: string, options: LoadOptions = {}): LoadedFile {
  const buffer = readFileSync(path);
  const raw = buffer.toString("utf8");
  const kind = EXT_KIND[extname(path).toLowerCase()] ?? "text";
  const display = relative(process.cwd(), path) || basename(path);
  const base: LoadedFile = {
    path,
    display,
    kind,
    sha256: createHash("sha256").update(buffer).digest("hex"),
    bytes: buffer.length,
    raw,
    records: [],
  };
  if (kind === "csv") {
    const { headers, rows } = parseCsv(raw);
    base.headers = headers;
    base.rows = rows;
    base.records = recordsFromRows(rows, display, options);
  } else if (kind === "jsonl") {
    const rows = parseJsonl(raw);
    base.rows = rows;
    base.records = recordsFromRows(rows, display, options);
  } else {
    base.records = [{ id: display, text: raw, source: display }];
  }
  return base;
}

export function loadInputs(inputs: string[], options: LoadOptions = {}): LoadedFile[] {
  return expandInputs(inputs).map((path) => loadFile(path, options));
}

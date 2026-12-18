// Fastest Nested JSON Flattener to Dotted CSV — Node 22
// Reads a JSON array of objects from /input/<id>.in (the only file there)
// and writes a deterministic CSV table to /output/<id>.out. With no input
// file present (the listing's sample check) it reads stdin and writes
// stdout instead. MAKEFUN_INPUT_DIR / MAKEFUN_OUTPUT_DIR override the
// directories when set. Standard library only, no network.
//
// Table rules (from the bounty rules, byte for byte):
// - Nested plain objects flatten with '.'-joined keys (a.b.c) to any depth;
//   an empty object names no column. Arrays stay one cell holding their
//   compact JSON.stringify text. null names its column but is an empty
//   cell; a missing field is an empty cell. Strings are their decoded
//   text; numbers and booleans are written as JSON.stringify writes them.
// - Columns are every name any row has, once, sorted with JavaScript's
//   default string order (UTF-16 code units, whole names, dots included).
// - A field (header names included) is quoted exactly when it holds a
//   comma, a double quote, an LF or a CR, with inner quotes doubled.
//   Lines end with one LF, the last line too. No BOM. The header line is
//   always written, so [] gives one LF and a columnless table gives an
//   empty header line plus an empty line per row.
//
// Speed notes (least CPU wins; input is at most 4 MiB, nesting <= 32):
// - One JSON.parse of the whole file: the native parser decodes escapes
//   and numbers faster than any hand scanner, and String(number) then
//   reproduces the input's number form exactly.
// - Column names are interned in a prototype-free object (name -> index),
//   so keys like __proto__ or constructor are plain data and lookups stay
//   on V8's fast dictionary path; no Map/Set overhead per cell.
// - Each row's cells are kept as a flat [columnIndex, text, ...] pair
//   list, converted to final CSV text once during the walk (one regex
//   scan decides quoting). Writing a row copies a blank template array,
//   drops the row's cells into their sorted positions and joins natively
//   — far cheaper than per-cell string concatenation on wide tables.
// - The output is built as one string per line and joined once, then
//   written with a single writeFileSync / writeSync.

import { readFileSync, writeFileSync, writeSync, readdirSync, mkdirSync, chmodSync } from "node:fs";

const NEEDS_QUOTE = /[",\n\r]/;

// Final CSV text for a string-like cell (string value, array JSON text or
// a header name): quoted exactly when it holds , " LF or CR.
function csvField(s) {
  if (!NEEDS_QUOTE.test(s)) return s;
  return '"' + (s.includes('"') ? s.replaceAll('"', '""') : s) + '"';
}

const inDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

let inName = null;
try {
  const names = readdirSync(inDir);
  for (let i = 0; i < names.length; i++) {
    if (names[i].endsWith(".in")) { inName = names[i]; break; }
  }
} catch {
  inName = null;
}

const text = inName === null
  ? readFileSync(0, "utf8")
  : readFileSync(inDir + "/" + inName, "utf8");

const rows = JSON.parse(text);
const nRows = rows.length;

// Every column name seen, once, interned to an index. Prototype-free:
// "__proto__" is data, never a prototype.
const seen = Object.create(null);
const colNames = [];
// One flat [columnIndex, finalCsvText, ...] pair list per row.
const rowPairs = new Array(nRows);

// Recursive flatten of one plain object into the row's pair list.
// Depth is bounded (<= 32 levels), so recursion cannot overflow.
function walk(obj, prefix, pairs) {
  const keys = Object.keys(obj);
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    const v = obj[k];
    const name = prefix + k;
    if (v === null) {
      let idx = seen[name];
      if (idx === undefined) { idx = colNames.length; seen[name] = idx; colNames.push(name); }
      pairs.push(idx, "");
    } else if (typeof v === "object") {
      if (Array.isArray(v)) {
        let idx = seen[name];
        if (idx === undefined) { idx = colNames.length; seen[name] = idx; colNames.push(name); }
        pairs.push(idx, csvField(JSON.stringify(v)));
      } else {
        walk(v, name + ".", pairs);
      }
    } else if (typeof v === "string") {
      let idx = seen[name];
      if (idx === undefined) { idx = colNames.length; seen[name] = idx; colNames.push(name); }
      pairs.push(idx, csvField(v));
    } else {
      // Number or boolean: String() matches JSON.stringify's form and
      // can never hold a character that needs quoting.
      let idx = seen[name];
      if (idx === undefined) { idx = colNames.length; seen[name] = idx; colNames.push(name); }
      pairs.push(idx, String(v));
    }
  }
}

for (let r = 0; r < nRows; r++) {
  const pairs = [];
  rowPairs[r] = pairs;
  walk(rows[r], "", pairs);
}

// JavaScript's default string order: UTF-16 code units, whole names.
const sortedNames = colNames.slice().sort();
const nCols = colNames.length;
// pos[firstSeenIndex] = position in the sorted header.
const pos = new Array(nCols);
for (let c = 0; c < nCols; c++) pos[seen[sortedNames[c]]] = c;
const EMPTY = new Array(nCols).fill("");

const lines = new Array(nRows + 1);
lines[0] = sortedNames.map(csvField).join(",");
for (let r = 0; r < nRows; r++) {
  const pairs = rowPairs[r];
  const arr = EMPTY.slice();
  for (let i = 0; i < pairs.length; i += 2) arr[pos[pairs[i]]] = pairs[i + 1];
  lines[r + 1] = arr.join(",");
}
const out = lines.join("\n") + "\n";

if (inName === null) {
  writeSync(1, out);
} else {
  const outPath = outDir + "/" + inName.slice(0, -3) + ".out";
  try {
    writeFileSync(outPath, out, { mode: 0o644 });
  } catch {
    mkdirSync(outDir, { recursive: true });
    writeFileSync(outPath, out, { mode: 0o644 });
  }
  chmodSync(outPath, 0o644);
}

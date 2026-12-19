import { LuxorSandbox } from "@luxorai/sandbox";

// Excel files are read inside a Luxor sandbox: a throwaway Linux machine with no internet,
// so an untrusted spreadsheet never touches the Dawat server. The script uses only Python's standard library.
const reader = String.raw`# Reads the first sheet of an .xlsx file and prints it as CSV. Standard library only, so it runs offline.
import csv, re, sys, zipfile
import xml.etree.ElementTree as ET

NS = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main",
      "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
      "p": "http://schemas.openxmlformats.org/package/2006/relationships"}
MAX_ROWS, MAX_COLS = 10000, 40

def text(node):
    return "".join(t.text or "" for t in node.iter("{%s}t" % NS["m"]))

def number(raw):
    try:
        value = float(raw)
    except ValueError:
        return raw
    if value.is_integer() and abs(value) < 1e16:
        return str(int(value))
    return raw

def column(ref):
    letters = re.match(r"[A-Z]+", ref or "")
    if not letters:
        return None
    n = 0
    for ch in letters.group(0):
        n = n * 26 + ord(ch) - 64
    return n - 1

def first_sheet(book):
    workbook = ET.fromstring(book.read("xl/workbook.xml"))
    sheet = workbook.find("m:sheets/m:sheet", NS)
    target = "worksheets/sheet1.xml"
    name = "Sheet1"
    if sheet is not None:
        name = sheet.get("name") or name
        rid = sheet.get("{%s}id" % NS["r"])
        try:
            rels = ET.fromstring(book.read("xl/_rels/workbook.xml.rels"))
            for rel in rels.findall("p:Relationship", NS):
                if rel.get("Id") == rid:
                    target = rel.get("Target").lstrip("/")
                    break
        except KeyError:
            pass
    path = target if target.startswith("xl/") else "xl/" + target
    return name, path

def main(path):
    with zipfile.ZipFile(path) as book:
        if sum(i.file_size for i in book.infolist()) > 60_000_000:
            raise SystemExit("too_big")
        shared = []
        if "xl/sharedStrings.xml" in book.namelist():
            for item in ET.fromstring(book.read("xl/sharedStrings.xml")).findall("m:si", NS):
                shared.append(text(item))
        name, sheet_path = first_sheet(book)
        rows = []
        for row in ET.fromstring(book.read(sheet_path)).iter("{%s}row" % NS["m"]):
            if len(rows) >= MAX_ROWS:
                break
            cells = {}
            for i, cell in enumerate(row.findall("m:c", NS)):
                col = column(cell.get("r"))
                col = i if col is None else col
                if col >= MAX_COLS:
                    continue
                kind = cell.get("t")
                value = cell.find("m:v", NS)
                raw = value.text if value is not None and value.text else ""
                if kind == "s":
                    out = shared[int(raw)] if raw.isdigit() and int(raw) < len(shared) else ""
                elif kind == "inlineStr":
                    node = cell.find("m:is", NS)
                    out = text(node) if node is not None else ""
                elif kind == "b":
                    out = "TRUE" if raw == "1" else "FALSE"
                elif kind in ("str", "e"):
                    out = raw
                else:
                    out = number(raw)
                cells[col] = out.strip()
            if any(cells.values()):
                width = max(cells) + 1
                rows.append([cells.get(c, "") for c in range(width)])
    sys.stderr.write("sheet:%s\n" % name)
    writer = csv.writer(sys.stdout, lineterminator="\n")
    writer.writerows(rows)

if __name__ == "__main__":
    main(sys.argv[1])
`;

export const luxorAvailable = () => /^(lx_|tk_)/.test((process.env.LUXOR_API_KEY || process.env.LUXOR_AUTH_TOKEN || "").trim());

export type SheetResult = { csv: string; sheet: string; rows: number; sandbox: string; ms: number; provider: "Luxor Sandbox" };

export async function sheetToCsv(bytes: Uint8Array, signal?: AbortSignal): Promise<SheetResult> {
  const start = performance.now();
  const client = new LuxorSandbox({ warningHandler: null });
  const session = await client.create({ cpuCores: 1, memoryMb: 1024, allowOutbound: false, allowInbound: false, maxDurationMs: 5 * 60_000, tags: ["dawat-sheet"] });
  try {
    await session.writeFile("/tmp/guests.xlsx", bytes);
    await session.writeFile("/tmp/read_sheet.py", reader);
    const result = await session.exec(["python3", "/tmp/read_sheet.py", "/tmp/guests.xlsx"], { timeoutMs: 30_000, maxOutputBytes: 3_000_000, signal });
    const out = new TextDecoder().decode(result.stdout);
    const err = new TextDecoder().decode(result.stderr);
    if (result.exitCode !== 0) throw Error(/too_big/.test(err) ? "sheet_too_big" : "sheet_unreadable");
    const csv = out.trim();
    return {
      csv, sheet: (err.match(/^sheet:(.*)$/m)?.[1] ?? "").trim().slice(0, 80),
      rows: csv ? csv.split("\n").length : 0, sandbox: session.id,
      ms: Math.max(1, Math.round(performance.now() - start)), provider: "Luxor Sandbox",
    };
  } finally {
    await session.close().catch(() => {});
  }
}

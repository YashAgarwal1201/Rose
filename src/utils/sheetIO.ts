// Serialization & import/export helpers for Univer Core spreadsheets.
// Reuses Rose's existing `papaparse` dependency (zero extra packages).
import Papa from "papaparse";

export interface UniverWorkbookSnapshot {
  id?: string;
  name?: string;
  sheetOrder?: string[];
  sheets?: Record<
    string,
    {
      id?: string;
      name?: string;
      rowCount?: number;
      columnCount?: number;
      cellData?: Record<number, Record<number, { v?: unknown; f?: string; s?: unknown }>>;
    }
  >;
}

export interface UniverApiLike {
  getActiveWorkbook: () => {
    save: () => UniverWorkbookSnapshot;
    getActiveSheet: () => {
      getSheetId: () => string;
      getSheetName: () => string;
    } | null;
  } | null;
  createWorkbook: (data: unknown) => unknown;
}

export function createEmptyWorkbookSnapshot(title: string): UniverWorkbookSnapshot {
  const sheetId = "sheet-1";
  return {
    id: `sheet-${crypto.randomUUID()}`,
    name: title,
    sheetOrder: [sheetId],
    sheets: {
      [sheetId]: {
        id: sheetId,
        name: "Sheet1",
        rowCount: 100,
        columnCount: 26,
        cellData: {},
      },
    },
  };
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/** Exports the active worksheet's populated cells to a downloadable `.csv` file. */
export function exportActiveSheetToCsv(univerAPI: UniverApiLike): {
  filename: string;
  rows: number;
} {
  const workbook = univerAPI.getActiveWorkbook();
  if (!workbook) throw new Error("No active workbook found.");

  const snapshot = workbook.save();
  const activeSheet = workbook.getActiveSheet();
  const sheetId =
    activeSheet?.getSheetId() ?? snapshot.sheetOrder?.[0] ?? Object.keys(snapshot.sheets ?? {})[0];
  const sheet = sheetId ? snapshot.sheets?.[sheetId] : undefined;
  if (!sheet) throw new Error("No active sheet found.");

  const cellData = sheet.cellData ?? {};
  const rowIndices = Object.keys(cellData)
    .map(Number)
    .filter((n) => !Number.isNaN(n));
  const maxRow = rowIndices.length ? Math.max(...rowIndices) : -1;

  let maxCol = -1;
  for (const r of rowIndices) {
    const colIndices = Object.keys(cellData[r] ?? {})
      .map(Number)
      .filter((n) => !Number.isNaN(n));
    if (colIndices.length) {
      maxCol = Math.max(maxCol, ...colIndices);
    }
  }

  const rows: string[][] = [];
  for (let r = 0; r <= maxRow; r++) {
    const rowArr: string[] = [];
    for (let c = 0; c <= maxCol; c++) {
      const val = cellData[r]?.[c]?.v;
      rowArr.push(val == null ? "" : String(val));
    }
    rows.push(rowArr);
  }

  const csv = Papa.unparse(rows);
  const safeName = (sheet.name || "sheet").toLowerCase().replace(/[^a-z0-9-_]+/g, "-");
  const filename = `${safeName}.csv`;
  triggerDownload(new Blob([csv], { type: "text/csv;charset=utf-8;" }), filename);
  return { filename, rows: rows.length };
}

/** Parses a CSV file and loads it into a new workbook inside Univer. */
export async function importCsvFile(
  file: File,
  univerAPI: UniverApiLike,
): Promise<{ name: string; rows: number; snapshot: UniverWorkbookSnapshot }> {
  const text = await file.text();
  const parsed = Papa.parse<string[]>(text, { skipEmptyLines: false });
  if (parsed.errors.length > 0 && parsed.data.length === 0) {
    throw new Error(parsed.errors[0]?.message ?? "Failed to parse CSV.");
  }

  const cellData: Record<number, Record<number, { v: string | number }>> = {};
  let maxCols = 0;

  parsed.data.forEach((row, r) => {
    if (!row || row.length === 0) return;
    cellData[r] = {};
    maxCols = Math.max(maxCols, row.length);
    row.forEach((raw, c) => {
      const trimmed = raw.trim();
      if (trimmed === "") return;
      const num = Number(trimmed);
      cellData[r]![c] = { v: !Number.isNaN(num) && /^-?\d+(\.\d+)?$/.test(trimmed) ? num : raw };
    });
  });

  const baseName = file.name.replace(/\.csv$/i, "") || "Imported Sheet";
  const sheetId = `sheet-${Date.now()}`;
  const snapshot: UniverWorkbookSnapshot = {
    id: `workbook-${Date.now()}`,
    name: baseName,
    sheetOrder: [sheetId],
    sheets: {
      [sheetId]: {
        id: sheetId,
        name: baseName.slice(0, 30),
        rowCount: Math.max(100, parsed.data.length + 20),
        columnCount: Math.max(26, maxCols + 4),
        cellData,
      },
    },
  };

  univerAPI.createWorkbook(snapshot);
  return { name: baseName, rows: parsed.data.length, snapshot };
}

/** Exports the entire workbook snapshot (multi-sheet, formulas, styles) as JSON. */
export function exportWorkbookToJson(
  univerAPI: UniverApiLike,
  fallbackTitle = "workbook",
): {
  filename: string;
} {
  const workbook = univerAPI.getActiveWorkbook();
  if (!workbook) throw new Error("No active workbook found.");

  const snapshot = workbook.save();
  const safeName = (fallbackTitle || snapshot.name || "workbook")
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-");
  const filename = `${safeName}.rose-sheet.json`;
  const json = JSON.stringify(snapshot, null, 2);
  triggerDownload(new Blob([json], { type: "application/json;charset=utf-8;" }), filename);
  return { filename };
}

/** Loads a `.rose-sheet.json` snapshot back into Univer. */
export async function importJsonSnapshotFile(
  file: File,
  univerAPI: UniverApiLike,
): Promise<{ name: string; snapshot: UniverWorkbookSnapshot }> {
  const text = await file.text();
  const snapshot = JSON.parse(text) as UniverWorkbookSnapshot;
  if (!snapshot || typeof snapshot !== "object" || !snapshot.sheets) {
    throw new Error("Invalid workbook snapshot JSON.");
  }

  const nextSnapshot: UniverWorkbookSnapshot = {
    ...snapshot,
    id: `workbook-${Date.now()}`,
  };
  univerAPI.createWorkbook(nextSnapshot);
  return { name: snapshot.name || file.name, snapshot: nextSnapshot };
}

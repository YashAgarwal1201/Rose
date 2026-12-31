// Shared sample dataset so both spreadsheet engines can be compared fairly.
export interface SampleExpenseRow {
  category: string;
  item: string;
  budget: number;
  actual: number;
  notes: string;
}

export const SAMPLE_ROWS: SampleExpenseRow[] = [
  { category: "Housing", item: "Rent", budget: 1200, actual: 1200, notes: "Fixed" },
  { category: "Food", item: "Groceries", budget: 400, actual: 365, notes: "Weekly runs" },
  { category: "Food", item: "Dining Out", budget: 150, actual: 190, notes: "Weekend dinner" },
  { category: "Transport", item: "Fuel / Transit", budget: 120, actual: 105, notes: "Metro pass" },
  {
    category: "Utilities",
    item: "Electricity & Wi-Fi",
    budget: 140,
    actual: 132,
    notes: "Auto-pay",
  },
];

export const SAMPLE_HEADERS = ["Category", "Item", "Budget", "Actual", "Difference", "Notes"];

/** Converts the shared sample data into FortuneSheet's Sheet[] format. */
export function buildFortuneSheetData() {
  const celldata: Array<{
    r: number;
    c: number;
    v: { v?: string | number; f?: string; m?: string; bl?: number };
  }> = [];

  // Header row
  SAMPLE_HEADERS.forEach((h, c) => {
    celldata.push({ r: 0, c, v: { v: h, m: h, bl: 1 } });
  });

  // Data rows
  SAMPLE_ROWS.forEach((row, idx) => {
    const r = idx + 1;
    const excelRow = r + 1;
    celldata.push({ r, c: 0, v: { v: row.category, m: row.category } });
    celldata.push({ r, c: 1, v: { v: row.item, m: row.item } });
    celldata.push({ r, c: 2, v: { v: row.budget, m: String(row.budget) } });
    celldata.push({ r, c: 3, v: { v: row.actual, m: String(row.actual) } });
    const diff = row.budget - row.actual;
    celldata.push({
      r,
      c: 4,
      v: { f: `=C${excelRow}-D${excelRow}`, v: diff, m: String(diff) },
    });
    celldata.push({ r, c: 5, v: { v: row.notes, m: row.notes } });
  });

  // Total row
  const totalBudget = SAMPLE_ROWS.reduce((sum, r) => sum + r.budget, 0);
  const totalActual = SAMPLE_ROWS.reduce((sum, r) => sum + r.actual, 0);
  const totalDiff = totalBudget - totalActual;
  const totalRowIdx = SAMPLE_ROWS.length + 1;
  const lastDataExcelRow = SAMPLE_ROWS.length + 1;
  celldata.push({ r: totalRowIdx, c: 1, v: { v: "Total", m: "Total", bl: 1 } });
  celldata.push({
    r: totalRowIdx,
    c: 2,
    v: { f: `=SUM(C2:C${lastDataExcelRow})`, v: totalBudget, m: String(totalBudget), bl: 1 },
  });
  celldata.push({
    r: totalRowIdx,
    c: 3,
    v: { f: `=SUM(D2:D${lastDataExcelRow})`, v: totalActual, m: String(totalActual), bl: 1 },
  });
  celldata.push({
    r: totalRowIdx,
    c: 4,
    v: { f: `=SUM(E2:E${lastDataExcelRow})`, v: totalDiff, m: String(totalDiff), bl: 1 },
  });

  return [
    {
      name: "Budget",
      celldata,
      row: 30,
      column: 12,
    },
    {
      name: "Notes",
      celldata: [{ r: 0, c: 0, v: { v: "Scratchpad sheet", m: "Scratchpad sheet", bl: 1 } }],
      row: 20,
      column: 10,
    },
  ];
}

/** Converts the shared sample data into Jspreadsheet CE's 2D array format. */
export function buildJspreadsheetData(): (string | number)[][] {
  const rows: (string | number)[][] = SAMPLE_ROWS.map((row, idx) => {
    const excelRow = idx + 1;
    return [
      row.category,
      row.item,
      row.budget,
      row.actual,
      `=C${excelRow}-D${excelRow}`,
      row.notes,
    ];
  });

  const lastRow = SAMPLE_ROWS.length;
  rows.push([
    "",
    "Total",
    `=SUM(C1:C${lastRow})`,
    `=SUM(D1:D${lastRow})`,
    `=SUM(E1:E${lastRow})`,
    "",
  ]);
  return rows;
}

/** Converts the shared sample data into Univer's IWorkbookData snapshot format. */
export function buildUniverWorkbookData() {
  const cellData: Record<
    number,
    Record<number, { v?: string | number; f?: string; s?: { bl: number } }>
  > = {};

  // Header row
  cellData[0] = {};
  SAMPLE_HEADERS.forEach((h, c) => {
    cellData[0]![c] = { v: h, s: { bl: 1 } };
  });

  // Data rows
  SAMPLE_ROWS.forEach((row, idx) => {
    const r = idx + 1;
    const excelRow = r + 1;
    cellData[r] = {
      0: { v: row.category },
      1: { v: row.item },
      2: { v: row.budget },
      3: { v: row.actual },
      4: { f: `=C${excelRow}-D${excelRow}`, v: row.budget - row.actual },
      5: { v: row.notes },
    };
  });

  // Total row
  const totalBudget = SAMPLE_ROWS.reduce((sum, r) => sum + r.budget, 0);
  const totalActual = SAMPLE_ROWS.reduce((sum, r) => sum + r.actual, 0);
  const totalDiff = totalBudget - totalActual;
  const totalRowIdx = SAMPLE_ROWS.length + 1;
  const lastDataExcelRow = SAMPLE_ROWS.length + 1;

  cellData[totalRowIdx] = {
    1: { v: "Total", s: { bl: 1 } },
    2: { f: `=SUM(C2:C${lastDataExcelRow})`, v: totalBudget, s: { bl: 1 } },
    3: { f: `=SUM(D2:D${lastDataExcelRow})`, v: totalActual, s: { bl: 1 } },
    4: { f: `=SUM(E2:E${lastDataExcelRow})`, v: totalDiff, s: { bl: 1 } },
  };

  return {
    id: "rose-poc-workbook",
    name: "Rose Budget POC",
    sheetOrder: ["sheet-budget", "sheet-notes"],
    sheets: {
      "sheet-budget": {
        id: "sheet-budget",
        name: "Budget",
        rowCount: 40,
        columnCount: 16,
        cellData,
      },
      "sheet-notes": {
        id: "sheet-notes",
        name: "Notes",
        rowCount: 25,
        columnCount: 10,
        cellData: {
          0: { 0: { v: "Scratchpad sheet", s: { bl: 1 } } },
        },
      },
    },
  };
}

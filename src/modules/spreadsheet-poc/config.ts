// Feature flags for the Spreadsheet POC.
// To turn off the entire POC safely without touching the rest of the app,
// set SPREADSHEET_POC_ENABLED to false (or set VITE_ENABLE_SPREADSHEET_POC=false in .env).
export const SPREADSHEET_POC_ENABLED =
  import.meta.env.VITE_ENABLE_SPREADSHEET_POC !== "false";

// Toggle individual engines independently to evaluate or disable either one.
// FortuneSheet and Jspreadsheet CE are kept in the repo for reference, but disabled
// so they are never loaded or mounted at runtime.
export const ENABLE_FORTUNE_SHEET = false;
export const ENABLE_JSPREADSHEET = false;
export const ENABLE_UNIVER = true;


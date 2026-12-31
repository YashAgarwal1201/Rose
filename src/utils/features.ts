// Feature flags for optional / modular Rose workspaces.
// Setting VITE_ENABLE_SHEETS=false in .env completely disables the Sheets routes
// and navigation entry without affecting the rest of Rose.
export const SHEETS_ENABLED = import.meta.env.VITE_ENABLE_SHEETS !== "false";


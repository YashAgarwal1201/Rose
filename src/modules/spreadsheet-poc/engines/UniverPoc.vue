<script setup lang="ts">
// Isolated Univer (Apache 2.0 open-source core) adapter.
// No license key or trial required for core Sheets editing, formulas, sorting,
// filtering, multi-sheets, and built-in dark mode / custom theming.
// To remove Univer completely: delete this file and uninstall
// @univerjs/presets and @univerjs/preset-sheets-core.
import { onBeforeUnmount, onMounted, ref } from "vue";
import { UniverSheetsCorePreset } from "@univerjs/preset-sheets-core";
import UniverPresetSheetsCoreEnUS from "@univerjs/preset-sheets-core/locales/en-US";
import {
  createUniver,
  defaultTheme,
  LocaleType,
  mergeLocales,
  type Theme,
} from "@univerjs/presets";
import "@univerjs/preset-sheets-core/lib/index.css";
import { Download, FileJson, Upload } from "@lucide/vue";
import { useToast } from "@/composables/ui/useToast";
import { buildUniverWorkbookData } from "../sampleData";
import {
  exportActiveSheetToCsv,
  exportWorkbookToJson,
  importCsvFile,
  importJsonSnapshotFile,
} from "../utils/univerIO";

const { showToast } = useToast();

const containerRef = ref<HTMLDivElement | null>(null);
const csvInputRef = ref<HTMLInputElement | null>(null);
const jsonInputRef = ref<HTMLInputElement | null>(null);

let disposeUniver: (() => void) | null = null;
let darkModeObserver: MutationObserver | null = null;
let univerApiRef: {
  getActiveWorkbook: () => {
    save: () => Record<string, unknown>;
    getActiveSheet: () => { getSheetId: () => string; getSheetName: () => string } | null;
  } | null;
  createWorkbook: (data: unknown) => unknown;
} | null = null;

// Rose M3 palette mapped deeply onto Univer's theme tokens (primary + warm plum grays + semantics)
const roseUniverTheme: Theme = {
  ...defaultTheme,
  primary: {
    ...defaultTheme.primary,
    50: "#fdf2f4",
    100: "#f9dce2",
    200: "#f2bac6",
    300: "#e88da1",
    400: "#e8748d",
    500: "#d45572",
    600: "#b3405a",
    700: "#96324a",
    800: "#78263b",
    900: "#4a0f1f",
  },
  gray: {
    ...defaultTheme.gray,
    0: "#ffffff",
    50: "#fdf9fa", // --rose-surface-elevated (light)
    100: "#f0e4e7", // --rose-surface-alt (light)
    200: "#e0cdd2", // --rose-border (light)
    300: "#b8a1a6", // --rose-text-muted (dark)
    400: "#6e585c", // --rose-text-muted (light)
    500: "#543e44",
    600: "#3d2b2f", // --rose-border (dark)
    700: "#2e2226", // --rose-surface-alt (dark)
    800: "#231a1d", // --rose-surface (dark)
    900: "#171113", // --rose-bg (dark)
    1000: "#0f0a0c",
  },
  green: {
    ...defaultTheme.green,
    500: "#3e7a52",
    600: "#527a59",
  },
  red: {
    ...defaultTheme.red,
    500: "#ba1a1a",
  },
  yellow: {
    ...defaultTheme.yellow,
    500: "#9a6b14",
  },
  blue: {
    ...defaultTheme.blue,
    500: "#2e6d99",
  },
};

function isRoseDarkMode(): boolean {
  return document.documentElement.classList.contains("dark");
}

function isMobileViewport(): boolean {
  return window.innerWidth < 768;
}

function handleExportCsv() {
  if (!univerApiRef) return;
  try {
    const { filename, rows } = exportActiveSheetToCsv(univerApiRef as never);
    showToast(`Exported ${rows} rows to ${filename}`, "success");
  } catch (err) {
    showToast(err instanceof Error ? err.message : "CSV export failed", "error");
  }
}

function handleExportJson() {
  if (!univerApiRef) return;
  try {
    const { filename } = exportWorkbookToJson(univerApiRef as never);
    showToast(`Saved snapshot to ${filename}`, "success");
  } catch (err) {
    showToast(err instanceof Error ? err.message : "Snapshot export failed", "error");
  }
}

async function handleCsvSelected(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = "";
  if (!file || !univerApiRef) return;

  try {
    const { name, rows } = await importCsvFile(file, univerApiRef as never);
    showToast(`Imported ${name} (${rows} rows)`, "success");
  } catch (err) {
    showToast(err instanceof Error ? err.message : "CSV import failed", "error");
  }
}

async function handleJsonSelected(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = "";
  if (!file || !univerApiRef) return;

  try {
    const { name } = await importJsonSnapshotFile(file, univerApiRef as never);
    showToast(`Loaded workbook "${name}"`, "success");
  } catch (err) {
    showToast(err instanceof Error ? err.message : "Snapshot import failed", "error");
  }
}

onMounted(() => {
  if (!containerRef.value) return;

  const isMobile = isMobileViewport();

  const { univer, univerAPI } = createUniver({
    locale: LocaleType.EN_US,
    locales: {
      [LocaleType.EN_US]: mergeLocales(UniverPresetSheetsCoreEnUS),
    },
    theme: roseUniverTheme,
    darkMode: isRoseDarkMode(),
    presets: [
      UniverSheetsCorePreset({
        container: containerRef.value,
        header: true,
        // "collapsed" merges the Start/Formulas/View tab picker right into the single
        // toolbar row instead of stacking two separate ribbon rows above the grid.
        ribbonType: "collapsed",
        footer: {
          sheetBar: true,
          statisticBar: !isMobile,
          menus: true,
          zoomSlider: !isMobile,
        },
        toolbar: true,
        formulaBar: true,
        menu: {
          "base-ui.operation.toggle-shortcut-panel": { hidden: true },
        },
      }),
    ],
  });

  univerApiRef = univerAPI as unknown as typeof univerApiRef;
  univerAPI.createWorkbook(buildUniverWorkbookData() as never);

  // Sync Rose's light/dark toggle live into Univer's built-in theme engine
  darkModeObserver = new MutationObserver(() => {
    const api = univerAPI as unknown as { toggleDarkMode?: (isDark: boolean) => void };
    if (typeof api.toggleDarkMode === "function") {
      api.toggleDarkMode(isRoseDarkMode());
    }
  });
  darkModeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });

  disposeUniver = () => {
    univer.dispose();
  };
});

onBeforeUnmount(() => {
  darkModeObserver?.disconnect();
  darkModeObserver = null;
  disposeUniver?.();
  disposeUniver = null;
  univerApiRef = null;
});
</script>

<template>
  <div class="flex h-full min-h-0 flex-col">
    <!-- Teleport compact Import/Export pill buttons straight into the shared M3 header
         so they add zero extra vertical rows (matching Rose Docs layout). -->
    <Teleport to="#spreadsheet-poc-header-actions" defer>
      <div class="flex items-center gap-1">
        <button
          type="button"
          title="Import CSV"
          aria-label="Import CSV"
          class="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-rose-border bg-rose-surface px-2.5 text-xs font-medium text-rose-text transition-colors hover:bg-rose-surface-alt"
          @click="csvInputRef?.click()"
        >
          <Upload class="h-3.5 w-3.5 text-rose-primary" />
          <span class="hidden lg:inline">Import</span>
        </button>
        <button
          type="button"
          title="Export CSV"
          aria-label="Export CSV"
          class="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-rose-border bg-rose-surface px-2.5 text-xs font-medium text-rose-text transition-colors hover:bg-rose-surface-alt"
          @click="handleExportCsv"
        >
          <Download class="h-3.5 w-3.5 text-rose-primary" />
          <span class="hidden lg:inline">CSV</span>
        </button>
        <button
          type="button"
          title="Save Workbook Snapshot (.json)"
          aria-label="Save Workbook Snapshot"
          class="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-rose-border bg-rose-surface px-2.5 text-xs font-medium text-rose-text transition-colors hover:bg-rose-surface-alt"
          @click="handleExportJson"
        >
          <FileJson class="h-3.5 w-3.5 text-rose-primary" />
          <span class="hidden lg:inline">Save</span>
        </button>
        <button
          type="button"
          title="Load Workbook Snapshot (.json)"
          aria-label="Load Workbook Snapshot"
          class="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-rose-border bg-rose-surface px-2.5 text-xs font-medium text-rose-text transition-colors hover:bg-rose-surface-alt"
          @click="jsonInputRef?.click()"
        >
          <Upload class="h-3.5 w-3.5 text-rose-primary" />
          <span class="hidden lg:inline">Load</span>
        </button>
      </div>
    </Teleport>

    <!-- Hidden file inputs -->
    <input
      ref="csvInputRef"
      type="file"
      accept=".csv,text/csv"
      class="hidden"
      @change="handleCsvSelected"
    />
    <input
      ref="jsonInputRef"
      type="file"
      accept=".json,application/json"
      class="hidden"
      @change="handleJsonSelected"
    />

    <!-- Univer Container -->
    <div
      class="rose-univer-shell min-h-0 flex-1 overflow-hidden rounded-xl border border-rose-border bg-rose-surface sm:rounded-2xl"
    >
      <div ref="containerRef" class="h-full w-full" />
    </div>
  </div>
</template>

<style scoped>
.rose-univer-shell {
  font-family: var(--font-content);
  touch-action: pan-x pan-y;
}

.rose-univer-shell :deep(*) {
  font-family: var(--font-content);
}

.rose-univer-shell :deep([data-u-comp="headerbar"]) {
  background-color: var(--rose-surface-elevated);
  border-bottom: 1px solid var(--rose-border);
}

.rose-univer-shell :deep([data-u-comp="formula-bar"]) {
  background-color: var(--rose-surface);
  border-bottom: 1px solid var(--rose-border);
}

@media (max-width: 767px) {
  .rose-univer-shell :deep([data-u-comp="headerbar"]),
  .rose-univer-shell :deep([data-u-comp="ribbon-toolbar"]) {
    overflow-x: auto;
    scrollbar-width: none;
    -webkit-overflow-scrolling: touch;
  }

  .rose-univer-shell :deep([data-u-comp="headerbar"]::-webkit-scrollbar),
  .rose-univer-shell :deep([data-u-comp="ribbon-toolbar"]::-webkit-scrollbar) {
    display: none;
  }

  .rose-univer-shell :deep(footer) {
    overflow-x: auto;
    scrollbar-width: none;
  }
}
</style>

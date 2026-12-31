<script setup lang="ts">
// Isolated Univer (Apache 2.0 open-source core) spreadsheet editor component.
// Handles Rose M3 theming, live dark-mode sync, responsive ribbon/footer layout,
// and snapshot / CSV serialization via src/utils/sheetIO.ts.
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
import {
  createEmptyWorkbookSnapshot,
  exportActiveSheetToCsv,
  exportWorkbookToJson,
  importCsvFile,
  importJsonSnapshotFile,
  type UniverApiLike,
} from "@/utils/sheetIO";

const props = defineProps<{
  title: string;
  initialSnapshot?: Record<string, unknown> | null;
}>();

const emit = defineEmits<{
  change: [snapshot: Record<string, unknown>];
}>();

const containerRef = ref<HTMLDivElement | null>(null);

let disposeUniver: (() => void) | null = null;
let darkModeObserver: MutationObserver | null = null;
let commandDisposable: { dispose: () => void } | null = null;
let univerApiRef: UniverApiLike | null = null;
let changeTimer: ReturnType<typeof setTimeout> | null = null;

// Rose M3 palette mapped onto Univer's theme tokens (primary + warm plum grays + semantics)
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
    50: "#fdf9fa",
    100: "#f0e4e7",
    200: "#e0cdd2",
    300: "#b8a1a6",
    400: "#6e585c",
    500: "#543e44",
    600: "#3d2b2f",
    700: "#2e2226",
    800: "#231a1d",
    900: "#171113",
    1000: "#0f0a0c",
  },
  green: { ...defaultTheme.green, 500: "#3e7a52", 600: "#527a59" },
  red: { ...defaultTheme.red, 500: "#ba1a1a" },
  yellow: { ...defaultTheme.yellow, 500: "#9a6b14" },
  blue: { ...defaultTheme.blue, 500: "#2e6d99" },
};

function isRoseDarkMode(): boolean {
  return document.documentElement.classList.contains("dark");
}

function saveSnapshot(): Record<string, unknown> | null {
  const wb = univerApiRef?.getActiveWorkbook();
  if (!wb) return null;
  return wb.save() as Record<string, unknown>;
}

/** Commits any in-progress cell editor before taking a snapshot so edits are never lost. */
async function flushAndSaveSnapshot(): Promise<Record<string, unknown> | null> {
  const wb = univerApiRef?.getActiveWorkbook() as
    | (ReturnType<UniverApiLike["getActiveWorkbook"]> & {
        endEditingAsync?: (save?: boolean) => Promise<boolean>;
      })
    | null;
  if (!wb) return null;
  if (typeof wb.endEditingAsync === "function") {
    try {
      await wb.endEditingAsync(true);
    } catch {
      // Safe to continue if no cell is actively being edited
    }
  }
  return wb.save() as Record<string, unknown>;
}

function scheduleChangeEmit() {
  if (changeTimer) clearTimeout(changeTimer);
  changeTimer = setTimeout(() => {
    changeTimer = null;
    const snapshot = saveSnapshot();
    if (snapshot) emit("change", snapshot);
  }, 500);
}

function exportCsv() {
  if (!univerApiRef) throw new Error("Spreadsheet is still loading.");
  return exportActiveSheetToCsv(univerApiRef);
}

function exportJson() {
  if (!univerApiRef) throw new Error("Spreadsheet is still loading.");
  return exportWorkbookToJson(univerApiRef, props.title);
}

async function importCsv(file: File) {
  if (!univerApiRef) throw new Error("Spreadsheet is still loading.");
  const result = await importCsvFile(file, univerApiRef);
  emit("change", result.snapshot as Record<string, unknown>);
  return result;
}

async function importJson(file: File) {
  if (!univerApiRef) throw new Error("Spreadsheet is still loading.");
  const result = await importJsonSnapshotFile(file, univerApiRef);
  emit("change", result.snapshot as Record<string, unknown>);
  return result;
}

defineExpose({
  saveSnapshot,
  flushAndSaveSnapshot,
  exportCsv,
  exportJson,
  importCsv,
  importJson,
});

onMounted(() => {
  if (!containerRef.value) return;

  const isMobile = window.innerWidth < 768;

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

  univerApiRef = univerAPI as unknown as UniverApiLike;

  const snapshot =
    props.initialSnapshot && typeof props.initialSnapshot === "object"
      ? props.initialSnapshot
      : createEmptyWorkbookSnapshot(props.title);
  univerAPI.createWorkbook(snapshot as never);

  // Listen for mutation commands via Univer's Facade Event API so edits auto-save cleanly to Dexie.
  // (FUniver exposes `addEvent(Event.CommandExecuted, ...)`, NOT `onCommandExecuted`.)
  const apiWithEvents = univerAPI as unknown as {
    Event?: { CommandExecuted?: string };
    addEvent?: (
      eventName: string,
      cb: (event: { type?: number; id?: string }) => void,
    ) => { dispose: () => void };
  };
  if (apiWithEvents.Event?.CommandExecuted && typeof apiWithEvents.addEvent === "function") {
    commandDisposable = apiWithEvents.addEvent(apiWithEvents.Event.CommandExecuted, (event) => {
      // CommandType.MUTATION === 2 in Univer
      if (event?.type === 2) {
        scheduleChangeEmit();
      }
    });
  }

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
  // Flush any pending debounced autosave before disposing Univer so last edits aren't lost
  if (changeTimer) {
    clearTimeout(changeTimer);
    changeTimer = null;
    const finalSnapshot = saveSnapshot();
    if (finalSnapshot) emit("change", finalSnapshot);
  }
  commandDisposable?.dispose();
  commandDisposable = null;
  darkModeObserver?.disconnect();
  darkModeObserver = null;
  disposeUniver?.();
  disposeUniver = null;
  univerApiRef = null;
});
</script>

<template>
  <div
    class="rose-univer-shell h-full w-full overflow-hidden rounded-xl border border-rose-border bg-rose-surface sm:rounded-2xl"
  >
    <div ref="containerRef" class="h-full w-full" />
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


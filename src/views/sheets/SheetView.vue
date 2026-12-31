<!-- src/views/sheets/SheetView.vue -->
<script setup lang="ts">
import { defineAsyncComponent, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import {
  ArrowLeftIcon,
  DownloadIcon,
  FileJsonIcon,
  Loader2Icon,
  MoreVerticalIcon,
  PencilIcon,
  SaveIcon,
  UploadIcon,
} from "@lucide/vue";
import { onClickOutside } from "@vueuse/core";
import { useSheetsStore } from "@/stores/sheets";
import { useToast } from "@/composables/ui/useToast";
import { useKeyboardShortcuts } from "@/composables/app/useKeyboardShortcuts";
import { formatRelativeTime } from "@/utils/formatRelativeTime";
import { getErrorMessage } from "@/utils/error";

const UniverSheetEditor = defineAsyncComponent(
  () => import("@/components/sheets/UniverSheetEditor.vue"),
);

const route = useRoute();
const router = useRouter();
const sheetsStore = useSheetsStore();
const { showToast } = useToast();

const editorRef = ref<{
  saveSnapshot: () => Record<string, unknown> | null;
  flushAndSaveSnapshot: () => Promise<Record<string, unknown> | null>;
  exportCsv: () => { filename: string; rows: number };
  exportJson: () => { filename: string };
  importCsv: (file: File) => Promise<{ name: string; rows: number }>;
  importJson: (file: File) => Promise<{ name: string }>;
} | null>(null);

const csvInputRef = ref<HTMLInputElement | null>(null);
const jsonInputRef = ref<HTMLInputElement | null>(null);
const menuRef = ref<HTMLElement | null>(null);

const sheetId = ref<string>(String(route.params.id ?? ""));
const title = ref("");
const renameValue = ref("");
const isRenaming = ref(false);
const updatedAt = ref<number | null>(null);
const initialSnapshot = ref<Record<string, unknown> | null>(null);
const isLoaded = ref(false);
const saveStatus = ref<"saved" | "saving" | "error">("saved");
const loadError = ref<string | null>(null);
const isMenuOpen = ref(false);

onClickOutside(menuRef, () => {
  isMenuOpen.value = false;
});

const vFocus = {
  mounted: (el: HTMLElement) => el.focus(),
};

async function loadSheet(id: string) {
  isLoaded.value = false;
  loadError.value = null;
  try {
    await sheetsStore.loadSheets();
    const record = await sheetsStore.getSheet(id);
    if (!record) {
      loadError.value = "Spreadsheet not found.";
      return;
    }
    sheetId.value = record.id;
    title.value = record.title;
    updatedAt.value = record.updatedAt;
    initialSnapshot.value = record.snapshotJSON;
    await sheetsStore.touchSheet(record.id);
    document.title = `${record.title} · Rose`;
    isLoaded.value = true;
  } catch (error: unknown) {
    loadError.value = getErrorMessage(error);
  }
}

function startRename() {
  renameValue.value = title.value;
  isRenaming.value = true;
}

function cancelRename() {
  isRenaming.value = false;
  renameValue.value = title.value;
}

async function confirmRename() {
  if (!isRenaming.value || !sheetId.value) return;
  const trimmed = renameValue.value.trim() || "Untitled sheet";
  isRenaming.value = false;
  if (trimmed === title.value) return;

  try {
    saveStatus.value = "saving";
    await sheetsStore.updateSheet(sheetId.value, { title: trimmed });
    title.value = trimmed;
    updatedAt.value = Date.now();
    document.title = `${trimmed} · Rose`;
    saveStatus.value = "saved";
  } catch (error: unknown) {
    saveStatus.value = "error";
    showToast(getErrorMessage(error), "error");
  }
}

async function handleSnapshotChange(snapshot: Record<string, unknown>) {
  if (!sheetId.value) return;
  try {
    saveStatus.value = "saving";
    await sheetsStore.updateSheet(sheetId.value, { snapshotJSON: snapshot });
    updatedAt.value = Date.now();
    saveStatus.value = "saved";
  } catch (error: unknown) {
    saveStatus.value = "error";
    showToast(getErrorMessage(error), "error");
  }
}

async function handleManualSave() {
  isMenuOpen.value = false;
  if (!editorRef.value) return;
  try {
    saveStatus.value = "saving";
    // Commit any active in-cell edit before taking the snapshot
    const snapshot = await editorRef.value.flushAndSaveSnapshot();
    if (!snapshot) {
      saveStatus.value = "saved";
      return;
    }
    await handleSnapshotChange(snapshot);
    showToast("Sheet saved", "success");
  } catch (error: unknown) {
    saveStatus.value = "error";
    showToast(getErrorMessage(error), "error");
  }
}

function handleExportCsv() {
  isMenuOpen.value = false;
  try {
    const { filename, rows } = editorRef.value!.exportCsv();
    showToast(`Exported ${rows} rows to ${filename}`, "success");
  } catch (error: unknown) {
    showToast(getErrorMessage(error), "error");
  }
}

function handleExportJson() {
  isMenuOpen.value = false;
  try {
    const { filename } = editorRef.value!.exportJson();
    showToast(`Saved snapshot to ${filename}`, "success");
  } catch (error: unknown) {
    showToast(getErrorMessage(error), "error");
  }
}

function triggerImportCsv() {
  isMenuOpen.value = false;
  csvInputRef.value?.click();
}

function triggerImportJson() {
  isMenuOpen.value = false;
  jsonInputRef.value?.click();
}

async function handleCsvSelected(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = "";
  if (!file || !editorRef.value) return;
  try {
    const { name, rows } = await editorRef.value.importCsv(file);
    showToast(`Imported ${name} (${rows} rows)`, "success");
  } catch (error: unknown) {
    showToast(getErrorMessage(error), "error");
  }
}

async function handleJsonSelected(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = "";
  if (!file || !editorRef.value) return;
  try {
    const { name } = await editorRef.value.importJson(file);
    showToast(`Loaded "${name}"`, "success");
  } catch (error: unknown) {
    showToast(getErrorMessage(error), "error");
  }
}

onMounted(() => {
  loadSheet(String(route.params.id ?? ""));
});

watch(
  () => route.params.id,
  (nextId) => {
    if (nextId && String(nextId) !== sheetId.value) {
      loadSheet(String(nextId));
    }
  },
);

useKeyboardShortcuts([
  {
    key: "s",
    ctrl: true,
    handler: () => {
      handleManualSave();
    },
  },
]);
</script>

<template>
  <div class="flex h-full min-h-0 flex-col bg-rose-bg text-rose-text">
    <!-- M3 Top App Bar matching Rose DocHeader.vue -->
    <header class="flex shrink-0 items-center gap-2 px-3 pt-3 pb-2 md:px-6 md:pt-4 md:pb-2">
      <!-- Borderless Back icon -->
      <button
        type="button"
        aria-label="Back to files"
        class="flex shrink-0 items-center gap-1.5 rounded-full p-1.5 text-sm text-rose-text-muted transition-colors hover:bg-rose-surface-overlay hover:text-rose-text"
        @click="router.push({ name: 'files-folder' })"
      >
        <ArrowLeftIcon class="h-4 w-4" />
      </button>

      <!-- Title & Inline Rename (matches DocHeader.vue) -->
      <div class="ml-1 flex min-w-0 flex-1 items-center gap-2">
        <input
          v-if="isRenaming"
          v-model="renameValue"
          v-focus
          type="text"
          aria-label="Spreadsheet title"
          class="min-w-0 flex-1 border-b-2 border-rose-primary bg-transparent text-base font-bold text-rose-text focus:outline-none sm:text-xl"
          @keyup.enter="confirmRename"
          @keyup.escape="cancelRename"
          @blur="confirmRename"
        />
        <template v-else>
          <h1 class="truncate text-base font-bold text-rose-text sm:text-xl">{{ title }}</h1>
          <button
            type="button"
            aria-label="Rename spreadsheet"
            class="shrink-0 rounded-full p-1.5 text-rose-text-muted transition-colors hover:bg-rose-surface-overlay hover:text-rose-primary active:bg-rose-surface-overlay"
            @click="startRename"
          >
            <PencilIcon class="h-4 w-4" />
          </button>
        </template>
      </div>

      <!-- Subtle saved timestamp with spinner while saving -->
      <span
        v-if="updatedAt || saveStatus === 'saving' || saveStatus === 'error'"
        class="hidden shrink-0 items-center gap-1.5 text-xs text-rose-text-muted sm:inline-flex"
      >
        <Loader2Icon
          v-if="saveStatus === 'saving'"
          class="h-3.5 w-3.5 animate-spin text-rose-primary"
        />
        {{
          saveStatus === "saving"
            ? "Saving…"
            : saveStatus === "error"
              ? "Save failed"
              : updatedAt
                ? `Saved ${formatRelativeTime(updatedAt)}`
                : "Saved"
        }}
      </span>

      <!-- Overflow Actions Menu (M3 elevated surface popover) -->
      <div ref="menuRef" class="relative shrink-0">
        <button
          type="button"
          aria-label="Spreadsheet actions"
          :aria-expanded="isMenuOpen"
          class="flex h-9 w-9 items-center justify-center rounded-full text-rose-text-muted transition-colors hover:bg-rose-surface-overlay hover:text-rose-text focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary"
          @click="isMenuOpen = !isMenuOpen"
        >
          <MoreVerticalIcon class="h-5 w-5" />
        </button>

        <Transition
          enter-active-class="transition duration-150 ease-[var(--ease-m3-emphasized-decel)] motion-reduce:transition-none"
          enter-from-class="opacity-0 scale-95 -translate-y-1"
          enter-to-class="opacity-100 scale-100 translate-y-0"
          leave-active-class="transition duration-100 ease-[var(--ease-m3-emphasized-accel)] motion-reduce:transition-none"
          leave-from-class="opacity-100 scale-100 translate-y-0"
          leave-to-class="opacity-0 scale-95 -translate-y-1"
        >
          <div
            v-if="isMenuOpen"
            class="absolute right-0 z-40 mt-2 flex w-52 flex-col gap-0.5 rounded-2xl bg-rose-surface-elevated p-1.5 shadow-2xl border border-rose-border/60"
          >
            <button
              type="button"
              class="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-rose-text transition-colors hover:bg-rose-surface-overlay"
              @click="handleManualSave"
            >
              <SaveIcon class="h-4 w-4 text-rose-primary" /> Save now
            </button>
            <div class="my-1 h-px bg-rose-border/60" />
            <button
              type="button"
              class="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-rose-text transition-colors hover:bg-rose-surface-overlay"
              @click="triggerImportCsv"
            >
              <UploadIcon class="h-4 w-4 text-rose-text-muted" /> Import CSV
            </button>
            <button
              type="button"
              class="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-rose-text transition-colors hover:bg-rose-surface-overlay"
              @click="handleExportCsv"
            >
              <DownloadIcon class="h-4 w-4 text-rose-text-muted" /> Export CSV
            </button>
            <div class="my-1 h-px bg-rose-border/60" />
            <button
              type="button"
              class="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-rose-text transition-colors hover:bg-rose-surface-overlay"
              @click="triggerImportJson"
            >
              <UploadIcon class="h-4 w-4 text-rose-text-muted" /> Load JSON snapshot
            </button>
            <button
              type="button"
              class="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-rose-text transition-colors hover:bg-rose-surface-overlay"
              @click="handleExportJson"
            >
              <FileJsonIcon class="h-4 w-4 text-rose-text-muted" /> Save JSON snapshot
            </button>
          </div>
        </Transition>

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
      </div>
    </header>

    <!-- Main Editor Area -->
    <main class="min-h-0 flex-1 px-2 pb-2 md:px-4 md:pb-4">
      <div
        v-if="loadError"
        class="flex h-full items-center justify-center rounded-2xl border border-rose-border bg-rose-surface p-6 text-sm text-rose-error"
      >
        {{ loadError }}
      </div>
      <div
        v-else-if="!isLoaded"
        class="flex h-full items-center justify-center gap-2 rounded-2xl border border-rose-border bg-rose-surface p-6 text-sm text-rose-text-muted"
      >
        <Loader2Icon class="h-4 w-4 animate-spin text-rose-primary" />
        Loading spreadsheet…
      </div>
      <UniverSheetEditor
        v-else
        ref="editorRef"
        :key="sheetId"
        :title="title"
        :initial-snapshot="initialSnapshot"
        @change="handleSnapshotChange"
      />
    </main>
  </div>
</template>

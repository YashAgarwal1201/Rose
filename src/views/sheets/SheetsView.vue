<!-- src/views/sheets/SheetsView.vue -->
<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { PlusIcon, Table2Icon } from "@lucide/vue";
import ExplorerGrid from "@/components/explorer/ExplorerGrid.vue";
import { useSheetsStore } from "@/stores/sheets";
import { useToast } from "@/composables/ui/useToast";
import { getErrorMessage } from "@/utils/error";

const router = useRouter();
const sheetsStore = useSheetsStore();
const { showToast } = useToast();

const isCreating = ref(false);

async function loadSheets() {
  try {
    await sheetsStore.loadSheets();
  } catch (error: unknown) {
    console.error("Error:", error);
    showToast(getErrorMessage(error), "error");
  }
}

async function handleCreateSheet() {
  if (isCreating.value) return;
  isCreating.value = true;
  try {
    const base = "Untitled sheet";
    let name = base;
    let counter = 2;
    while (
      sheetsStore.sheets.some(
        (s) => s.folderId === null && s.title.toLowerCase() === name.toLowerCase(),
      )
    ) {
      name = `${base} ${counter++}`;
    }
    const id = await sheetsStore.createSheet(name, null);
    router.push({ name: "sheets-sheet", params: { id } });
  } catch (error: unknown) {
    console.error("Error:", error);
    showToast(getErrorMessage(error), "error");
  } finally {
    isCreating.value = false;
  }
}

function openSheet(id: string) {
  router.push({ name: "sheets-sheet", params: { id } });
}

async function handleRenameFile(id: string, name: string) {
  try {
    await sheetsStore.updateSheet(id, { title: name.trim() || "Untitled sheet" });
  } catch (error: unknown) {
    console.error("Error:", error);
    showToast(getErrorMessage(error), "error");
  }
}

async function handleDeleteFile(id: string) {
  try {
    await sheetsStore.deleteSheet(id);
    showToast("Sheet deleted", "success");
  } catch (error: unknown) {
    console.error("Error:", error);
    showToast(getErrorMessage(error), "error");
  }
}

onMounted(() => {
  loadSheets();
});
</script>

<template>
  <div class="flex h-full">
    <main class="flex-1 min-w-0 overflow-y-auto p-4 md:p-6">
      <div class="mb-8 flex items-center justify-between gap-3">
        <h1 class="text-2xl font-bold text-rose-text">Sheets</h1>
        <button
          type="button"
          :disabled="isCreating"
          class="inline-flex items-center gap-2 rounded-full bg-rose-primary px-4 py-2 text-sm font-medium text-rose-on-primary shadow-sm transition-colors hover:bg-rose-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary"
          @click="handleCreateSheet"
        >
          <PlusIcon class="h-4 w-4" />
          New sheet
        </button>
      </div>

      <ExplorerGrid
        :folders="[]"
        :files="
          sheetsStore.sheets.map((s) => ({
            id: s.id,
            name: s.title,
            updatedAt: s.updatedAt,
            createdAt: s.createdAt,
            isVaulted: s.isVaulted,
          }))
        "
        :file-icon="Table2Icon"
        file-label="sheet"
        @open-file="openSheet"
        @rename-file="handleRenameFile"
        @delete-file="handleDeleteFile"
      />
    </main>
  </div>
</template>


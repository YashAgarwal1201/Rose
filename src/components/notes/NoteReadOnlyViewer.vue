<!-- src/components/notes/NoteReadOnlyViewer.vue -->
<template>
  <div class="h-full w-full overflow-y-auto bg-rose-bg p-4 md:p-6 text-rose-text">
    <!-- Loading state -->
    <div
      v-if="isLoading"
      class="flex flex-col items-center justify-center py-16 text-rose-text-muted"
    >
      <div
        class="w-8 h-8 border-2 border-rose-primary border-t-transparent rounded-full animate-spin mb-3"
      ></div>
      <p class="text-sm">Loading note preview…</p>
    </div>

    <!-- Vault Locked state -->
    <VaultLockedPlaceholder v-else-if="isVaultLocked" @unlocked="handleVaultUnlocked" />

    <!-- Error / Trashed state -->
    <div v-else-if="error" class="flex flex-col items-center justify-center py-16 text-center">
      <div
        class="w-12 h-12 rounded-full bg-rose-surface-alt flex items-center justify-center text-rose-text-muted mb-3"
      >
        <PenToolIcon class="w-6 h-6" />
      </div>
      <h3 class="text-base font-semibold mb-1">Note Unavailable</h3>
      <p class="text-sm text-rose-text-muted max-w-sm mb-4">{{ error }}</p>
    </div>

    <!-- Note content preview -->
    <div v-else class="max-w-3xl mx-auto flex flex-col items-center">
      <div class="w-full mb-4 pb-3 border-b border-rose-border flex items-center justify-between">
        <div class="flex items-center gap-2">
          <PenToolIcon class="w-5 h-5 text-rose-primary shrink-0" />
          <h2 class="text-lg font-bold truncate">{{ noteTitle || "Untitled note" }}</h2>
        </div>
        <span
          class="text-xs px-2 py-0.5 rounded-full bg-rose-surface border border-rose-border text-rose-text-muted shrink-0"
        >
          Read-only
        </span>
      </div>

      <!-- Canvas preview area -->
      <div
        class="w-full rounded-xl border border-rose-border shadow-sm overflow-hidden flex items-center justify-center min-h-[360px]"
        :style="{ backgroundColor: note?.backgroundColor || 'var(--rose-surface)' }"
      >
        <img
          v-if="note?.thumbnail && note.thumbnail.startsWith('data:image/')"
          :src="note.thumbnail"
          :alt="noteTitle"
          class="max-w-full max-h-[600px] object-contain select-none"
        />
        <div v-else class="text-center p-8 text-rose-text-muted text-sm italic">
          No handwriting or drawings recorded in this note.
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from "vue";
import { PenToolIcon } from "@lucide/vue";
import { useNotesStore } from "@/stores/notes";
import type { Note } from "@/db/types";
import { getErrorMessage } from "@/utils/error";
import VaultLockedPlaceholder from "@/components/workspace/VaultLockedPlaceholder.vue";

const props = defineProps<{
  noteId: string;
  title?: string;
}>();

const notesStore = useNotesStore();
const isLoading = ref(true);
const error = ref<string | null>(null);
const isVaultLocked = ref(false);
const noteTitle = ref(props.title || "");
const note = ref<Note | null>(null);

async function loadData() {
  isLoading.value = true;
  error.value = null;
  isVaultLocked.value = false;

  try {
    const fetchedNote = await notesStore.getNote(props.noteId);
    if (!fetchedNote || fetchedNote.trashedAt) {
      error.value = "This note was moved to trash or deleted.";
      return;
    }

    note.value = fetchedNote;
    noteTitle.value = fetchedNote.title;
  } catch (err: unknown) {
    const message = getErrorMessage(err);
    if (message.includes("Vault is locked")) {
      isVaultLocked.value = true;
    } else {
      error.value = message || "Failed to load note preview.";
    }
  } finally {
    isLoading.value = false;
  }
}

function handleVaultUnlocked() {
  loadData();
}

watch(
  () => props.noteId,
  () => {
    loadData();
  },
);

onMounted(() => {
  loadData();
});
</script>

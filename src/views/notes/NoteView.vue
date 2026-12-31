<!-- src/views/NoteView.vue -->
<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRouter } from "vue-router";
import {
  ArrowLeftIcon,
  InfoIcon,
  PanelBottomIcon,
  PanelLeftIcon,
  PanelRightIcon,
  PanelTopIcon,
  PencilIcon,
} from "@lucide/vue";
import { useNotesStore } from "@/stores/notes";
import { useFoldersStore } from "@/stores/folders";
import { useToast } from "@/composables/ui/useToast.ts";
import { formatRelativeTime } from "@/utils/formatRelativeTime";
import type { Note } from "@/db/types";
import NoteCanvas from "@/components/notes/NoteCanvas.vue";
import RoseModal from "@/components/ui/RoseModal.vue";
import ErrorBoundary from "@/components/ui/ErrorBoundary.vue";
import VaultAuthView from "@/components/ui/VaultAuthView.vue";
import { type ToolbarPosition, useToolbarPosition } from "@/composables/ui/useToolbarPosition.ts";
import { getErrorMessage } from "@/utils/error";
import { useDocumentTitle } from "@/composables/app/useDocumentTitle.ts";

const { pathMatch } = defineProps<{ pathMatch?: string | string[] }>();

const router = useRouter();
const notesStore = useNotesStore();
const foldersStore = useFoldersStore();
const { showToast } = useToast();

const segments = computed(() =>
  Array.isArray(pathMatch) ? pathMatch : pathMatch ? [pathMatch] : [],
);
const currentNote = ref<Note | undefined>(undefined);
useDocumentTitle(() => currentNote.value?.title || "Note");
const isVaultLocked = ref(false);
const isRenaming = ref(false);
const renameValue = ref("");

const vFocus = {
  mounted: (el: HTMLElement) => el.focus(),
};

const { effectivePosition, savedPosition, isMobile, setPosition } = useToolbarPosition();

const isInfoOpen = ref(false);

let activeLoadToken = 0;

const noteSize = computed(() => {
  if (!currentNote.value) {
    return "0 KB";
  }
  const jsonStr = currentNote.value.canvasJSON ? JSON.stringify(currentNote.value.canvasJSON) : "";
  const thumbStr = currentNote.value.thumbnail || "";
  const bytes = jsonStr.length + thumbStr.length;
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
});

function resolveFolderId(segs: string[]): string | null | undefined {
  let cursor: string | null = null;
  for (const segment of segs) {
    const match = foldersStore.folders.find(
      (folder) =>
        folder.parentId === cursor &&
        (folder.type === "note" || folder.type === "mixed") &&
        folder.name.toLowerCase() === segment.toLowerCase(),
    );
    if (!match) {
      return undefined;
    }
    cursor = match.id;
  }
  return cursor;
}

function buildFolderPath(folderId: string | null): string[] {
  const path: string[] = [];
  let cursor = folderId;
  while (cursor !== null) {
    const folder = foldersStore.folders.find((candidate) => candidate.id === cursor);
    if (!folder) {
      break;
    }
    path.unshift(folder.name);
    cursor = folder.parentId;
  }
  return path;
}

async function loadNote() {
  const token = ++activeLoadToken;
  try {
    await foldersStore.loadFolders("note");
  } catch (error: unknown) {
    console.error("Error:", error);
    if (token === activeLoadToken) {
      showToast(getErrorMessage(error), "error");
    }
    return;
  }

  const segs = segments.value;
  if (segs.length === 0) {
    showToast("Note not found.", "error");
    router.replace("/notes");
    return;
  }

  const folderSegments = segs.slice(0, -1);
  const noteName = segs[segs.length - 1];
  const folderId = resolveFolderId(folderSegments);

  if (folderId === undefined) {
    showToast("That note no longer exists.", "error");
    router.replace("/notes");
    return;
  }

  try {
    await notesStore.loadNotes();
  } catch (error: unknown) {
    console.error("Error:", error);
    if (token === activeLoadToken) {
      showToast(getErrorMessage(error), "error");
    }
    return;
  }
  if (token !== activeLoadToken) {
    return;
  }

  const match = notesStore.notes.find(
    (note) => note.folderId === folderId && note.title.toLowerCase() === noteName?.toLowerCase(),
  );

  if (!match) {
    showToast("That note no longer exists.", "error");
    router.replace({ name: "files-folder", params: { pathMatch: buildFolderPath(folderId) } });
    return;
  }

  isVaultLocked.value = false;
  try {
    const fullNote = await notesStore.getNote(match.id);
    if (!fullNote) {
      throw new Error("Note not found in db");
    }
    currentNote.value = fullNote;
    notesStore.touchNote(fullNote.id);
  } catch (error: unknown) {
    console.error("loadNote Error:", error);
    if (getErrorMessage(error) === "Vault is locked") {
      isVaultLocked.value = true;
      return;
    }
    if (token === activeLoadToken) {
      showToast(getErrorMessage(error), "error");
    }
  }
}

function goBack() {
  if (globalThis.history.state && globalThis.history.state.back) {
    router.back();
    return;
  }
  if (!currentNote.value) {
    router.push("/files/folder");
    return;
  }
  router.push({
    name: "files-folder",
    params: { pathMatch: buildFolderPath(currentNote.value.folderId) },
  });
}

function startRenameTitle() {
  isRenaming.value = true;
  renameValue.value = currentNote.value?.title ?? "";
}

async function confirmRenameTitle() {
  const title = renameValue.value.trim();
  if (title && currentNote.value?.id) {
    try {
      await notesStore.updateNote(currentNote.value.id, { title });
      const updated = await notesStore.getNote(currentNote.value.id);
      currentNote.value = updated;
      if (updated) {
        router.replace({
          name: "files-note",
          params: { pathMatch: [...buildFolderPath(updated.folderId), updated.title] },
        });
      }
    } catch (error: unknown) {
      console.error("Error:", error);
      showToast(getErrorMessage(error), "error");
    }
  }
  isRenaming.value = false;
}

function cancelRenameTitle() {
  isRenaming.value = false;
}

async function handleCanvasChange(
  canvasJSON: Record<string, unknown>,
  backgroundColor: string,
  backgroundPattern: import("@/db/types").BackgroundPattern,
  thumbnail: string,
) {
  if (!currentNote.value) {
    return;
  }
  await notesStore.updateNote(currentNote.value.id, {
    canvasJSON,
    backgroundColor,
    backgroundPattern,
    thumbnail,
  });
}

onMounted(loadNote);
watch(() => pathMatch, loadNote);
</script>

<template>
  <div class="flex h-full flex-col bg-rose-bg relative">
    <VaultAuthView v-if="isVaultLocked" @unlocked="loadNote" />
    <template v-else-if="currentNote">
      <RoseModal
        :is-open="isInfoOpen"
        title="Note properties"
        max-width-class="max-w-sm"
        @close="isInfoOpen = false"
      >
        <dl class="space-y-3 text-sm">
          <div class="flex justify-between">
            <dt class="text-rose-text-muted">Created</dt>
            <dd class="text-rose-text font-medium">
              {{ new Date(currentNote?.createdAt ?? 0).toLocaleString() }}
            </dd>
          </div>
          <div class="flex justify-between">
            <dt class="text-rose-text-muted">Last modified</dt>
            <dd class="text-rose-text font-medium">
              {{ new Date(currentNote?.updatedAt ?? 0).toLocaleString() }}
            </dd>
          </div>
          <div class="flex justify-between">
            <dt class="text-rose-text-muted">Estimated size</dt>
            <dd class="text-rose-text font-medium">{{ noteSize }}</dd>
          </div>
        </dl>

        <div class="mt-6 pt-4 border-t border-rose-border">
          <h3 class="text-sm font-medium text-rose-text mb-2">Touch controls</h3>
          <p class="text-sm text-rose-text-muted">
            Use 2 fingers to pan and scroll the canvas on touch devices. Single finger is reserved
            for drawing.
          </p>
        </div>
      </RoseModal>

      <div class="flex items-center gap-2 px-4 pt-4 pb-2 md:px-6 shrink-0 relative z-20">
        <button
          class="flex items-center gap-1.5 text-sm text-rose-text-muted hover:text-rose-text transition-colors"
          @click="goBack"
          aria-label="Back to files"
        >
          <ArrowLeftIcon class="w-4 h-4" />
        </button>

        <div class="flex items-center gap-2 flex-1 min-w-0 ml-2 group">
          <input
            v-if="isRenaming"
            v-model="renameValue"
            type="text"
            v-focus
            aria-label="Note title"
            class="text-xl font-bold bg-transparent border-b-2 border-rose-primary text-rose-text focus:outline-none min-w-0 flex-1"
            @keyup.enter="confirmRenameTitle"
            @keyup.escape="cancelRenameTitle"
            @blur="confirmRenameTitle"
          />
          <template v-else>
            <h1 class="text-xl font-bold text-rose-text truncate">{{ currentNote?.title }}</h1>
            <button
              class="opacity-0 group-hover:opacity-100 text-rose-text-muted hover:text-rose-primary transition-opacity shrink-0"
              aria-label="Rename note"
              @click="startRenameTitle"
            >
              <PencilIcon class="w-4 h-4" />
            </button>
          </template>
        </div>

        <span v-if="currentNote" class="text-xs text-rose-text-muted shrink-0">
          Saved {{ formatRelativeTime(currentNote.updatedAt) }}
        </span>

        <div v-if="!isMobile" class="flex items-center gap-0.5 ml-2 shrink-0">
          <button
            v-for="pos in ['top', 'left', 'right', 'bottom'] as ToolbarPosition[]"
            :key="pos"
            :title="`Toolbar ${pos}`"
            class="p-1 rounded transition-colors"
            :class="
              savedPosition === pos
                ? 'text-rose-primary'
                : 'text-rose-text-muted hover:text-rose-text'
            "
            @click="setPosition(pos)"
          >
            <PanelTopIcon v-if="pos === 'top'" class="w-4 h-4" />
            <PanelBottomIcon v-else-if="pos === 'bottom'" class="w-4 h-4" />
            <PanelLeftIcon v-else-if="pos === 'left'" class="w-4 h-4" />
            <PanelRightIcon v-else-if="pos === 'right'" class="w-4 h-4" />
          </button>
        </div>

        <div class="relative ml-1">
          <button
            class="p-1.5 text-rose-text-muted hover:text-rose-text hover:bg-rose-surface-alt rounded-md transition-colors"
            title="Note information"
            @click="isInfoOpen = true"
          >
            <InfoIcon class="w-4.5 h-4.5" />
          </button>
        </div>
      </div>

      <div class="flex-1 min-h-0 bg-rose-surface md:mt-2 lg:mt-2 overflow-hidden relative">
        <ErrorBoundary>
          <NoteCanvas
            v-if="currentNote"
            :key="currentNote.id"
            :initial-canvas-json="currentNote.canvasJSON"
            :initial-background-color="currentNote.backgroundColor"
            :initial-background-pattern="currentNote.backgroundPattern"
            :toolbar-position="effectivePosition"
            :note-title="currentNote.title"
            @change="handleCanvasChange"
          />
        </ErrorBoundary>
      </div>
    </template>
  </div>
</template>

<!-- src/components/docs/DocLinkModal.vue -->
<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";
import {
  CheckIcon,
  CheckSquareIcon,
  ExternalLinkIcon,
  FileTextIcon,
  LinkIcon,
  PaletteIcon,
  Trash2Icon,
  XIcon,
} from "@lucide/vue";
import { useFocusTrap } from "@vueuse/integrations/useFocusTrap";
import { useSettingsStore } from "@/stores/settings";
import db from "@/db";
import type { Doc, Folder, Note, TodoList } from "@/db/types";

interface WorkspaceSuggestion {
  id: string;
  title: string;
  type: "doc" | "note" | "todo";
  path: string;
}

const props = defineProps<{
  isOpen: boolean;
  initialText?: string;
  initialUrl?: string;
  isEditing?: boolean;
}>();

const closeOnBackdrop = computed(() => {
  try {
    return useSettingsStore().closeModalOnBackdrop;
  } catch {
    return true;
  }
});

const emit = defineEmits<{
  apply: [payload: { text: string; url: string }];
  unlink: [];
  close: [];
}>();

const textValue = ref("");
const urlValue = ref("");
const dialogRef = ref<HTMLElement | null>(null);
const urlInputRef = ref<HTMLInputElement | null>(null);
const textInputRef = ref<HTMLInputElement | null>(null);

const { activate, deactivate } = useFocusTrap(dialogRef, { escapeDeactivates: false });
watch(dialogRef, (el) => (el ? nextTick().then(() => activate()) : deactivate()));

const suggestions = ref<WorkspaceSuggestion[]>([]);
const isSearching = ref(false);

function buildFolderPath(folderId: string | null, folders: Folder[]): string[] {
  const path: string[] = [];
  let cursor = folderId;
  while (cursor !== null) {
    const folder = folders.find((candidate) => candidate.id === cursor);
    if (!folder) break;
    path.unshift(folder.name);
    cursor = folder.parentId;
  }
  return path;
}

async function fetchSuggestions(query: string) {
  isSearching.value = true;
  try {
    const [allFolders, allDocs, allNotes, allLists] = await Promise.all([
      db.folders.toArray(),
      db.docs.filter((d: Doc) => !d.trashedAt).toArray(),
      db.notes.filter((n: Note) => !n.trashedAt).toArray(),
      db.todoLists.filter((l: TodoList) => !l.trashedAt).toArray(),
    ]);

    const q = query.trim().toLowerCase();
    const results: WorkspaceSuggestion[] = [];

    // Filter Docs
    for (const d of allDocs) {
      if (!q || d.title.toLowerCase().includes(q)) {
        const segs = [...buildFolderPath(d.folderId, allFolders), d.title];
        results.push({
          id: d.id,
          title: d.title,
          type: "doc",
          path: `/files/doc/${segs.join("/")}`,
        });
      }
    }

    // Filter Notes
    for (const n of allNotes) {
      if (!q || n.title.toLowerCase().includes(q)) {
        const segs = [...buildFolderPath(n.folderId, allFolders), n.title];
        results.push({
          id: n.id,
          title: n.title,
          type: "note",
          path: `/files/note/${segs.join("/")}`,
        });
      }
    }

    // Filter Todo Lists
    for (const l of allLists) {
      if (!q || l.name.toLowerCase().includes(q)) {
        const segs = [...buildFolderPath(l.folderId, allFolders), l.name];
        results.push({
          id: l.id,
          title: l.name,
          type: "todo",
          path: `/files/list/${segs.join("/")}`,
        });
      }
    }

    // Limit to top 6 items
    suggestions.value = results.slice(0, 6);
  } finally {
    isSearching.value = false;
  }
}

watch(
  () => props.isOpen,
  async (open) => {
    if (open) {
      textValue.value = props.initialText ?? "";
      urlValue.value = props.initialUrl ?? "";
      await fetchSuggestions("");
      await nextTick();
      if (!textValue.value) {
        textInputRef.value?.focus();
      } else {
        urlInputRef.value?.focus();
        urlInputRef.value?.select();
      }
    }
  },
  { immediate: true },
);

function selectSuggestion(item: WorkspaceSuggestion) {
  urlValue.value = item.path;
  if (!textValue.value.trim()) {
    textValue.value = item.title;
  }
}

function normalizeUrl(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return "";
  // Check if it's an internal route or standard protocol
  if (
    trimmed.startsWith("/") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("mailto:") ||
    trimmed.startsWith("tel:")
  ) {
    return trimmed;
  }
  // Auto-prefix https:// if it looks like a web address (e.g. google.com)
  if (trimmed.includes(".")) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

function handleApply() {
  const finalUrl = normalizeUrl(urlValue.value);
  if (!finalUrl) return;
  const finalText = textValue.value.trim() || finalUrl;
  emit("apply", { text: finalText, url: finalUrl });
}

function handleUnlink() {
  emit("unlink");
}

function handleClose() {
  emit("close");
}

function onUrlInput() {
  const q = urlValue.value.trim();
  if (!q.startsWith("http://") && !q.startsWith("https://")) {
    fetchSuggestions(q);
  } else {
    suggestions.value = [];
  }
}
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition-opacity duration-150"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition-opacity duration-150"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="isOpen"
        ref="dialogRef"
        class="fixed inset-0 z-110 bg-black/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        @click.self="closeOnBackdrop && handleClose()"
        @keydown.escape="handleClose"
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="link-dialog-title"
          class="bg-rose-surface w-full sm:max-w-md rounded-t-2xl sm:rounded-xl shadow-2xl border border-rose-green/30 p-5 flex flex-col gap-4 max-h-[85vh] overflow-y-auto"
        >
          <!-- Header -->
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2">
              <LinkIcon class="w-5 h-5 text-rose-primary" />
              <h3 id="link-dialog-title" class="text-lg font-semibold text-rose-text">
                {{ isEditing ? "Edit Link" : "Insert Link" }}
              </h3>
            </div>
            <button
              class="p-1 rounded-md text-rose-text-muted hover:text-rose-text hover:bg-rose-surface-alt transition-colors"
              aria-label="Close"
              @click="handleClose"
            >
              <XIcon class="w-5 h-5" />
            </button>
          </div>

          <!-- Inputs -->
          <div class="flex flex-col gap-3">
            <div>
              <label class="block text-xs font-medium text-rose-text-muted mb-1">
                Text to display
              </label>
              <input
                ref="textInputRef"
                v-model="textValue"
                type="text"
                placeholder="Link text"
                class="w-full px-3 py-2 text-sm bg-rose-bg border border-rose-border rounded-lg text-rose-text focus:outline-none focus:border-rose-primary"
                @keyup.enter="handleApply"
              />
            </div>

            <div>
              <label class="block text-xs font-medium text-rose-text-muted mb-1">
                Link or search workspace
              </label>
              <div class="relative">
                <input
                  ref="urlInputRef"
                  v-model="urlValue"
                  type="text"
                  placeholder="https://example.com or search docs/notes"
                  class="w-full px-3 py-2 text-sm bg-rose-bg border border-rose-border rounded-lg text-rose-text focus:outline-none focus:border-rose-primary pr-8"
                  @input="onUrlInput"
                  @keyup.enter="handleApply"
                />
                <ExternalLinkIcon
                  v-if="urlValue.startsWith('http')"
                  class="w-4 h-4 text-rose-text-muted absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                />
              </div>
            </div>
          </div>

          <!-- Suggestions list -->
          <div
            v-if="suggestions.length > 0 && !urlValue.startsWith('http')"
            class="flex flex-col gap-1 -mt-1"
          >
            <div class="text-xs font-medium uppercase tracking-wider text-rose-text-muted px-1">
              Workspace items
            </div>
            <div
              class="max-h-36 overflow-y-auto rounded-lg border border-rose-border/60 divide-y divide-rose-border/40"
            >
              <button
                v-for="item in suggestions"
                :key="item.id"
                type="button"
                class="w-full flex items-center justify-between px-3 py-2 text-left hover:bg-rose-surface-alt transition-colors text-xs group"
                @click="selectSuggestion(item)"
              >
                <div class="flex items-center gap-2 truncate pr-2">
                  <FileTextIcon
                    v-if="item.type === 'doc'"
                    class="w-3.5 h-3.5 text-rose-primary shrink-0"
                  />
                  <PaletteIcon
                    v-else-if="item.type === 'note'"
                    class="w-3.5 h-3.5 text-rose-green shrink-0"
                  />
                  <CheckSquareIcon v-else class="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span class="text-rose-text font-medium truncate">{{ item.title }}</span>
                </div>
                <span
                  class="text-xs uppercase font-semibold text-rose-text-muted shrink-0 group-hover:text-rose-primary"
                >
                  {{ item.type }}
                </span>
              </button>
            </div>
          </div>

          <!-- Actions -->
          <div class="flex items-center justify-between pt-2 border-t border-rose-border/60">
            <div>
              <button
                v-if="isEditing"
                type="button"
                class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-red-500 hover:bg-red-500/10 rounded-md transition-colors"
                @click="handleUnlink"
              >
                <Trash2Icon class="w-3.5 h-3.5" />
                Remove link
              </button>
            </div>

            <div class="flex items-center gap-2">
              <button
                type="button"
                class="flex items-center gap-1.5 px-3.5 py-1.5 text-sm font-medium rounded-lg border border-rose-border text-rose-text hover:bg-rose-surface-alt transition-colors"
                @click="handleClose"
              >
                <XIcon class="w-4 h-4" />
                <span>Cancel</span>
              </button>
              <button
                type="button"
                :disabled="!urlValue.trim()"
                class="flex items-center gap-1.5 px-4 py-1.5 text-sm font-medium rounded-lg bg-rose-primary text-white hover:bg-rose-primary-hover disabled:opacity-40 transition-colors"
                @click="handleApply"
              >
                <CheckIcon class="w-4 h-4" />
                <span>Apply</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

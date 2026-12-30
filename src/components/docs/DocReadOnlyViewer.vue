<!-- src/components/docs/DocReadOnlyViewer.vue -->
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
      <p class="text-sm">Loading document preview…</p>
    </div>

    <!-- Vault Locked state -->
    <VaultLockedPlaceholder v-else-if="isVaultLocked" @unlocked="handleVaultUnlocked" />

    <!-- Error / Trashed state -->
    <div v-else-if="error" class="flex flex-col items-center justify-center py-16 text-center">
      <div
        class="w-12 h-12 rounded-full bg-rose-surface-alt flex items-center justify-center text-rose-text-muted mb-3"
      >
        <FileQuestionIcon class="w-6 h-6" />
      </div>
      <h3 class="text-base font-semibold mb-1">Document Unavailable</h3>
      <p class="text-sm text-rose-text-muted max-w-sm mb-4">{{ error }}</p>
    </div>

    <!-- Read-only editor canvas -->
    <div v-else class="max-w-3xl mx-auto">
      <div class="mb-4 pb-3 border-b border-rose-border flex items-center justify-between">
        <div class="flex items-center gap-2">
          <FileTextIcon class="w-5 h-5 text-rose-primary shrink-0" />
          <h2 class="text-lg font-bold truncate">{{ docTitle || "Untitled document" }}</h2>
        </div>
        <span
          class="text-xs px-2 py-0.5 rounded-full bg-rose-surface border border-rose-border text-rose-text-muted shrink-0"
        >
          Read-only
        </span>
      </div>

      <div
        class="rose-editor-content prose prose-rose dark:prose-invert max-w-none cursor-pointer"
        @click="handleContentClick"
      >
        <EditorContent v-if="editor" :editor="editor" />
        <p v-else-if="isEmpty" class="text-sm italic text-rose-text-muted py-6">
          This document is empty.
        </p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import { type Content, EditorContent, useEditor } from "@tiptap/vue-3";
import StarterKit from "@tiptap/starter-kit";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import TextAlign from "@tiptap/extension-text-align";
import { Color, TextStyle } from "@tiptap/extension-text-style";
import { Highlight } from "@tiptap/extension-highlight";
import { Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table";
import { Markdown } from "@tiptap/markdown";
import { FileQuestionIcon, FileTextIcon } from "@lucide/vue";
import { useRouter } from "vue-router";
import { useDocsStore } from "@/stores/docs";
import { useWorkspaceTabsStore } from "@/stores/workspaceTabs";
import { getErrorMessage } from "@/utils/error";
import VaultLockedPlaceholder from "@/components/workspace/VaultLockedPlaceholder.vue";

const props = defineProps<{
  docId?: string;
  contentJSON?: Record<string, unknown> | null;
  title?: string;
}>();

const docsStore = useDocsStore();
const isLoading = ref(true);
const error = ref<string | null>(null);
const isVaultLocked = ref(false);
const docTitle = ref(props.title || "");
const isEmpty = ref(false);

const editor = useEditor({
  editable: false,
  extensions: [
    StarterKit.configure({ link: false }),
    TaskList,
    TaskItem.configure({ nested: true }),
    Link.configure({ openOnClick: false }),
    Image,
    TextAlign.configure({ types: ["heading", "paragraph"] }),
    TextStyle,
    Color,
    Highlight,
    Table.configure({ resizable: false }),
    TableRow,
    TableHeader,
    TableCell,
    Markdown.configure({ markedOptions: { gfm: true } }),
  ],
  content: "",
});

async function loadContent() {
  isLoading.value = true;
  error.value = null;
  isVaultLocked.value = false;

  try {
    if (props.contentJSON) {
      docTitle.value = props.title || "Document";
      editor.value?.commands.setContent(props.contentJSON as Content);
      isEmpty.value = !props.contentJSON;
      return;
    }

    if (!props.docId) {
      error.value = "No document specified.";
      return;
    }

    const doc = await docsStore.getDoc(props.docId);
    if (!doc || doc.trashedAt) {
      error.value = "This document was moved to trash or deleted.";
      return;
    }

    docTitle.value = doc.title || "Untitled document";

    if (doc.contentJSON) {
      editor.value?.commands.setContent(doc.contentJSON as Content);
      isEmpty.value = false;
    } else {
      editor.value?.commands.setContent("");
      isEmpty.value = true;
    }
  } catch (err: unknown) {
    const message = getErrorMessage(err);
    if (message.includes("Vault is locked")) {
      isVaultLocked.value = true;
    } else {
      error.value = message || "Failed to load document preview.";
    }
  } finally {
    isLoading.value = false;
  }
}

function handleVaultUnlocked() {
  loadContent();
}

const router = useRouter();
const workspaceTabsStore = useWorkspaceTabsStore();

function handleContentClick(event: MouseEvent) {
  const anchor = (event.target as HTMLElement).closest("a");
  if (!anchor) return;
  event.preventDefault();
  event.stopPropagation();
  const href = anchor.getAttribute("href");
  if (!href) return;

  if (href.startsWith("/")) {
    const match = href.match(/^\/files\/(doc|note|todo)\/(.+)$/);
    if (match && match[1] && match[2]) {
      const type = match[1] as "doc" | "note" | "todo";
      const entityId = match[2];
      workspaceTabsStore.openTab({ entityId, type, title: "" });
      router.push(href);
      return;
    }
  }
  window.open(href, "_blank", "noopener,noreferrer");
}

watch(
  () => [props.docId, props.contentJSON],
  () => {
    loadContent();
  },
);

onMounted(() => {
  loadContent();
});

onBeforeUnmount(() => {
  editor.value?.destroy();
});
</script>

<!-- src/components/workspace/WorkspaceSplitPane.vue -->
<template>
  <aside
    v-if="workspaceTabsStore.isSplitOpen && workspaceTabsStore.splitItem"
    class="relative flex flex-col h-full border-l border-rose-border bg-rose-bg shadow-lg transition-[width] duration-75 shrink-0 z-20 min-w-[280px]"
    :style="{ width: `${workspaceTabsStore.splitWidthPercentage}%` }"
    aria-label="Split preview inspector"
  >
    <!-- Draggable Resizer Handle -->
    <div
      role="separator"
      tabindex="0"
      aria-orientation="vertical"
      aria-label="Resize split view"
      class="split-resizer absolute -left-1.5 top-0 bottom-0 w-3 cursor-col-resize z-30 flex items-center justify-center group"
      @pointerdown="handlePointerDown"
      @keydown.left.prevent="nudgeWidth(1)"
      @keydown.right.prevent="nudgeWidth(-1)"
    >
      <div
        class="w-1 h-12 rounded-full bg-rose-border/80 group-hover:bg-rose-primary transition-colors group-active:bg-rose-primary"
      ></div>
    </div>

    <!-- Inspector Header -->
    <header
      class="flex items-center justify-between px-3 py-2 border-b border-rose-border bg-rose-surface/80 backdrop-blur-sm shrink-0"
    >
      <div class="flex items-center gap-2 min-w-0">
        <component :is="itemIcon" class="w-4 h-4 text-rose-primary shrink-0" />
        <span class="text-sm font-semibold truncate text-rose-text">
          {{ workspaceTabsStore.splitItem.title || "Preview" }}
        </span>
        <span
          class="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-rose-primary/10 text-rose-primary shrink-0"
        >
          {{ workspaceTabsStore.splitItem.type }}
        </span>
      </div>

      <div class="flex items-center gap-1 shrink-0">
        <!-- Open full / Edit action -->
        <button
          type="button"
          class="p-1 rounded text-rose-text-muted hover:text-rose-text hover:bg-rose-surface-alt transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-rose-primary"
          title="Open in new tab / Edit"
          aria-label="Open in new tab / Edit"
          @click="handlePromote"
        >
          <ExternalLinkIcon class="w-4 h-4" />
        </button>

        <!-- Close split action -->
        <button
          type="button"
          class="p-1 rounded text-rose-text-muted hover:text-rose-text hover:bg-rose-surface-alt transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-rose-primary"
          title="Close split view (Esc)"
          aria-label="Close split view"
          @click="handleClose"
        >
          <XIcon class="w-4 h-4" />
        </button>
      </div>
    </header>

    <!-- Inspector Content -->
    <div class="flex-1 min-h-0 overflow-y-auto">
      <DocReadOnlyViewer
        v-if="workspaceTabsStore.splitItem.type === 'doc'"
        :doc-id="workspaceTabsStore.splitItem.entityId"
        :title="workspaceTabsStore.splitItem.title"
      />
      <TodoReadOnlyViewer
        v-else-if="workspaceTabsStore.splitItem.type === 'todo'"
        :list-id="workspaceTabsStore.splitItem.entityId"
        :title="workspaceTabsStore.splitItem.title"
      />
      <NoteReadOnlyViewer
        v-else-if="workspaceTabsStore.splitItem.type === 'note'"
        :note-id="workspaceTabsStore.splitItem.entityId"
        :title="workspaceTabsStore.splitItem.title"
      />
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from "vue";
import { CheckSquareIcon, ExternalLinkIcon, FileTextIcon, PenToolIcon, XIcon } from "@lucide/vue";
import { SPLIT_VIEW_MIN_WIDTH_PX, useWorkspaceTabsStore } from "@/stores/workspaceTabs";
import DocReadOnlyViewer from "@/components/docs/DocReadOnlyViewer.vue";
import TodoReadOnlyViewer from "@/components/todos/TodoReadOnlyViewer.vue";
import NoteReadOnlyViewer from "@/components/notes/NoteReadOnlyViewer.vue";

const emit = defineEmits<{
  (e: "promote", item: { id: string; entityId: string; type: string; title: string }): void;
  (e: "close"): void;
}>();

const workspaceTabsStore = useWorkspaceTabsStore();

const itemIcon = computed(() => {
  switch (workspaceTabsStore.splitItem?.type) {
    case "doc":
      return FileTextIcon;
    case "todo":
      return CheckSquareIcon;
    case "note":
      return PenToolIcon;
    default:
      return FileTextIcon;
  }
});

let isDragging = false;
let startX = 0;
let startWidthPercent = 0;

function handlePointerDown(e: PointerEvent) {
  isDragging = true;
  startX = e.clientX;
  startWidthPercent = workspaceTabsStore.splitWidthPercentage;
  (e.target as HTMLElement)?.setPointerCapture?.(e.pointerId);

  window.addEventListener("pointermove", handlePointerMove);
  window.addEventListener("pointerup", handlePointerUp);
  document.body.style.userSelect = "none";
  document.body.style.cursor = "col-resize";
}

function handlePointerMove(e: PointerEvent) {
  if (!isDragging) return;
  const deltaX = startX - e.clientX; // dragging left increases split width
  const deltaPercent = (deltaX / window.innerWidth) * 100;
  workspaceTabsStore.setSplitWidth(startWidthPercent + deltaPercent);
}

function handlePointerUp(e: PointerEvent) {
  if (!isDragging) return;
  isDragging = false;
  (e.target as HTMLElement)?.releasePointerCapture?.(e.pointerId);
  window.removeEventListener("pointermove", handlePointerMove);
  window.removeEventListener("pointerup", handlePointerUp);
  document.body.style.userSelect = "";
  document.body.style.cursor = "";
}

function nudgeWidth(deltaPercent: number) {
  workspaceTabsStore.setSplitWidth(workspaceTabsStore.splitWidthPercentage + deltaPercent);
}

function handlePromote() {
  if (!workspaceTabsStore.splitItem) return;
  const item = { ...workspaceTabsStore.splitItem };
  workspaceTabsStore.promoteSplitToTab();
  emit("promote", item);
}

function handleClose() {
  workspaceTabsStore.closeSplit();
  emit("close");
}

function handleKeyDown(e: KeyboardEvent) {
  if (e.key === "Escape" && workspaceTabsStore.isSplitOpen) {
    // Only intercept if no modal dialog is open
    const hasOpenModal = document.querySelector("[role='dialog'], [data-modal='true']");
    if (!hasOpenModal) {
      e.preventDefault();
      handleClose();
    }
  }
}

function handleWindowResize() {
  if (workspaceTabsStore.isSplitOpen && window.innerWidth < SPLIT_VIEW_MIN_WIDTH_PX) {
    // Automatically fallback to tab on small viewports
    workspaceTabsStore.promoteSplitToTab();
  }
}

onMounted(() => {
  window.addEventListener("keydown", handleKeyDown);
  window.addEventListener("resize", handleWindowResize);
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", handleKeyDown);
  window.removeEventListener("resize", handleWindowResize);
  document.body.style.userSelect = "";
  document.body.style.cursor = "";
});
</script>

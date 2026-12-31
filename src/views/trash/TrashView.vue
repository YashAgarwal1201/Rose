<!-- src/views/trash/TrashView.vue -->
<template>
  <div class="p-4 md:p-6 lg:p-8 w-full min-h-full flex flex-col">
    <!-- Header: single crisp top row on mobile & desktop -->
    <div class="mb-5">
      <div class="flex items-center justify-between gap-2">
        <div class="flex min-w-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            class="shrink-0 p-2 -ml-2 rounded-full text-rose-text-muted hover:text-rose-text hover:bg-rose-surface-overlay transition-colors"
            aria-label="Go back"
            @click="goBack"
          >
            <ArrowLeftIcon class="w-5 h-5" />
          </button>
          <div class="flex min-w-0 items-center gap-2">
            <h1 class="truncate text-2xl sm:text-3xl font-bold text-rose-text tracking-tight">
              Trash
            </h1>
            <span
              v-if="trashStore.trashedCount > 0"
              class="shrink-0 px-2.5 py-0.5 rounded-full text-xs font-semibold tabular-nums bg-rose-primary-container text-rose-on-primary-container"
            >
              {{ trashStore.trashedCount }}
            </span>

            <!-- Info button & M3 popover -->
            <div class="relative shrink-0" ref="infoContainerRef">
              <button
                type="button"
                class="p-1.5 rounded-full text-rose-text-muted hover:text-rose-primary hover:bg-rose-surface-overlay transition-colors"
                title="Trash Retention Policy"
                aria-label="Trash retention policy info"
                @click="isInfoOpen = !isInfoOpen"
              >
                <InfoIcon class="w-4 h-4" />
              </button>

              <div
                v-if="isInfoOpen"
                class="fixed inset-x-4 top-20 sm:absolute sm:inset-x-auto sm:left-0 sm:top-auto sm:mt-2 sm:w-80 p-4 rounded-2xl bg-rose-surface-elevated border border-rose-border/70 shadow-2xl z-30 text-sm text-rose-text-muted"
              >
                <div class="flex items-start justify-between gap-2 mb-1.5">
                  <div class="flex items-center gap-1.5 text-rose-text font-semibold text-sm">
                    <InfoIcon class="w-4 h-4 text-rose-primary shrink-0" />
                    <span>Retention Policy</span>
                  </div>
                  <button
                    type="button"
                    class="text-rose-text-muted hover:text-rose-text p-1 rounded-full hover:bg-rose-surface-overlay transition-colors"
                    aria-label="Close retention info"
                    @click="isInfoOpen = false"
                  >
                    <XIcon class="w-3.5 h-3.5" />
                  </button>
                </div>
                <p class="leading-relaxed">
                  Items in Trash are retained for <strong class="text-rose-text">30 days</strong>,
                  after which they are permanently deleted automatically.
                </p>
              </div>
            </div>
          </div>
        </div>

        <!-- Empty Trash CTA: compact icon button on mobile, labeled pill on desktop -->
        <button
          type="button"
          :disabled="trashStore.trashedCount === 0"
          aria-label="Empty Trash"
          title="Empty Trash"
          class="shrink-0 inline-flex items-center justify-center gap-2 rounded-full text-sm font-medium transition-all h-10 w-10 sm:h-auto sm:w-auto sm:px-4 sm:py-2"
          :class="
            trashStore.trashedCount > 0
              ? 'bg-rose-error-container text-rose-on-error-container hover:opacity-90 active:scale-95'
              : 'opacity-40 cursor-not-allowed bg-rose-surface-alt text-rose-text-muted'
          "
          @click="handleEmptyTrash"
        >
          <Trash2Icon class="w-4 h-4" />
          <span class="hidden sm:inline">Empty Trash</span>
        </button>
      </div>

      <p class="mt-1 pl-1 text-sm text-rose-text-muted sm:pl-9">
        Recover deleted items or delete them permanently.
      </p>
    </div>

    <!-- Toolbar: single row on BOTH mobile and desktop -->
    <div
      v-if="trashStore.trashedItems.length > 0"
      class="flex items-center justify-between gap-2 sm:gap-3 mb-5"
    >
      <div class="relative flex-1 min-w-0 max-w-sm">
        <SearchIcon
          class="w-4 h-4 text-rose-text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
        />
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Filter trash…"
          class="w-full pl-10 pr-9 py-2.5 rounded-full bg-rose-surface-alt text-sm text-rose-text placeholder:text-rose-text-muted/70 transition-colors hover:bg-rose-surface-overlay/70"
        />
        <button
          v-if="searchQuery"
          type="button"
          class="absolute right-2.5 top-1/2 -translate-y-1/2 text-rose-text-muted hover:text-rose-text p-1 rounded-full"
          aria-label="Clear filter"
          @click="searchQuery = ''"
        >
          <XIcon class="w-3.5 h-3.5" />
        </button>
      </div>

      <!-- Segmented pill view toggle -->
      <div class="flex shrink-0 items-center bg-rose-surface-alt p-1 rounded-full gap-0.5">
        <button
          type="button"
          class="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-full text-sm font-medium transition-colors"
          :class="
            viewMode === 'grid'
              ? 'bg-rose-secondary-container text-rose-on-secondary-container font-semibold'
              : 'text-rose-text-muted hover:text-rose-text'
          "
          title="Cards view"
          aria-label="Cards view"
          @click="viewMode = 'grid'"
        >
          <LayoutGridIcon class="w-4 h-4" />
          <span class="hidden sm:inline">Cards</span>
        </button>
        <button
          type="button"
          class="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-full text-sm font-medium transition-colors"
          :class="
            viewMode === 'list'
              ? 'bg-rose-secondary-container text-rose-on-secondary-container font-semibold'
              : 'text-rose-text-muted hover:text-rose-text'
          "
          title="List view"
          aria-label="List view"
          @click="viewMode = 'list'"
        >
          <ListIcon class="w-4 h-4" />
          <span class="hidden sm:inline">List</span>
        </button>
      </div>
    </div>

    <!-- Cards (Grid) view -->
    <div
      v-if="filteredItems.length > 0 && viewMode === 'grid'"
      class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4"
    >
      <div
        v-for="item in filteredItems"
        :key="item.kind + '-' + item.id"
        class="flex flex-col justify-between p-4 sm:p-5 rounded-3xl bg-rose-surface border border-rose-border/60 hover:bg-rose-surface-elevated hover:shadow-md transition-all duration-200"
      >
        <div>
          <!-- Card Top: Tonal Icon Pill + Days Remaining -->
          <div class="flex items-start justify-between gap-2 mb-3.5">
            <div class="p-2.5 rounded-2xl shrink-0" :class="itemBgClass(item.kind)">
              <component
                :is="itemIcon(item.kind)"
                class="w-5 h-5"
                :class="itemIconClass(item.kind)"
              />
            </div>
            <span
              class="shrink-0 whitespace-nowrap px-2.5 py-0.5 rounded-full text-xs font-medium"
              :class="countdownBadgeClass(item.daysRemaining)"
            >
              {{ item.daysRemaining }}d left
            </span>
          </div>

          <h3 class="font-semibold text-rose-text text-base line-clamp-1 mb-1" :title="item.title">
            {{ item.title }}
          </h3>

          <div v-if="item.kind === 'folder' && item.childCount > 0" class="mb-2">
            <span
              class="inline-block px-2 py-0.5 rounded-full text-xs font-medium bg-rose-surface-alt text-rose-text-muted"
            >
              Folder &bull; {{ item.childCount }} {{ item.childCount === 1 ? "item" : "items" }}
            </span>
          </div>

          <div class="flex flex-col gap-0.5 text-sm text-rose-text-muted mb-4">
            <span class="truncate" :title="formatLocation(item.originalFolderPath)">
              {{ formatLocation(item.originalFolderPath) }}
            </span>
            <span class="text-xs">Deleted {{ formatRelativeTime(item.trashedAt) }}</span>
          </div>
        </div>

        <!-- Card Actions -->
        <div class="flex items-center gap-2 pt-3 border-t border-rose-border/50">
          <button
            type="button"
            class="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-full text-sm font-medium bg-rose-secondary-container text-rose-on-secondary-container hover:opacity-90 active:scale-95 transition-all"
            title="Restore to original location"
            @click="handleRestore(item)"
          >
            <RotateCcwIcon class="w-4 h-4" />
            <span>Restore</span>
          </button>

          <button
            type="button"
            class="flex items-center justify-center gap-1.5 px-3 py-2 rounded-full text-sm font-medium text-rose-error hover:bg-rose-error-container/50 active:scale-95 transition-all"
            title="Delete permanently"
            aria-label="Delete permanently"
            @click="handleDeleteForever(item)"
          >
            <Trash2Icon class="w-4 h-4" />
            <span>Delete</span>
          </button>
        </div>
      </div>
    </div>

    <!-- List view (clean stacked mobile card, horizontal desktop row) -->
    <div v-else-if="filteredItems.length > 0 && viewMode === 'list'" class="flex flex-col gap-2.5">
      <div
        v-for="item in filteredItems"
        :key="item.kind + '-' + item.id"
        class="flex flex-col gap-3 p-4 rounded-2xl bg-rose-surface border border-rose-border/60 hover:bg-rose-surface-elevated transition-colors sm:flex-row sm:items-center sm:justify-between"
      >
        <!-- Left: Tonal Icon, Title, Countdown (mobile top-right), Meta -->
        <div class="flex items-start gap-3.5 min-w-0 flex-1 sm:items-center">
          <div class="p-2.5 rounded-2xl shrink-0" :class="itemBgClass(item.kind)">
            <component
              :is="itemIcon(item.kind)"
              class="w-5 h-5"
              :class="itemIconClass(item.kind)"
            />
          </div>

          <div class="flex flex-col min-w-0 flex-1">
            <div class="flex items-center justify-between gap-2">
              <div class="flex min-w-0 items-center gap-2">
                <span class="font-semibold text-rose-text text-base truncate">
                  {{ item.title }}
                </span>
                <span
                  v-if="item.kind === 'folder' && item.childCount > 0"
                  class="hidden sm:inline-block shrink-0 whitespace-nowrap px-2.5 py-0.5 rounded-full text-xs font-medium bg-rose-surface-alt text-rose-text-muted"
                >
                  Folder &bull; {{ item.childCount }} {{ item.childCount === 1 ? "item" : "items" }}
                </span>
              </div>

              <!-- Mobile-only countdown pill (never wraps) -->
              <span
                class="sm:hidden shrink-0 whitespace-nowrap px-2.5 py-0.5 rounded-full text-xs font-medium"
                :class="countdownBadgeClass(item.daysRemaining)"
              >
                {{ item.daysRemaining }}d left
              </span>
            </div>

            <div
              class="mt-0.5 flex flex-col gap-0.5 text-sm text-rose-text-muted sm:flex-row sm:items-center sm:gap-2"
            >
              <span class="truncate">{{ formatLocation(item.originalFolderPath) }}</span>
              <span class="hidden sm:inline" aria-hidden="true">&bull;</span>
              <span class="text-xs sm:text-sm"
                >Deleted {{ formatRelativeTime(item.trashedAt) }}</span
              >
            </div>
          </div>
        </div>

        <!-- Right: Desktop countdown + full-width balanced actions on mobile -->
        <div
          class="flex items-center gap-2 shrink-0 pt-3 border-t border-rose-border/50 sm:pt-0 sm:border-t-0"
        >
          <span
            class="hidden sm:inline-block shrink-0 whitespace-nowrap px-3 py-1 rounded-full text-xs font-medium"
            :class="countdownBadgeClass(item.daysRemaining)"
          >
            {{ item.daysRemaining }} {{ item.daysRemaining === 1 ? "day" : "days" }} left
          </span>

          <button
            type="button"
            class="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3.5 py-2 sm:py-1.5 rounded-full text-sm font-medium bg-rose-secondary-container text-rose-on-secondary-container hover:opacity-90 active:scale-95 transition-all"
            title="Restore to original location"
            @click="handleRestore(item)"
          >
            <RotateCcwIcon class="w-4 h-4" />
            <span>Restore</span>
          </button>

          <button
            type="button"
            class="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3.5 py-2 sm:py-1.5 rounded-full text-sm font-medium text-rose-error hover:bg-rose-error-container/50 active:scale-95 transition-all"
            title="Delete permanently"
            @click="handleDeleteForever(item)"
          >
            <Trash2Icon class="w-4 h-4" />
            <span>Delete</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Empty State -->
    <div
      v-else-if="trashStore.trashedItems.length === 0"
      class="flex flex-col items-center justify-center py-24 text-center my-auto"
    >
      <div class="p-5 rounded-full bg-rose-surface-alt mb-4">
        <Trash2Icon class="w-10 h-10 text-rose-text-muted" />
      </div>
      <h3 class="text-xl font-semibold text-rose-text">Trash is empty</h3>
      <p class="text-sm text-rose-text-muted max-w-sm mt-1.5">
        Items you delete will appear here for 30 days before being permanently removed.
      </p>
    </div>

    <!-- Search No Results -->
    <div
      v-else
      class="flex flex-col items-center justify-center py-20 text-center text-rose-text-muted text-sm"
    >
      <p>No trashed items matching "{{ searchQuery }}"</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from "vue";
import { useRouter } from "vue-router";
import {
  ArrowLeftIcon,
  FileTextIcon,
  FolderIcon,
  InfoIcon,
  LayoutGridIcon,
  ListIcon,
  ListTodoIcon,
  PenLineIcon,
  RotateCcwIcon,
  SearchIcon,
  Trash2Icon,
  XIcon,
} from "@lucide/vue";
import { type TrashableKind, type TrashedItem, useTrashStore } from "@/stores/trash";
import { useConfirm } from "@/composables/ui/useConfirm";
import { useExplorerViewMode } from "@/composables/explorer/useExplorerViewMode";
import { formatRelativeTime } from "@/utils/formatRelativeTime";

const router = useRouter();
const trashStore = useTrashStore();
const { confirm } = useConfirm();
const { viewMode } = useExplorerViewMode();

const searchQuery = ref("");
const isInfoOpen = ref(false);
const infoContainerRef = ref<HTMLElement | null>(null);

function handleClickOutside(event: MouseEvent) {
  if (infoContainerRef.value && !infoContainerRef.value.contains(event.target as Node)) {
    isInfoOpen.value = false;
  }
}

const filteredItems = computed(() => {
  const query = searchQuery.value.trim().toLowerCase();
  if (!query) {
    return trashStore.trashedItems;
  }
  return trashStore.trashedItems.filter((item) => item.title.toLowerCase().includes(query));
});

function goBack() {
  router.back();
}

function itemIcon(kind: TrashableKind) {
  switch (kind) {
    case "folder":
      return FolderIcon;
    case "doc":
      return FileTextIcon;
    case "note":
      return PenLineIcon;
    case "todoList":
      return ListTodoIcon;
  }
}

function itemIconClass(kind: TrashableKind): string {
  switch (kind) {
    case "folder":
      return "text-rose-primary";
    case "doc":
      return "text-rose-type-doc";
    case "note":
      return "text-rose-type-note";
    case "todoList":
      return "text-rose-type-todo";
  }
}

function itemBgClass(kind: TrashableKind): string {
  switch (kind) {
    case "folder":
      return "bg-rose-primary-container";
    case "doc":
      return "bg-rose-type-doc-container";
    case "note":
      return "bg-rose-type-note-container";
    case "todoList":
      return "bg-rose-type-todo-container";
  }
}

function countdownBadgeClass(daysRemaining: number): string {
  if (daysRemaining <= 7) {
    return "bg-rose-error-container text-rose-on-error-container";
  }
  if (daysRemaining <= 14) {
    return "bg-rose-warning/15 text-rose-warning";
  }
  return "bg-rose-surface-alt text-rose-text-muted";
}

function formatLocation(path: string[]): string {
  if (!path || path.length === 0) {
    return "Files (Root)";
  }
  return path.join(" / ");
}

async function handleRestore(item: TrashedItem) {
  await trashStore.restoreItem(item.kind, item.id);
}

async function handleDeleteForever(item: TrashedItem) {
  const ok = await confirm({
    title: "Delete Forever",
    message: `Permanently delete "${item.title}"? This cannot be undone.`,
    confirmLabel: "Delete Forever",
  });
  if (ok) {
    await trashStore.deleteForever(item.kind, item.id);
  }
}

async function handleEmptyTrash() {
  const count = trashStore.trashedCount;
  const ok = await confirm({
    title: "Empty Trash",
    message: `Permanently delete all ${count} ${count === 1 ? "item" : "items"} in Trash? This cannot be undone.`,
    confirmLabel: "Empty Trash",
  });
  if (ok) {
    await trashStore.emptyTrash();
  }
}

onMounted(async () => {
  await trashStore.loadTrash();
  if (typeof window !== "undefined") {
    window.addEventListener("click", handleClickOutside);
  }
});

onUnmounted(() => {
  if (typeof window !== "undefined") {
    window.removeEventListener("click", handleClickOutside);
  }
});
</script>

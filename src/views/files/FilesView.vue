<!-- src/views/files/FilesView.vue -->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { FoldersIcon } from "@lucide/vue";
import FolderTree from "@/components/explorer/FolderTree.vue";
import MixedExplorerGrid, {
  type DisplayItem,
  type ItemKind,
} from "@/components/explorer/MixedExplorerGrid.vue";
import Breadcrumbs from "@/components/ui/Breadcrumbs.vue";
import FolderTreeDrawer from "@/components/explorer/FolderTreeDrawer.vue";
import MixedExplorerActions from "@/components/explorer/MixedExplorerActions.vue";
import type { Crumb } from "@/types/explorer";
import { useFoldersStore } from "@/stores/folders";
import { useTodosStore } from "@/stores/todos";
import { useDocsStore } from "@/stores/docs";
import { useNotesStore } from "@/stores/notes";
import { useSheetsStore } from "@/stores/sheets";
import { SHEETS_ENABLED } from "@/utils/features";
import FolderPickerModal, { type ItemDescriptor } from "@/components/ui/FolderPickerModal.vue";
import NameCollisionDialog from "@/components/ui/NameCollisionDialog.vue";
import VaultAuthView from "@/components/ui/VaultAuthView.vue";
import { useToast } from "@/composables/ui/useToast.ts";
import { useKeyboardShortcuts } from "@/composables/app/useKeyboardShortcuts.ts";
import { useVaultStore } from "@/stores/vault";
import { getErrorMessage } from "@/utils/error";

const { pathMatch } = defineProps<{ pathMatch?: string | string[] }>();

const route = useRoute();
const router = useRouter();
const foldersStore = useFoldersStore();
const todosStore = useTodosStore();
const docsStore = useDocsStore();
const notesStore = useNotesStore();
const sheetsStore = useSheetsStore();
const vaultStore = useVaultStore();
const { showToast } = useToast();

const isDrawerOpen = ref(false);
const listItemCounts = ref<Record<string, number>>({});
const explorerGridRef = ref<InstanceType<typeof MixedExplorerGrid> | null>(null);
const filesContainerRef = ref<HTMLElement | null>(null);
const mobileFilterBarRef = ref<HTMLElement | null>(null);
const shouldShiftFabUp = ref(false);
let filterLayoutObserver: ResizeObserver | null = null;
let activeLoadToken = 0;

function updateFabPosition() {
  const container = filesContainerRef.value;
  const pill = mobileFilterBarRef.value;
  if (!container || !pill) {
    shouldShiftFabUp.value = false;
    return;
  }
  // Reserve space for left margin (16px) + gap (12px) + FAB (40px) + right margin (20px)
  const reservedSpace = 88;
  shouldShiftFabUp.value = pill.scrollWidth > container.clientWidth - reservedSpace;
}

onMounted(() => {
  filterLayoutObserver = new ResizeObserver(updateFabPosition);
  if (filesContainerRef.value) filterLayoutObserver.observe(filesContainerRef.value);
  if (mobileFilterBarRef.value) filterLayoutObserver.observe(mobileFilterBarRef.value);
  updateFabPosition();
});

onBeforeUnmount(() => {
  filterLayoutObserver?.disconnect();
  filterLayoutObserver = null;
});

type FilesFilterMode = "all" | "doc" | "note" | "todo" | "sheet";
const VALID_FILTERS: FilesFilterMode[] = ["all", "doc", "note", "todo", "sheet"];

function parseFilterQuery(value: unknown): FilesFilterMode {
  if (typeof value === "string" && VALID_FILTERS.includes(value as FilesFilterMode)) {
    return value as FilesFilterMode;
  }
  return "all";
}

const filterMode = ref<FilesFilterMode>(parseFilterQuery(route.query.filter));

watch(
  () => route.query.filter,
  (nextFilter) => {
    filterMode.value = parseFilterQuery(nextFilter);
  },
);

const segments = computed(() =>
  Array.isArray(pathMatch) ? pathMatch : pathMatch ? [pathMatch] : [],
);

function resolveFolderId(segs: string[]): string | null | undefined {
  let cursor: string | null = null;
  for (const segment of segs) {
    const match = foldersStore.folders.find(
      (folder) => folder.parentId === cursor && folder.name.toLowerCase() === segment.toLowerCase(),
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

const currentFolderId = computed<string | null | undefined>(() => resolveFolderId(segments.value));

const currentFolder = computed(() => {
  if (!currentFolderId.value) {
    return null;
  }
  return foldersStore.folders.find((f) => f.id === currentFolderId.value);
});

const isVaultLocked = computed(() => currentFolder.value?.isVaulted && !vaultStore.isUnlocked);

const subfolders = computed(() => {
  if (currentFolderId.value === undefined) {
    return [];
  }
  return foldersStore.folders.filter((folder) => folder.parentId === currentFolderId.value);
});

const visibleLists = computed(() => {
  if (currentFolderId.value === undefined) {
    return [];
  }
  return todosStore.todoLists.filter((list) => list.folderId === currentFolderId.value);
});

const visibleDocs = computed(() => {
  if (currentFolderId.value === undefined) {
    return [];
  }
  return docsStore.docs.filter((doc) => doc.folderId === currentFolderId.value);
});

const visibleNotes = computed(() => {
  if (currentFolderId.value === undefined) {
    return [];
  }
  return notesStore.notes.filter((note) => note.folderId === currentFolderId.value);
});

const visibleSheets = computed(() => {
  if (!SHEETS_ENABLED || currentFolderId.value === undefined) {
    return [];
  }
  return sheetsStore.sheets.filter((sheet) => sheet.folderId === currentFolderId.value);
});

const crumbs = computed<Crumb[]>(() => {
  if (currentFolderId.value === undefined || currentFolderId.value === null) {
    return [];
  }
  const chain: Crumb[] = [];
  let cursor: string | null = currentFolderId.value;
  while (cursor !== null) {
    const folder = foldersStore.folders.find((candidate) => candidate.id === cursor);
    if (!folder) {
      break;
    }
    chain.unshift({ id: folder.id, name: folder.name });
    cursor = folder.parentId;
  }
  return chain;
});

function countChildrenOf(folderId: string): number {
  const subfolderCount = foldersStore.folders.filter(
    (folder) => folder.parentId === folderId,
  ).length;
  const listCount = todosStore.todoLists.filter((list) => list.folderId === folderId).length;
  const docCount = docsStore.docs.filter((doc) => doc.folderId === folderId).length;
  const noteCount = notesStore.notes.filter((note) => note.folderId === folderId).length;
  const sheetCount = SHEETS_ENABLED
    ? sheetsStore.sheets.filter((sheet) => sheet.folderId === folderId).length
    : 0;
  return subfolderCount + listCount + docCount + noteCount + sheetCount;
}

async function loadListItemCounts() {
  const entries = await Promise.all(
    visibleLists.value.map(
      async (list) => [list.id, await todosStore.getTodoCountForList(list.id)] as const,
    ),
  );
  listItemCounts.value = Object.fromEntries(entries);
}

async function loadCurrentFolder() {
  const token = ++activeLoadToken;
  try {
    await foldersStore.loadFolders();
    await todosStore.loadTodoLists();
    await docsStore.loadDocs();
    await notesStore.loadNotes();
    if (SHEETS_ENABLED) {
      await sheetsStore.loadSheets();
    }
  } catch (error: unknown) {
    console.error("Error loading items:", error);
    if (token === activeLoadToken) {
      showToast(getErrorMessage(error), "error");
    }
    return;
  }

  if (token !== activeLoadToken) {
    return;
  }

  const resolved = resolveFolderId(segments.value);
  if (resolved === undefined) {
    showToast("That folder no longer exists.", "error");
    router.replace("/files/folder");
    return;
  }
  await loadListItemCounts();
}

function navigateToFolder(id: string | null) {
  router.push({ name: "files-folder", params: { pathMatch: buildFolderPath(id) } });
}

function openItem(kind: ItemKind, id: string) {
  if (kind === "folder") {
    const folder = foldersStore.folders.find((candidate) => candidate.id === id);
    if (folder) {
      router.push({ name: "files-folder", params: { pathMatch: buildFolderPath(id) } });
    }
  } else if (kind === "doc") {
    const doc = docsStore.docs.find((candidate) => candidate.id === id);
    if (doc) {
      router.push({
        name: "files-doc",
        params: { pathMatch: [...buildFolderPath(doc.folderId), doc.title] },
      });
    }
  } else if (kind === "note") {
    const note = notesStore.notes.find((candidate) => candidate.id === id);
    if (note) {
      router.push({
        name: "files-note",
        params: { pathMatch: [...buildFolderPath(note.folderId), note.title] },
      });
    }
  } else if (kind === "todo") {
    const list = todosStore.todoLists.find((candidate) => candidate.id === id);
    if (list) {
      router.push({
        name: "files-list",
        params: { pathMatch: [...buildFolderPath(list.folderId), list.name] },
      });
    }
  } else if (kind === "sheet" && SHEETS_ENABLED) {
    router.push({ name: "sheets-sheet", params: { id } });
  }
}

async function handleCreateItem(kind: ItemKind, name: string) {
  try {
    if (kind === "folder") {
      await foldersStore.createFolder(name, currentFolderId.value ?? null, "mixed");
    } else if (kind === "todo") {
      await todosStore.createTodoList(name, currentFolderId.value ?? null);
      await loadListItemCounts();
    } else if (kind === "doc") {
      await docsStore.createDoc(name, currentFolderId.value ?? null);
    } else if (kind === "note") {
      const id = await notesStore.createNote(name, currentFolderId.value ?? null);
      openItem("note", id);
    } else if (kind === "sheet" && SHEETS_ENABLED) {
      const id = await sheetsStore.createSheet(name, currentFolderId.value ?? null);
      openItem("sheet", id);
    }
  } catch (error: unknown) {
    console.error("Error creating item:", error);
    showToast(getErrorMessage(error), "error");
  }
}

async function handleRenameItem(kind: ItemKind, id: string, name: string) {
  try {
    if (kind === "folder") {
      await foldersStore.renameFolder(id, name);
      if (id === currentFolderId.value) {
        navigateToFolder(id);
      }
    } else if (kind === "todo") {
      await todosStore.renameTodoList(id, name);
    } else if (kind === "doc") {
      await docsStore.updateDoc(id, { title: name.trim() || "Untitled" });
      await docsStore.loadDocs();
    } else if (kind === "note") {
      await notesStore.updateNote(id, { title: name.trim() || "Untitled" });
      await notesStore.loadNotes();
    } else if (kind === "sheet" && SHEETS_ENABLED) {
      await sheetsStore.updateSheet(id, { title: name.trim() || "Untitled sheet" });
    }
  } catch (error: unknown) {
    console.error("Error renaming item:", error);
    showToast(getErrorMessage(error), "error");
  }
}

async function handleTogglePinItem(kind: ItemKind, id: string) {
  try {
    if (kind === "todo") {
      await todosStore.togglePinTodoList(id);
    } else if (kind === "doc") {
      await docsStore.togglePinDoc(id);
    } else if (kind === "note") {
      await notesStore.togglePinNote(id);
    }
  } catch (error: unknown) {
    console.error("Failed to toggle pin:", error);
    showToast(getErrorMessage(error), "error");
  }
}

async function handleDeleteItem(kind: ItemKind, id: string) {
  try {
    if (kind === "folder") {
      await foldersStore.deleteFolder(id);
    } else if (kind === "todo") {
      await todosStore.deleteTodoList(id);
      await loadListItemCounts();
    } else if (kind === "doc") {
      await docsStore.deleteDoc(id);
    } else if (kind === "note") {
      await notesStore.deleteNote(id);
    } else if (kind === "sheet" && SHEETS_ENABLED) {
      await sheetsStore.deleteSheet(id);
    }
  } catch (error: unknown) {
    console.error("Error deleting item:", error);
    showToast(getErrorMessage(error), "error");
  }
}

function handleMobileSelect(id: string | null) {
  navigateToFolder(id);
  isDrawerOpen.value = false;
}

const isFolderPickerOpen = ref(false);

const itemsToMove = ref<ItemDescriptor[]>([]);

const isCollisionDialogOpen = ref(false);
const collisionInfo = ref<{
  kind: ItemKind;
  id: string;
  itemName: string;
  targetFolderId: string | null;
  targetFolderName: string;
  suggestedName: string;
} | null>(null);

function handleRequestMove(item: DisplayItem) {
  itemsToMove.value = [
    {
      id: item.id,
      kind: item.kind,
      name: item.name,
      parentId: item.parentId ?? currentFolderId.value ?? null,
      isVaulted: item.isVaulted,
    },
  ];
  isFolderPickerOpen.value = true;
}

async function performMove(
  kind: ItemKind,
  id: string,
  targetFolderId: string | null,
  newName?: string,
) {
  try {
    if (kind === "folder") {
      await foldersStore.moveFolder(id, targetFolderId, newName);
      if (
        currentFolderId.value &&
        (id === currentFolderId.value || foldersStore.isDescendantOf(currentFolderId.value, id))
      ) {
        navigateToFolder(currentFolderId.value);
      }
    } else if (kind === "todo") {
      await todosStore.moveTodoList(id, targetFolderId, newName);
    } else if (kind === "doc") {
      await docsStore.moveDoc(id, targetFolderId, newName);
    } else if (kind === "note") {
      await notesStore.moveNote(id, targetFolderId, newName);
    }
    const destName = targetFolderId
      ? (foldersStore.folders.find((f) => f.id === targetFolderId)?.name ?? "destination folder")
      : "Files (Root)";
    showToast(`Moved to ${destName}`, "success");
    await loadCurrentFolder();
  } catch (error: unknown) {
    const message = getErrorMessage(error);
    if (message.includes("already exists in the destination")) {
      console.warn("Item move collision detected; prompting user for resolution:", message);
      const itemToMove = itemsToMove.value.find((i) => i.id === id) || {
        kind,
        id,
        name: "Item",
        parentId: null,
      };
      const destName = targetFolderId
        ? (foldersStore.folders.find((f) => f.id === targetFolderId)?.name ?? "destination folder")
        : "Files (Root)";
      collisionInfo.value = {
        id,
        itemName: itemToMove.name,
        kind,
        suggestedName: `${itemToMove.name} (1)`,
        targetFolderId,
        targetFolderName: destName,
      };
      isCollisionDialogOpen.value = true;
    } else {
      console.error("Error moving item:", error);
      showToast(message, "error");
    }
  }
}

async function handleMoveItem(kind: ItemKind, id: string, targetFolderId: string | null) {
  const folderItem = foldersStore.folders.find((f) => f.id === id);
  const todoItem = todosStore.todoLists.find((t) => t.id === id);
  const docItem = docsStore.docs.find((d) => d.id === id);
  const noteItem = notesStore.notes.find((n) => n.id === id);
  const name = folderItem?.name || todoItem?.name || docItem?.title || noteItem?.title || "Item";

  itemsToMove.value = [
    {
      id,
      kind,
      name,
      parentId: currentFolderId.value ?? null,
    },
  ];
  await performMove(kind, id, targetFolderId);
}

async function handleSelectTarget(targetFolderId: string | null) {
  isFolderPickerOpen.value = false;
  for (const item of itemsToMove.value) {
    await performMove(item.kind, item.id, targetFolderId);
  }
}

async function handleCollisionConfirm(newName: string) {
  if (!collisionInfo.value) {
    return;
  }
  const { kind, id, targetFolderId } = collisionInfo.value;
  isCollisionDialogOpen.value = false;
  collisionInfo.value = null;
  await performMove(kind, id, targetFolderId, newName);
}

const displayItems = computed<DisplayItem[]>(() => {
  const items: DisplayItem[] = [];
  if (filterMode.value === "all") {
    for (const f of subfolders.value) {
      items.push({
        id: f.id,
        name: f.name,
        parentId: f.parentId,
        kind: "folder",
        itemCount: countChildrenOf(f.id),
        updatedAt: f.updatedAt,
        createdAt: f.createdAt,
        isVaulted: f.isVaulted,
      });
    }
  }
  if (filterMode.value === "all" || filterMode.value === "todo") {
    for (const l of visibleLists.value) {
      items.push({
        id: l.id,
        name: l.name,
        parentId: l.folderId,
        kind: "todo",
        itemCount: listItemCounts.value[l.id] ?? 0,
        updatedAt: l.updatedAt,
        createdAt: l.createdAt,
        isVaulted: l.isVaulted,
        pinnedAt: l.pinnedAt ?? null,
      });
    }
  }
  if (filterMode.value === "all" || filterMode.value === "doc") {
    for (const d of visibleDocs.value) {
      items.push({
        id: d.id,
        name: d.title,
        parentId: d.folderId,
        kind: "doc",
        updatedAt: d.updatedAt,
        createdAt: d.createdAt,
        isVaulted: d.isVaulted,
        pinnedAt: d.pinnedAt ?? null,
      });
    }
  }
  if (filterMode.value === "all" || filterMode.value === "note") {
    for (const n of visibleNotes.value) {
      items.push({
        id: n.id,
        name: n.title,
        parentId: n.folderId,
        kind: "note",
        thumbnail: n.thumbnail,
        updatedAt: n.updatedAt,
        createdAt: n.createdAt,
        isVaulted: n.isVaulted,
        pinnedAt: n.pinnedAt ?? null,
      });
    }
  }
  if (SHEETS_ENABLED && (filterMode.value === "all" || filterMode.value === "sheet")) {
    for (const s of visibleSheets.value) {
      items.push({
        id: s.id,
        name: s.title,
        parentId: s.folderId,
        kind: "sheet",
        updatedAt: s.updatedAt,
        createdAt: s.createdAt,
        isVaulted: s.isVaulted,
        pinnedAt: s.pinnedAt ?? null,
      });
    }
  }
  return items;
});

onMounted(loadCurrentFolder);
watch(() => pathMatch, loadCurrentFolder);

useKeyboardShortcuts([
  {
    key: "f",
    ctrl: true,
    shift: true,
    handler: () => explorerGridRef.value?.startCreate("folder"),
  },
  {
    key: "d",
    ctrl: true,
    shift: true,
    handler: () => explorerGridRef.value?.startCreate("doc"),
  },
  {
    key: "n",
    ctrl: true,
    shift: true,
    handler: () => explorerGridRef.value?.startCreate("note"),
  },
  {
    key: "l",
    ctrl: true,
    shift: true,
    handler: () => explorerGridRef.value?.startCreate("todo"),
  },
  ...(SHEETS_ENABLED
    ? [
        {
          key: "s",
          ctrl: true,
          shift: true,
          handler: () => explorerGridRef.value?.startCreate("sheet"),
        },
      ]
    : []),
]);
</script>
<template>
  <div ref="filesContainerRef" class="flex h-full relative">
    <aside
      v-if="!isVaultLocked"
      class="hidden md:block w-64 border-r border-rose-border p-4 overflow-y-auto shrink-0"
    >
      <h2 class="text-lg font-semibold text-rose-text mb-3">Folders</h2>
      <FolderTree
        :active-folder-id="currentFolderId ?? null"
        @select="navigateToFolder"
        @move-item="handleMoveItem"
      />
    </aside>

    <FolderTreeDrawer v-if="!isVaultLocked" :is-open="isDrawerOpen" @close="isDrawerOpen = false">
      <FolderTree
        :active-folder-id="currentFolderId ?? null"
        @select="handleMobileSelect"
        @move-item="handleMoveItem"
      />
    </FolderTreeDrawer>

    <main class="flex-1 p-4 md:p-6 overflow-y-auto min-w-0 pb-28 md:pb-6">
      <VaultAuthView v-if="isVaultLocked" @unlocked="loadCurrentFolder" />
      <template v-else>
        <div class="flex items-center justify-between gap-2 mb-4">
          <h1 class="text-2xl font-bold text-rose-text">Files</h1>

          <div class="flex items-center gap-2">
            <!-- Filter pills for large screens -->
            <div class="hidden md:flex items-center gap-0.5 bg-rose-surface-alt p-1 rounded-full">
              <button
                class="px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors"
                :class="
                  filterMode === 'all'
                    ? 'bg-rose-secondary-container text-rose-on-secondary-container font-semibold'
                    : 'text-rose-text-muted hover:text-rose-text'
                "
                @click="filterMode = 'all'"
              >
                All
              </button>
              <button
                class="px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors"
                :class="
                  filterMode === 'doc'
                    ? 'bg-rose-secondary-container text-rose-on-secondary-container font-semibold'
                    : 'text-rose-text-muted hover:text-rose-text'
                "
                @click="filterMode = 'doc'"
              >
                Docs
              </button>
              <button
                class="px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors"
                :class="
                  filterMode === 'note'
                    ? 'bg-rose-secondary-container text-rose-on-secondary-container font-semibold'
                    : 'text-rose-text-muted hover:text-rose-text'
                "
                @click="filterMode = 'note'"
              >
                Notes
              </button>
              <button
                class="px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors"
                :class="
                  filterMode === 'todo'
                    ? 'bg-rose-secondary-container text-rose-on-secondary-container font-semibold'
                    : 'text-rose-text-muted hover:text-rose-text'
                "
                @click="filterMode = 'todo'"
              >
                Lists
              </button>
              <button
                v-if="SHEETS_ENABLED"
                class="px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors"
                :class="
                  filterMode === 'sheet'
                    ? 'bg-rose-secondary-container text-rose-on-secondary-container font-semibold'
                    : 'text-rose-text-muted hover:text-rose-text'
                "
                @click="filterMode = 'sheet'"
              >
                Sheets
              </button>
            </div>

            <button
              class="md:hidden flex items-center gap-2 px-3 py-2 rounded-md bg-rose-surface-alt text-rose-text text-base shrink-0"
              @click="isDrawerOpen = true"
            >
              <FoldersIcon class="w-4 h-4" />
            </button>
            <MixedExplorerActions
              :shift-fab-up="shouldShiftFabUp"
              @create-folder="explorerGridRef?.startCreate('folder')"
              @create-todo="explorerGridRef?.startCreate('todo')"
              @create-note="explorerGridRef?.startCreate('note')"
              @create-doc="explorerGridRef?.startCreate('doc')"
              @create-sheet="explorerGridRef?.startCreate('sheet')"
            />
          </div>
        </div>
        <Breadcrumbs :crumbs="crumbs" @navigate="navigateToFolder" @move-item="handleMoveItem" />
        <MixedExplorerGrid
          ref="explorerGridRef"
          :items="displayItems"
          @open-item="openItem"
          @create-item="handleCreateItem"
          @rename-item="handleRenameItem"
          @delete-item="handleDeleteItem"
          @request-move="handleRequestMove"
          @move-item="handleMoveItem"
          @toggle-pin-item="handleTogglePinItem"
        />
      </template>
    </main>
    <!-- Mobile floating filter pills: side-by-side when space fits, centered below shifted FAB otherwise -->
    <div
      v-if="!isVaultLocked"
      class="md:hidden absolute bottom-4 z-20 flex"
      :class="shouldShiftFabUp ? 'inset-x-4 justify-center' : 'left-4 justify-start'"
    >
      <div
        ref="mobileFilterBarRef"
        class="flex items-center gap-1 whitespace-nowrap rounded-full border border-rose-border bg-rose-surface/85 p-1.5 shadow-lg backdrop-blur-md"
      >
        <button
          class="px-3 py-1.5 rounded-full text-xs font-medium transition-colors"
          :class="
            filterMode === 'all'
              ? 'bg-rose-primary text-white shadow'
              : 'text-rose-text hover:bg-rose-surface-alt'
          "
          @click="filterMode = 'all'"
        >
          All
        </button>
        <button
          class="px-3 py-1.5 rounded-full text-xs font-medium transition-colors"
          :class="
            filterMode === 'doc'
              ? 'bg-rose-primary text-white shadow'
              : 'text-rose-text hover:bg-rose-surface-alt'
          "
          @click="filterMode = 'doc'"
        >
          Docs
        </button>
        <button
          class="px-3 py-1.5 rounded-full text-xs font-medium transition-colors"
          :class="
            filterMode === 'note'
              ? 'bg-rose-primary text-white shadow'
              : 'text-rose-text hover:bg-rose-surface-alt'
          "
          @click="filterMode = 'note'"
        >
          Notes
        </button>
        <button
          class="px-3 py-1.5 rounded-full text-xs font-medium transition-colors"
          :class="
            filterMode === 'todo'
              ? 'bg-rose-primary text-white shadow'
              : 'text-rose-text hover:bg-rose-surface-alt'
          "
          @click="filterMode = 'todo'"
        >
          Lists
        </button>
        <button
          v-if="SHEETS_ENABLED"
          class="px-3 py-1.5 rounded-full text-xs font-medium transition-colors"
          :class="
            filterMode === 'sheet'
              ? 'bg-rose-primary text-white shadow'
              : 'text-rose-text hover:bg-rose-surface-alt'
          "
          @click="filterMode = 'sheet'"
        >
          Sheets
        </button>
      </div>
    </div>

    <!-- Move picker modal -->
    <FolderPickerModal
      :is-open="isFolderPickerOpen"
      :items-to-move="itemsToMove"
      @close="isFolderPickerOpen = false"
      @select-target="handleSelectTarget"
    />

    <!-- Collision dialog -->
    <NameCollisionDialog
      v-if="collisionInfo"
      :is-open="isCollisionDialogOpen"
      :item-name="collisionInfo.itemName"
      :target-folder-name="collisionInfo.targetFolderName"
      :suggested-name="collisionInfo.suggestedName"
      @close="
        isCollisionDialogOpen = false;
        collisionInfo = null;
      "
      @confirm="handleCollisionConfirm"
    />
  </div>
</template>

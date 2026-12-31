<!-- src/views/TodoListView.vue -->
<script setup lang="ts">
import { type Component, computed, nextTick, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import {
  ArrowLeftIcon,
  CalendarIcon,
  CheckIcon,
  ChevronsDownIcon,
  ChevronsUpIcon,
  CircleDashedIcon,
  EqualIcon,
  InfoIcon,
  KanbanIcon,
  ListIcon,
  MaximizeIcon,
  MinimizeIcon,
  MoreVerticalIcon,
  PencilIcon,
  PlusIcon,
  TrashIcon,
  XIcon,
} from "@lucide/vue";
import { useTodosStore } from "@/stores/todos";
import { useFoldersStore } from "@/stores/folders";
import { useSettingsStore } from "@/stores/settings";
import TodoKanbanBoard from "@/components/todos/TodoKanbanBoard.vue";
import { useConfirm } from "@/composables/ui/useConfirm.ts";
import { useToast } from "@/composables/ui/useToast.ts";
import { formatRelativeTime } from "@/utils/formatRelativeTime";
import type { Todo, TodoList, TodoStatus } from "@/db/types";
import { useFocusTrap } from "@vueuse/integrations/useFocusTrap";
import ContextMenu from "@/components/ui/ContextMenu.vue";
import RoseDropdown from "@/components/ui/RoseDropdown.vue";
import { useContextMenu, vLongPress } from "@/composables/ui/useContextMenu.ts";
import VaultAuthView from "@/components/ui/VaultAuthView.vue";
import TodoListIllustration from "@/assets/illustrations/todo-list.svg";
import { getErrorMessage } from "@/utils/error";
import { useDocumentTitle } from "@/composables/app/useDocumentTitle.ts";

const { pathMatch } = defineProps<{ pathMatch?: string | string[] }>();

const route = useRoute();
const router = useRouter();
const todosStore = useTodosStore();
const foldersStore = useFoldersStore();
const settingsStore = useSettingsStore();

const viewMode = computed<"list" | "board">(() =>
  route.query.view === "board" ? "board" : "list",
);

function setViewMode(mode: "list" | "board") {
  const nextQuery = { ...route.query };
  if (mode === "list") {
    delete nextQuery.view;
  } else {
    nextQuery.view = mode;
  }
  router.replace({ query: nextQuery });
}

const STATUS_DOT_CLASSES: Record<TodoStatus, string> = {
  todo: "bg-rose-text-muted/50",
  in_progress: "bg-rose-primary",
  done: "bg-rose-green",
};

const STATUS_ROW_CLASSES: Record<TodoStatus, string> = {
  todo: "bg-rose-surface",
  in_progress: "bg-rose-primary-container/50",
  done: "bg-rose-surface/65 opacity-75",
};

const statusOptions = computed(() =>
  settingsStore.todoStatuses.map((s) => ({
    value: s.id,
    label: s.label,
    dotClass: STATUS_DOT_CLASSES[s.id],
  })),
);
const { confirm } = useConfirm();
const { showToast } = useToast();

const segments = computed(() =>
  Array.isArray(pathMatch) ? pathMatch : pathMatch ? [pathMatch] : [],
);

const currentList = ref<TodoList | undefined>(undefined);
useDocumentTitle(() => currentList.value?.name || "Todos");
const isVaultLocked = ref(false);
const isRenaming = ref(false);
const renameValue = ref("");

const vFocus = {
  mounted: (el: HTMLElement) => el.focus(),
};

const newTodoTitle = ref("");
const detailTodo = ref<Todo | null>(null);
const isDetailEditMode = ref(false);
const detailEditTitle = ref("");
const detailEditPriority = ref<Todo["priority"]>(null);
const detailEditDueDate = ref<string>("");
const isDetailMaximized = ref(false);
const isInfoOpen = ref(false);
let activeLoadToken = 0;

const infoRef = ref<HTMLElement | null>(null);
const detailRef = ref<HTMLElement | null>(null);

const contextMenu = useContextMenu<Todo>();

function handleContextMenu(todo: Todo, event: MouseEvent | PointerEvent | HTMLElement) {
  contextMenu.open(todo, event);
}

const { activate: activateInfo, deactivate: deactivateInfo } = useFocusTrap(infoRef, {
  escapeDeactivates: false,
});
watch(infoRef, (el) => (el ? nextTick().then(() => activateInfo()) : deactivateInfo()));

const { activate: activateDetail, deactivate: deactivateDetail } = useFocusTrap(detailRef, {
  escapeDeactivates: false,
});
watch(detailRef, (el) => (el ? nextTick().then(() => activateDetail()) : deactivateDetail()));

const priorityOptions: { value: Todo["priority"]; label: string; icon: Component }[] = [
  { label: "None", value: null, icon: CircleDashedIcon },
  { label: "Low", value: "low", icon: ChevronsDownIcon },
  { label: "Medium", value: "medium", icon: EqualIcon },
  { label: "High", value: "high", icon: ChevronsUpIcon },
];

const totalCount = computed(() => todosStore.todos.length);
const completedCount = computed(
  () => todosStore.todos.filter((todo) => todo.status === "done").length,
);
const pendingCount = computed(() => totalCount.value - completedCount.value);

function resolveFolderId(segs: string[]): string | null | undefined {
  let cursor: string | null = null;
  for (const segment of segs) {
    const match = foldersStore.folders.find(
      (folder) =>
        folder.parentId === cursor &&
        (folder.type === "todo" || folder.type === "mixed") &&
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

function dateInputValue(dueDate: number | null): string {
  if (!dueDate) {
    return "";
  }
  return new Date(dueDate).toISOString().slice(0, 10);
}

async function loadList() {
  const token = ++activeLoadToken;
  try {
    await foldersStore.loadFolders("todo");
  } catch (error: unknown) {
    console.error("Error:", error);
    if (token === activeLoadToken) {
      showToast(getErrorMessage(error), "error");
    }
    return;
  }

  const segs = segments.value;
  if (segs.length === 0) {
    showToast("List not found.", "error");
    router.replace("/todos");
    return;
  }
  const folderSegments = segs.slice(0, -1);
  const listName = segs[segs.length - 1];
  const folderId = resolveFolderId(folderSegments);

  if (folderId === undefined) {
    showToast("That list no longer exists.", "error");
    router.replace("/todos");
    return;
  }

  try {
    await todosStore.loadTodoLists();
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

  const match = todosStore.todoLists.find(
    (list) => list.folderId === folderId && list.name.toLowerCase() === listName?.toLowerCase(),
  );

  if (!match) {
    showToast("That list no longer exists.", "error");
    router.replace({ name: "files-folder", params: { pathMatch: buildFolderPath(folderId) } });
    return;
  }

  currentList.value = match;
  todosStore.touchTodoList(match.id);

  isVaultLocked.value = false;
  try {
    await todosStore.loadTodos(match.id);
  } catch (error: unknown) {
    console.error("loadTodos Error:", error);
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
  if (!currentList.value) {
    router.push("/files/folder");
    return;
  }
  router.push({
    name: "files-folder",
    params: { pathMatch: buildFolderPath(currentList.value.folderId) },
  });
}

function startRenameList() {
  isRenaming.value = true;
  renameValue.value = currentList.value?.name ?? "";
}

async function confirmRenameList() {
  const name = renameValue.value.trim();
  if (name && currentList.value?.id) {
    try {
      await todosStore.renameTodoList(currentList.value.id, name);
      const updated = await todosStore.getTodoList(currentList.value.id);
      currentList.value = updated;
      if (updated) {
        router.replace({
          name: "files-list",
          params: { pathMatch: [...buildFolderPath(updated.folderId), updated.name] },
        });
      }
    } catch (error: unknown) {
      console.error("Error:", error);
      showToast(getErrorMessage(error), "error");
    }
  }
  isRenaming.value = false;
}

function cancelRenameList() {
  isRenaming.value = false;
}

async function handleCreateTodo() {
  if (!currentList.value) {
    return;
  }
  const title = newTodoTitle.value.trim();
  if (!title) {
    return;
  }
  try {
    await todosStore.createTodo(title, currentList.value.id);
    newTodoTitle.value = "";
  } catch (error: unknown) {
    console.error("Error:", error);
    showToast(getErrorMessage(error), "error");
  }
}

async function handleDeleteTodo(id: string, title: string) {
  const confirmed = await confirm({
    confirmLabel: "Delete",
    message: `Delete "${title}"?`,
    title: "Delete todo",
  });
  if (!confirmed) {
    return;
  }
  try {
    await todosStore.deleteTodo(id);
    showToast(`Deleted "${title}"`, "info");
  } catch (error: unknown) {
    console.error("Error:", error);
    showToast(getErrorMessage(error), "error");
  }
}

function openDetail(todo: Todo) {
  detailTodo.value = todo;
  isDetailEditMode.value = false;
  isDetailMaximized.value = false;
}

function closeDetail() {
  detailTodo.value = null;
  isDetailEditMode.value = false;
  isDetailMaximized.value = false;
}

function startDetailEdit() {
  if (!detailTodo.value) {
    return;
  }
  isDetailEditMode.value = true;
  detailEditTitle.value = detailTodo.value.title;
  detailEditPriority.value = detailTodo.value.priority;
  detailEditDueDate.value = dateInputValue(detailTodo.value.dueDate);
}

async function saveDetailEdit() {
  if (!detailTodo.value) {
    return;
  }
  const title = detailEditTitle.value.trim();
  if (!title) {
    return;
  }

  const timestamp = detailEditDueDate.value ? new Date(detailEditDueDate.value).getTime() : null;

  try {
    await todosStore.updateTodo(detailTodo.value.id, {
      title,
      priority: detailEditPriority.value,
      dueDate: timestamp,
    });
    // Update local detail view so it reflects changes immediately in view mode
    const updated = todosStore.todos.find((todo) => todo.id === detailTodo.value!.id);
    if (updated) {
      detailTodo.value = updated;
    }
    isDetailEditMode.value = false;
  } catch (error: unknown) {
    console.error("Error:", error);
    showToast(getErrorMessage(error), "error");
  }
}

async function setPriority(id: string, priority: Todo["priority"]) {
  try {
    await todosStore.updateTodo(id, { priority });
  } catch (error: unknown) {
    console.error("Error:", error);
    showToast(getErrorMessage(error), "error");
  }
}

async function setDueDate(id: string, value: string) {
  const timestamp = value ? new Date(value).getTime() : null;
  try {
    await todosStore.updateTodo(id, { dueDate: timestamp });
  } catch (error: unknown) {
    console.error("Error:", error);
    showToast(getErrorMessage(error), "error");
  }
}

function handleMenuEdit() {
  const todo = contextMenu.activeItem.value;
  if (!todo) {
    return;
  }
  contextMenu.close();
  openDetail(todo);
  startDetailEdit();
}

async function handleMenuDelete() {
  const todo = contextMenu.activeItem.value;
  if (!todo) {
    return;
  }
  contextMenu.close();
  await handleDeleteTodo(todo.id, todo.title);
}

onMounted(loadList);
watch(() => pathMatch, loadList);
</script>

<template>
  <VaultAuthView v-if="isVaultLocked" @unlocked="loadList" />
  <template v-else>
    <div class="flex flex-col h-full">
      <div class="flex-1 overflow-y-auto overflow-x-hidden p-4 md:p-6 pb-32 md:pb-6">
        <div class="flex items-center gap-3 mb-6 group">
          <button
            class="flex items-center justify-center p-1.5 rounded text-rose-text-muted hover:text-rose-text hover:bg-rose-surface-alt transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary shrink-0"
            @click="goBack"
            aria-label="Back to folder"
          >
            <ArrowLeftIcon class="w-5 h-5" />
          </button>

          <input
            v-if="isRenaming"
            v-model="renameValue"
            type="text"
            v-focus
            aria-label="Rename list"
            class="flex-1 min-w-0 text-2xl font-bold bg-transparent border-b-2 border-rose-primary text-rose-text focus:outline-none"
            @keyup.enter="confirmRenameList"
            @keyup.escape="cancelRenameList"
            @blur="confirmRenameList"
          />
          <template v-else>
            <h1 class="text-2xl font-bold text-rose-text truncate">{{ currentList?.name }}</h1>
            <button
              type="button"
              class="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 text-rose-text-muted hover:text-rose-primary transition-opacity shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary rounded p-1.5"
              aria-label="Rename list"
              @click="startRenameList"
            >
              <PencilIcon class="w-4 h-4" />
            </button>
          </template>

          <div
            class="ml-auto flex items-center gap-0.5 rounded-full bg-rose-surface-alt p-1 shrink-0"
            role="group"
            aria-label="Todo view mode"
          >
            <button
              type="button"
              :aria-pressed="viewMode === 'list'"
              aria-label="List view"
              class="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-medium transition-colors motion-reduce:transition-none"
              :class="
                viewMode === 'list'
                  ? 'bg-rose-secondary-container text-rose-on-secondary-container font-semibold'
                  : 'text-rose-text-muted hover:text-rose-text'
              "
              @click="setViewMode('list')"
            >
              <ListIcon class="w-3.5 h-3.5" />
              <span class="hidden sm:inline">List</span>
            </button>
            <button
              type="button"
              :aria-pressed="viewMode === 'board'"
              aria-label="Board view"
              class="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-medium transition-colors motion-reduce:transition-none"
              :class="
                viewMode === 'board'
                  ? 'bg-rose-secondary-container text-rose-on-secondary-container font-semibold'
                  : 'text-rose-text-muted hover:text-rose-text'
              "
              @click="setViewMode('board')"
            >
              <KanbanIcon class="w-3.5 h-3.5" />
              <span class="hidden sm:inline">Board</span>
            </button>
          </div>

          <button
            class="text-rose-text-muted hover:text-rose-primary transition-colors shrink-0 p-1.5 rounded"
            title="List info"
            aria-label="List info"
            @click="isInfoOpen = true"
          >
            <InfoIcon class="w-5 h-5" />
          </button>
        </div>

        <div class="hidden md:flex items-center gap-2.5 mb-5">
          <input
            v-model="newTodoTitle"
            type="text"
            aria-label="Add a todo"
            placeholder="Add a todo..."
            class="flex-1 px-5 py-3 rounded-full bg-rose-surface text-sm text-rose-text placeholder:text-rose-text-muted border border-transparent focus:border-rose-primary/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary/30 transition-colors motion-reduce:transition-none"
            @keyup.enter="handleCreateTodo"
          />
          <button
            type="button"
            aria-label="Create todo"
            class="w-11 h-11 rounded-full bg-rose-primary text-rose-on-primary hover:bg-rose-primary-hover transition-colors motion-reduce:transition-none flex items-center justify-center shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary"
            @click="handleCreateTodo"
          >
            <PlusIcon class="w-5 h-5" />
          </button>
        </div>

        <div
          v-if="todosStore.todos.length === 0"
          class="flex flex-col items-center justify-center min-h-[50vh] text-center"
        >
          <img
            :src="TodoListIllustration"
            alt="No todos"
            class="w-48 md:w-56 h-auto mb-6 opacity-70 select-none pointer-events-none"
          />
          <p class="text-base text-rose-text-muted italic">No todos yet. Add one to get started.</p>
        </div>

        <TodoKanbanBoard
          v-else-if="viewMode === 'board'"
          :todos="todosStore.sortedTodos"
          :statuses="settingsStore.todoStatuses"
          @change-status="(id: string, status: TodoStatus) => todosStore.setTodoStatus(id, status)"
          @open-menu="(todo, target) => handleContextMenu(todo, target)"
          @open-detail="(todo) => openDetail(todo)"
        />

        <div v-else class="flex flex-col gap-0.5 rounded-2xl overflow-hidden">
          <div
            v-for="todo in todosStore.sortedTodos"
            :key="todo.id"
            class="flex flex-wrap sm:flex-nowrap items-center gap-x-3 gap-y-2 px-5 py-4 rounded-md hover:bg-rose-surface-alt/80 transition-colors duration-150 motion-reduce:transition-none"
            :class="STATUS_ROW_CLASSES[todo.status]"
            v-long-press="(e: PointerEvent | MouseEvent) => handleContextMenu(todo, e)"
          >
            <!-- Title & Metadata (Title scanned first, due date beneath as quieter metadata) -->
            <div
              class="flex-1 min-w-[calc(100%-3rem)] sm:min-w-0 flex flex-col gap-1 cursor-pointer group/item outline-none focus-visible:ring-2 focus-visible:ring-rose-primary rounded"
              role="button"
              tabindex="0"
              aria-label="View todo details"
              @click="openDetail(todo)"
              @keydown.enter.prevent="openDetail(todo)"
              @keydown.space.prevent="openDetail(todo)"
            >
              <span
                class="text-sm font-medium line-clamp-3 transition-colors"
                :class="
                  todo.status === 'done'
                    ? 'text-rose-text-muted line-through'
                    : 'text-rose-text group-hover/item:text-rose-primary'
                "
              >
                {{ todo.title }}
              </span>
              <div v-if="todo.priority || todo.dueDate" class="hidden sm:flex items-center gap-2">
                <span
                  v-if="todo.priority"
                  class="text-xs font-medium px-2.5 py-0.5 rounded-full flex items-center gap-1 capitalize"
                  :class="{
                    'bg-rose-error/15 text-rose-error': todo.priority === 'high',
                    'bg-rose-warning/15 text-rose-warning': todo.priority === 'medium',
                    'bg-rose-info/15 text-rose-info': todo.priority === 'low',
                  }"
                >
                  <component
                    :is="priorityOptions.find((o) => o.value === todo.priority)?.icon"
                    class="w-3 h-3"
                  />
                  {{ todo.priority }}
                </span>
                <span
                  v-if="todo.dueDate"
                  class="text-xs text-rose-text-muted flex items-center gap-1"
                >
                  <CalendarIcon class="w-3 h-3" /> {{ formatRelativeTime(todo.dueDate) }}
                </span>
              </div>
            </div>

            <!-- Overflow menu (Row 1 right on mobile, far right on desktop) -->
            <button
              type="button"
              class="order-2 sm:order-3 p-2 rounded-full text-rose-text-muted hover:text-rose-primary hover:bg-rose-surface-overlay shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary transition-colors duration-150 motion-reduce:transition-none"
              aria-label="Todo options"
              @click.stop="handleContextMenu(todo, $event.currentTarget as HTMLElement)"
            >
              <MoreVerticalIcon class="w-4 h-4" />
            </button>

            <!-- Row 2 on mobile: metadata + status dropdown -->
            <div
              class="order-3 sm:order-2 flex items-center justify-between gap-2 w-full sm:w-auto shrink-0"
            >
              <div v-if="todo.priority || todo.dueDate" class="flex sm:hidden items-center gap-2">
                <span
                  v-if="todo.priority"
                  class="text-xs font-medium px-2 py-0.5 rounded-full flex items-center gap-1"
                  :class="{
                    'bg-red-500/15 text-red-400': todo.priority === 'high',
                    'bg-amber-500/15 text-amber-400': todo.priority === 'medium',
                    'bg-sky-500/15 text-sky-400': todo.priority === 'low',
                  }"
                >
                  <component
                    :is="priorityOptions.find((o) => o.value === todo.priority)?.icon"
                    class="w-3 h-3"
                  />
                  {{ todo.priority }}
                </span>
                <span
                  v-if="todo.dueDate"
                  class="text-xs text-rose-text-muted flex items-center gap-1"
                >
                  <CalendarIcon class="w-3 h-3" /> {{ formatRelativeTime(todo.dueDate) }}
                </span>
              </div>
              <div v-else class="sm:hidden" />

              <RoseDropdown
                :model-value="todo.status"
                :options="statusOptions"
                :aria-label="`Status for ${todo.title}`"
                @update:model-value="(val) => todosStore.setTodoStatus(todo.id, val)"
              />
            </div>
          </div>
        </div>
      </div>

      <div
        class="md:hidden fixed bottom-16 left-0 right-0 px-4 py-3 bg-rose-bg/95 backdrop-blur-md flex items-center gap-2.5 z-20"
      >
        <input
          v-model="newTodoTitle"
          type="text"
          aria-label="Add a todo"
          placeholder="Add a todo..."
          class="flex-1 px-5 py-3 rounded-full bg-rose-surface text-sm text-rose-text placeholder:text-rose-text-muted border border-transparent focus:border-rose-primary/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary/30"
          @keyup.enter="handleCreateTodo"
        />
        <button
          type="button"
          aria-label="Create todo"
          class="w-11 h-11 rounded-full bg-rose-primary text-rose-on-primary hover:bg-rose-primary-hover transition-colors flex items-center justify-center shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary"
          @click="handleCreateTodo"
        >
          <PlusIcon class="w-5 h-5" />
        </button>
      </div>

      <!-- Per-todo action context menu -->
      <ContextMenu
        :is-open="contextMenu.isOpen.value"
        :x="contextMenu.x.value"
        :y="contextMenu.y.value"
        @close="contextMenu.close()"
      >
        <div v-if="contextMenu.activeItem.value" class="w-72 flex flex-col">
          <div v-if="viewMode === 'board'" class="px-4 py-3 mb-1 border-b border-rose-border">
            <p id="popover-move-label" class="text-sm font-medium text-rose-text-muted mb-2">
              Move to…
            </p>
            <div
              class="flex flex-wrap gap-1.5"
              role="radiogroup"
              aria-labelledby="popover-move-label"
            >
              <button
                v-for="opt in settingsStore.todoStatuses"
                :key="opt.id"
                type="button"
                role="radio"
                :aria-checked="contextMenu.activeItem.value.status === opt.id"
                class="flex-1 min-w-fit px-2.5 py-1.5 rounded-lg text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary"
                :class="
                  contextMenu.activeItem.value.status === opt.id
                    ? 'bg-rose-primary text-white shadow-sm'
                    : 'bg-rose-surface-alt text-rose-text-muted hover:text-rose-text'
                "
                @click="
                  () => {
                    const id = contextMenu.activeItem.value?.id;
                    if (id) todosStore.setTodoStatus(id, opt.id);
                    contextMenu.close();
                  }
                "
              >
                {{ opt.label }}
              </button>
            </div>
          </div>

          <div class="px-3 py-2.5">
            <p id="popover-priority-label" class="text-sm font-semibold text-rose-text-muted mb-2">
              Priority
            </p>
            <div class="flex gap-1" role="radiogroup" aria-labelledby="popover-priority-label">
              <button
                v-for="opt in priorityOptions"
                :key="opt.label"
                role="radio"
                :aria-checked="contextMenu.activeItem.value.priority === opt.value"
                class="flex-1 flex items-center justify-center gap-1 text-sm py-1.5 px-2 rounded-full transition-colors font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary"
                :class="[
                  contextMenu.activeItem.value.priority === opt.value
                    ? {
                        'bg-rose-secondary-container text-rose-on-secondary-container':
                          opt.value === null,
                        'bg-rose-info/20 text-rose-info': opt.value === 'low',
                        'bg-rose-warning/20 text-rose-warning': opt.value === 'medium',
                        'bg-rose-error-container text-rose-on-error-container':
                          opt.value === 'high',
                      }
                    : 'bg-rose-surface-alt text-rose-text-muted hover:text-rose-text hover:bg-rose-surface-overlay',
                ]"
                @click="setPriority(contextMenu.activeItem.value.id, opt.value)"
              >
                <component :is="opt.icon" class="w-3.5 h-3.5" />
                {{ opt.label }}
              </button>
            </div>
          </div>

          <div class="px-3 py-2.5">
            <label
              for="popover-due-date"
              class="text-sm font-semibold text-rose-text-muted mb-2 flex items-center gap-1.5"
            >
              <CalendarIcon class="w-3.5 h-3.5" /> Due date
            </label>
            <input
              type="date"
              id="popover-due-date"
              class="w-full text-sm px-3 py-2 rounded-xl border border-transparent bg-rose-surface-alt text-rose-text focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary transition-colors cursor-pointer"
              :value="dateInputValue(contextMenu.activeItem.value.dueDate)"
              @change="
                setDueDate(
                  contextMenu.activeItem.value.id,
                  ($event.target as HTMLInputElement).value,
                )
              "
            />
          </div>

          <button
            class="flex items-center gap-2.5 w-full text-left px-3 py-2.5 rounded-xl text-sm text-rose-text hover:bg-rose-surface-overlay transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-rose-primary"
            @click="handleMenuEdit()"
          >
            <PencilIcon class="w-4 h-4" /> Edit
          </button>
          <button
            v-if="!contextMenu.activeItem.value?.isVaulted"
            class="flex items-center gap-2.5 w-full text-left px-3 py-2.5 rounded-xl text-sm text-rose-error hover:bg-rose-error/10 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-rose-error"
            @click="handleMenuDelete()"
          >
            <TrashIcon class="w-4 h-4" /> Delete
          </button>
        </div>
      </ContextMenu>

      <!-- List properties / info panel -->
      <Teleport to="body">
        <Transition
          enter-active-class="transition-opacity duration-200"
          enter-from-class="opacity-0"
          enter-to-class="opacity-100"
          leave-active-class="transition-opacity duration-200"
          leave-from-class="opacity-100"
          leave-to-class="opacity-0"
        >
          <div
            v-if="isInfoOpen"
            role="dialog"
            aria-modal="true"
            aria-labelledby="info-dialog-title"
            ref="infoRef"
            class="fixed inset-0 z-210 bg-black/40 backdrop-blur-sm flex items-center justify-center px-4"
            @click.self="settingsStore.closeModalOnBackdrop && (isInfoOpen = false)"
            @keydown.escape="isInfoOpen = false"
          >
            <div class="bg-rose-surface-elevated rounded-3xl shadow-2xl w-full max-w-sm p-6">
              <div class="flex items-center justify-between mb-4">
                <h3 id="info-dialog-title" class="text-lg font-semibold text-rose-text">
                  List properties
                </h3>
                <button
                  type="button"
                  aria-label="Close properties"
                  class="text-rose-text-muted hover:text-rose-text focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary rounded p-0.5"
                  @click="isInfoOpen = false"
                >
                  <XIcon class="w-5 h-5" />
                </button>
              </div>
              <dl class="space-y-3 text-sm">
                <div class="flex justify-between">
                  <dt class="text-rose-text-muted">Name</dt>
                  <dd class="text-rose-text font-medium truncate max-w-48">
                    {{ currentList?.name }}
                  </dd>
                </div>
                <div class="flex justify-between">
                  <dt class="text-rose-text-muted">Total items</dt>
                  <dd class="text-rose-text font-medium">{{ totalCount }}</dd>
                </div>
                <div class="flex justify-between">
                  <dt class="text-rose-text-muted">Completed</dt>
                  <dd class="text-rose-text font-medium">{{ completedCount }}</dd>
                </div>
                <div class="flex justify-between">
                  <dt class="text-rose-text-muted">Pending</dt>
                  <dd class="text-rose-text font-medium">{{ pendingCount }}</dd>
                </div>
                <div class="flex justify-between">
                  <dt class="text-rose-text-muted">Created</dt>
                  <dd class="text-rose-text font-medium">
                    {{ currentList?.createdAt ? formatRelativeTime(currentList.createdAt) : "—" }}
                  </dd>
                </div>
                <div class="flex justify-between">
                  <dt class="text-rose-text-muted">Last modified</dt>
                  <dd class="text-rose-text font-medium">
                    {{ currentList?.updatedAt ? formatRelativeTime(currentList.updatedAt) : "—" }}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </Transition>
      </Teleport>
      <!-- Detail / Edit Dialog -->
      <Teleport to="body">
        <Transition
          enter-active-class="transition-opacity duration-200"
          enter-from-class="opacity-0"
          enter-to-class="opacity-100"
          leave-active-class="transition-opacity duration-200"
          leave-from-class="opacity-100"
          leave-to-class="opacity-0"
        >
          <div
            v-if="detailTodo"
            role="dialog"
            aria-modal="true"
            aria-labelledby="detail-dialog-title"
            ref="detailRef"
            class="fixed inset-0 z-210 bg-black/40 backdrop-blur-sm flex items-center justify-center px-4"
            @click.self="settingsStore.closeModalOnBackdrop && closeDetail()"
            @keydown.escape="closeDetail"
          >
            <div
              class="bg-rose-surface-elevated shadow-2xl w-full flex flex-col transition-all duration-200 motion-reduce:transition-none"
              :class="[
                isDetailMaximized
                  ? 'max-w-none h-full max-h-none rounded-none p-6 md:p-10'
                  : 'max-w-md max-h-[85vh] rounded-3xl p-6',
              ]"
            >
              <div class="flex items-center justify-between mb-4 shrink-0">
                <h3 id="detail-dialog-title" class="text-lg font-semibold text-rose-text">
                  {{ isDetailEditMode ? "Edit todo" : "Todo details" }}
                </h3>
                <div class="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Toggle maximize"
                    class="text-rose-text-muted hover:text-rose-text hover:bg-rose-surface-overlay focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary rounded-full p-2 transition-colors"
                    @click="isDetailMaximized = !isDetailMaximized"
                  >
                    <MinimizeIcon v-if="isDetailMaximized" class="w-5 h-5" />
                    <MaximizeIcon v-else class="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Close details"
                    class="text-rose-text-muted hover:text-rose-text hover:bg-rose-surface-overlay focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary rounded-full p-2 transition-colors"
                    @click="closeDetail"
                  >
                    <XIcon class="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div class="overflow-y-auto flex-1 pr-2">
                <template v-if="!isDetailEditMode">
                  <div class="mb-4">
                    <p class="text-rose-text whitespace-pre-wrap wrap-break-word text-lg">
                      {{ detailTodo.title }}
                    </p>
                  </div>

                  <dl class="space-y-4">
                    <div>
                      <dt
                        class="text-sm font-medium text-rose-text-muted mb-1 flex items-center gap-1.5"
                      >
                        <CalendarIcon class="w-4 h-4" /> Due date
                      </dt>
                      <dd class="text-base text-rose-text">
                        {{
                          detailTodo.dueDate
                            ? new Date(detailTodo.dueDate).toLocaleDateString(undefined, {
                                weekday: "long",
                                year: "numeric",
                                month: "long",
                                day: "numeric",
                              })
                            : "No due date"
                        }}
                      </dd>
                    </div>

                    <div>
                      <dt class="text-sm font-medium text-rose-text-muted mb-1">Priority</dt>
                      <dd>
                        <span
                          class="inline-flex items-center gap-1.5 text-sm font-medium px-2.5 py-1 rounded-full"
                          :class="{
                            'bg-rose-surface-alt text-rose-text': !detailTodo.priority,
                            'bg-sky-500/15 text-sky-400': detailTodo.priority === 'low',
                            'bg-amber-500/15 text-amber-400': detailTodo.priority === 'medium',
                            'bg-red-500/15 text-red-400': detailTodo.priority === 'high',
                          }"
                        >
                          <component
                            :is="
                              priorityOptions.find((o) => o.value === detailTodo?.priority)?.icon
                            "
                            class="w-4 h-4"
                          />
                          {{
                            detailTodo.priority
                              ? detailTodo.priority.charAt(0).toUpperCase() +
                                detailTodo.priority.slice(1)
                              : "None"
                          }}
                        </span>
                      </dd>
                    </div>
                  </dl>
                </template>

                <template v-else>
                  <div class="flex flex-col h-full gap-4 pb-2">
                    <div class="flex-1 flex flex-col min-h-32">
                      <label
                        for="detail-edit-title"
                        class="block text-sm font-medium text-rose-text-muted mb-1"
                        >Content</label
                      >
                      <textarea
                        v-model="detailEditTitle"
                        id="detail-edit-title"
                        class="w-full flex-1 px-4 py-3 rounded-xl bg-rose-surface-alt border border-transparent focus:border-rose-primary focus:bg-rose-surface text-sm text-rose-text focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary/30 resize-none transition-colors"
                      ></textarea>
                    </div>

                    <div>
                      <label
                        for="detail-edit-due-date"
                        class="text-sm font-semibold text-rose-text-muted mb-1.5 flex items-center gap-1.5"
                      >
                        <CalendarIcon class="w-3.5 h-3.5" /> Due date
                      </label>
                      <input
                        type="date"
                        id="detail-edit-due-date"
                        v-model="detailEditDueDate"
                        class="w-full text-sm px-3.5 py-2.5 rounded-xl border border-transparent bg-rose-surface-alt focus:border-rose-primary focus:bg-rose-surface text-rose-text focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary/30 transition-colors"
                      />
                    </div>

                    <div>
                      <p
                        id="detail-edit-priority-label"
                        class="block text-sm font-semibold text-rose-text-muted mb-1.5"
                      >
                        Priority
                      </p>
                      <div
                        class="flex gap-1.5"
                        role="radiogroup"
                        aria-labelledby="detail-edit-priority-label"
                      >
                        <button
                          v-for="opt in priorityOptions"
                          :key="opt.label"
                          type="button"
                          role="radio"
                          :aria-checked="detailEditPriority === opt.value"
                          class="flex-1 flex items-center justify-center gap-1 text-sm py-2 px-2.5 rounded-full transition-colors font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary"
                          :class="[
                            detailEditPriority === opt.value
                              ? {
                                  'bg-rose-secondary-container text-rose-on-secondary-container':
                                    opt.value === null,
                                  'bg-rose-info/20 text-rose-info': opt.value === 'low',
                                  'bg-rose-warning/20 text-rose-warning': opt.value === 'medium',
                                  'bg-rose-error-container text-rose-on-error-container':
                                    opt.value === 'high',
                                }
                              : 'bg-rose-surface-alt text-rose-text-muted hover:bg-rose-surface-overlay hover:text-rose-text',
                          ]"
                          @click="detailEditPriority = opt.value"
                        >
                          <component :is="opt.icon" class="w-3.5 h-3.5" />
                          {{ opt.label }}
                        </button>
                      </div>
                    </div>
                  </div>
                </template>
              </div>

              <div class="mt-6 pt-2 flex justify-end gap-2 shrink-0">
                <template v-if="!isDetailEditMode">
                  <button
                    type="button"
                    class="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium bg-rose-secondary-container text-rose-on-secondary-container hover:opacity-90 active:scale-95 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary"
                    @click="startDetailEdit"
                  >
                    <PencilIcon class="w-4 h-4" /> Edit
                  </button>
                </template>
                <template v-else>
                  <button
                    type="button"
                    class="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-sm font-medium text-rose-text hover:bg-rose-surface-overlay active:scale-95 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary"
                    @click="isDetailEditMode = false"
                  >
                    <XIcon class="w-4 h-4" /> Cancel
                  </button>
                  <button
                    type="button"
                    class="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-sm font-medium bg-rose-primary text-rose-on-primary hover:bg-rose-primary-hover active:scale-95 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary"
                    @click="saveDetailEdit"
                  >
                    <CheckIcon class="w-4 h-4" /> Save
                  </button>
                </template>
              </div>
            </div>
          </div>
        </Transition>
      </Teleport>
    </div>
  </template>
</template>

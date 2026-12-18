<!-- src/components/todos/TodoReadOnlyViewer.vue -->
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
      <p class="text-sm">Loading task list preview…</p>
    </div>

    <!-- Vault Locked state -->
    <VaultLockedPlaceholder v-else-if="isVaultLocked" @unlocked="handleVaultUnlocked" />

    <!-- Error / Trashed state -->
    <div v-else-if="error" class="flex flex-col items-center justify-center py-16 text-center">
      <div
        class="w-12 h-12 rounded-full bg-rose-surface-alt flex items-center justify-center text-rose-text-muted mb-3"
      >
        <CheckSquareIcon class="w-6 h-6" />
      </div>
      <h3 class="text-base font-semibold mb-1">List Unavailable</h3>
      <p class="text-sm text-rose-text-muted max-w-sm mb-4">{{ error }}</p>
    </div>

    <!-- List content -->
    <div v-else class="max-w-2xl mx-auto">
      <div class="mb-4 pb-3 border-b border-rose-border flex items-center justify-between">
        <div class="flex items-center gap-2">
          <CheckSquareIcon class="w-5 h-5 text-rose-primary shrink-0" />
          <h2 class="text-lg font-bold truncate">{{ listTitle || "Todo list" }}</h2>
        </div>
        <span
          class="text-xs px-2 py-0.5 rounded-full bg-rose-surface border border-rose-border text-rose-text-muted shrink-0"
        >
          Interactive tasks
        </span>
      </div>

      <!-- Progress bar -->
      <div
        v-if="todos.length > 0"
        class="mb-5 bg-rose-surface p-3 rounded-lg border border-rose-border"
      >
        <div class="flex justify-between text-xs text-rose-text-muted mb-1.5 font-medium">
          <span>{{ completedCount }} of {{ todos.length }} completed</span>
          <span>{{ Math.round((completedCount / todos.length) * 100) }}%</span>
        </div>
        <div class="h-1.5 w-full bg-rose-border rounded-full overflow-hidden">
          <div
            class="h-full bg-rose-primary rounded-full transition-all duration-300"
            :style="{ width: `${(completedCount / todos.length) * 100}%` }"
          ></div>
        </div>
      </div>

      <!-- Tasks list -->
      <div v-if="todos.length === 0" class="py-12 text-center text-rose-text-muted text-sm italic">
        No tasks in this list yet.
      </div>
      <div v-else class="flex flex-col gap-2">
        <div
          v-for="todo in sortedTodos"
          :key="todo.id"
          class="flex items-center gap-3 p-3 rounded-lg border border-rose-border bg-rose-surface hover:bg-rose-surface-alt/50 transition-colors"
        >
          <input
            type="checkbox"
            :checked="todo.status === 'done'"
            @change="handleToggle(todo.id)"
            class="w-4 h-4 rounded border-rose-border text-rose-primary focus:ring-rose-primary cursor-pointer shrink-0"
          />
          <span
            class="text-sm text-rose-text flex-1 select-text"
            :class="{ 'line-through text-rose-text-muted': todo.status === 'done' }"
          >
            {{ todo.title }}
          </span>

          <span
            v-if="todo.priority"
            class="text-xs px-1.5 py-0.5 rounded uppercase font-bold shrink-0"
            :class="priorityBadgeClass(todo.priority)"
          >
            {{ todo.priority }}
          </span>

          <span v-if="todo.dueDate" class="text-xs text-rose-text-muted shrink-0">
            {{ formatRelativeTime(todo.dueDate) }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { CheckSquareIcon } from "@lucide/vue";
import { useTodosStore } from "@/stores/todos";
import { formatRelativeTime } from "@/utils/formatRelativeTime";
import { getErrorMessage } from "@/utils/error";
import VaultLockedPlaceholder from "@/components/workspace/VaultLockedPlaceholder.vue";

const props = defineProps<{
  listId: string;
  title?: string;
}>();

const todosStore = useTodosStore();
const isLoading = ref(true);
const error = ref<string | null>(null);
const isVaultLocked = ref(false);
const listTitle = ref(props.title || "");

const todos = computed(() => todosStore.todos);
const sortedTodos = computed(() => todosStore.sortedTodos);
const completedCount = computed(() => todos.value.filter((t) => t.status === "done").length);

function priorityBadgeClass(priority: string) {
  switch (priority) {
    case "high":
      return "bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20";
    case "medium":
      return "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20";
    case "low":
      return "bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20";
    default:
      return "";
  }
}

async function loadData() {
  isLoading.value = true;
  error.value = null;
  isVaultLocked.value = false;

  try {
    const list = await todosStore.getTodoList(props.listId);
    if (!list || list.trashedAt) {
      error.value = "This task list was moved to trash or deleted.";
      return;
    }

    listTitle.value = list.name;
    await todosStore.loadTodos(props.listId);
  } catch (err: unknown) {
    const message = getErrorMessage(err);
    if (message.includes("Vault is locked")) {
      isVaultLocked.value = true;
    } else {
      error.value = message || "Failed to load task list preview.";
    }
  } finally {
    isLoading.value = false;
  }
}

async function handleToggle(id: string) {
  await todosStore.toggleDone(id);
}

function handleVaultUnlocked() {
  loadData();
}

watch(
  () => props.listId,
  () => {
    loadData();
  },
);

onMounted(() => {
  loadData();
});
</script>

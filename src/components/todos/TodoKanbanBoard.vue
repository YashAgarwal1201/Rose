<script setup lang="ts">
import { computed, ref } from "vue";
import { DragDropProvider } from "@dnd-kit/vue";
import type { DragEndEvent } from "@dnd-kit/dom";
import { useMediaQuery } from "@vueuse/core";
import { CalendarIcon, MoreVerticalIcon } from "@lucide/vue";
import ExplorerDnDNode from "@/components/explorer/ExplorerDnDNode.vue";
import TodoKanbanColumn from "@/components/todos/TodoKanbanColumn.vue";
import { formatRelativeTime } from "@/utils/formatRelativeTime";
import type { Todo, TodoStatus, TodoStatusConfig } from "@/db/types";

const props = defineProps<{
  todos: Todo[];
  statuses: TodoStatusConfig[];
}>();

const emit = defineEmits<{
  changeStatus: [id: string, status: TodoStatus];
  openMenu: [todo: Todo, target: HTMLElement | MouseEvent | PointerEvent];
  openDetail: [todo: Todo];
}>();

const STATUS_DOT_CLASSES: Record<TodoStatus, string> = {
  todo: "bg-rose-text-muted/50",
  in_progress: "bg-rose-primary",
  done: "bg-rose-green",
};

const LANE_SURFACE_CLASSES: Record<TodoStatus, string> = {
  todo: "bg-rose-lane-todo",
  in_progress: "bg-rose-lane-progress",
  done: "bg-rose-lane-done",
};

const isMobile = useMediaQuery("(hover: none) and (pointer: coarse), (max-width: 767px)");
const activeMobileTab = ref<TodoStatus>("todo");

const todosByStatus = computed(() => {
  const map: Record<TodoStatus, Todo[]> = {
    todo: [],
    in_progress: [],
    done: [],
  };
  for (const todo of props.todos) {
    const bucket = map[todo.status] ?? map.todo;
    bucket.push(todo);
  }
  return map;
});

function handleDragEnd(event: DragEndEvent) {
  if (event.canceled || !event.operation.source || !event.operation.target) {
    return;
  }
  const todoId = String(event.operation.source.id);
  const targetData = event.operation.target.data as { status?: TodoStatus } | undefined;
  const nextStatus = targetData?.status;
  if (nextStatus) {
    emit("changeStatus", todoId, nextStatus);
  }
}
</script>

<template>
  <DragDropProvider @drag-end="handleDragEnd">
    <!-- Mobile status tabs (< md): full labels + counts matching Rose filter pills -->
    <div
      class="md:hidden flex flex-wrap gap-1 mb-3 p-1 rounded-xl bg-rose-surface-alt border border-rose-border"
      role="tablist"
      aria-label="Todo status columns"
    >
      <button
        v-for="col in statuses"
        :key="col.id"
        type="button"
        role="tab"
        :aria-selected="activeMobileTab === col.id"
        class="flex-1 min-w-fit px-2.5 py-1.5 rounded-lg text-xs transition-colors whitespace-nowrap flex items-center justify-center gap-1.5"
        :class="
          activeMobileTab === col.id
            ? 'bg-rose-primary text-white font-semibold shadow-sm ring-1 ring-rose-primary'
            : 'text-rose-text-muted font-medium hover:text-rose-text'
        "
        @click="activeMobileTab = col.id"
      >
        <span
          class="w-1.5 h-1.5 rounded-full shrink-0"
          :class="activeMobileTab === col.id ? 'bg-white' : STATUS_DOT_CLASSES[col.id]"
          aria-hidden="true"
        />
        {{ col.label }} ({{ todosByStatus[col.id].length }})
      </button>
    </div>

    <!-- Columns -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
      <TodoKanbanColumn
        v-for="col in statuses"
        :key="col.id"
        :status="col.id"
        class="rounded-2xl p-3 min-h-[220px] flex-col gap-2.5"
        :class="[
          LANE_SURFACE_CLASSES[col.id],
          activeMobileTab === col.id ? 'flex' : 'hidden md:flex',
        ]"
      >
        <div class="hidden md:flex items-center justify-between px-1 pb-0.5">
          <h2 class="font-sans! text-sm font-semibold text-rose-text flex items-center gap-2">
            <span
              class="w-2 h-2 rounded-full shrink-0"
              :class="STATUS_DOT_CLASSES[col.id]"
              aria-hidden="true"
            />
            {{ col.label }}
          </h2>
          <span
            class="text-xs font-medium px-2.5 py-0.5 rounded-full bg-rose-surface text-rose-text-muted"
          >
            {{ todosByStatus[col.id].length }}
          </span>
        </div>

        <div
          v-if="todosByStatus[col.id].length === 0"
          class="py-6 text-center text-xs text-rose-text-muted italic"
        >
          No items
        </div>

        <component
          :is="isMobile ? 'div' : ExplorerDnDNode"
          v-for="todo in todosByStatus[col.id]"
          :key="todo.id"
          v-bind="
            isMobile
              ? {}
              : {
                  id: todo.id,
                  data: { id: todo.id, status: todo.status },
                  isDraggable: true,
                  isDroppable: false,
                  draggingClass: 'opacity-50',
                }
          "
          class="rounded-2xl bg-rose-surface p-3.5 shadow-xs hover:bg-rose-surface-elevated transition-colors flex flex-col gap-2"
        >
          <div class="flex items-start justify-between gap-2">
            <span
              class="text-sm font-medium text-rose-text wrap-break-word flex-1 min-w-0 cursor-pointer hover:text-rose-primary transition-colors"
              :class="{ 'line-through text-rose-text-muted': todo.status === 'done' }"
              @click="emit('openDetail', todo)"
            >
              {{ todo.title }}
            </span>
            <button
              type="button"
              aria-label="Todo options"
              class="p-1.5 rounded-full text-rose-text-muted hover:text-rose-primary hover:bg-rose-surface-overlay transition-colors shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary"
              @click.stop="emit('openMenu', todo, $event.currentTarget as HTMLElement)"
            >
              <MoreVerticalIcon class="w-4 h-4" />
            </button>
          </div>

          <div
            v-if="todo.priority || todo.dueDate"
            class="flex items-center flex-wrap gap-2 text-xs text-rose-text-muted"
          >
            <span
              v-if="todo.priority"
              class="px-2.5 py-0.5 rounded-full font-medium capitalize"
              :class="{
                'bg-rose-error/15 text-rose-error': todo.priority === 'high',
                'bg-rose-warning/15 text-rose-warning': todo.priority === 'medium',
                'bg-rose-info/15 text-rose-info': todo.priority === 'low',
              }"
            >
              {{ todo.priority }}
            </span>
            <span v-if="todo.dueDate" class="flex items-center gap-1">
              <CalendarIcon class="w-3 h-3" /> {{ formatRelativeTime(todo.dueDate) }}
            </span>
          </div>
        </component>
      </TodoKanbanColumn>
    </div>
  </DragDropProvider>
</template>

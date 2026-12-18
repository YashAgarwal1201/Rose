<script setup lang="ts">
import { ref } from "vue";
import { useDroppable } from "@dnd-kit/vue";
import type { TodoStatus } from "@/db/types";

const props = defineProps<{
  status: TodoStatus;
}>();

const colRef = ref<HTMLElement | null>(null);

const { isDropTarget } = useDroppable({
  id: () => `kanban-col-${props.status}`,
  data: () => ({ status: props.status }),
  element: colRef,
});
</script>

<template>
  <div ref="colRef" :class="isDropTarget ? 'ring-2 ring-rose-primary bg-rose-primary/5' : ''">
    <slot />
  </div>
</template>

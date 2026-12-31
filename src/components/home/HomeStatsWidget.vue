<!-- src/components/home/HomeStatsWidget.vue -->
<template>
  <section aria-label="Workspace counts" class="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
    <button
      v-for="stat in stats"
      :key="stat.filter"
      type="button"
      class="group flex items-center justify-between rounded-3xl border border-rose-border/70 bg-rose-surface p-4 text-left transition-all duration-200 ease-[var(--ease-m3-spring)] hover:-translate-y-0.5 hover:bg-rose-surface-elevated hover:shadow-md active:scale-[0.98] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary sm:p-5"
      @click="openFilter(stat.filter)"
    >
      <div class="flex min-w-0 flex-col gap-0.5">
        <span
          class="text-3xl font-extrabold leading-none tracking-tight tabular-nums sm:text-4xl"
          :class="stat.countClass"
        >
          {{ stat.count }}
        </span>
        <span class="mt-1.5 text-xs font-semibold uppercase tracking-wider text-rose-text-muted">
          {{ stat.label }}
        </span>
      </div>

      <!-- Flat M3 tonal icon pill (no gradients) -->
      <span
        class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition-transform duration-300 ease-[var(--ease-m3-spring)] group-hover:rotate-6 group-hover:scale-110 motion-reduce:transition-none sm:h-12 sm:w-12"
        :class="stat.iconWrapClass"
        aria-hidden="true"
      >
        <component :is="stat.icon" :size="20" />
      </span>
    </button>
  </section>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useRouter } from "vue-router";
import { FileTextIcon, ListTodoIcon, PenLineIcon, Table2Icon } from "@lucide/vue";
import { SHEETS_ENABLED } from "@/utils/features";

const props = defineProps<{
  listCount: number;
  noteCount: number;
  docCount: number;
  sheetCount?: number;
}>();

const router = useRouter();

const stats = computed(() => [
  {
    filter: "todo" as const,
    label: "Lists",
    count: props.listCount,
    icon: ListTodoIcon,
    countClass: "text-rose-type-todo",
    iconWrapClass: "bg-rose-type-todo-container text-rose-type-todo",
  },
  {
    filter: "note" as const,
    label: "Notes",
    count: props.noteCount,
    icon: PenLineIcon,
    countClass: "text-rose-type-note",
    iconWrapClass: "bg-rose-type-note-container text-rose-type-note",
  },
  {
    filter: "doc" as const,
    label: "Docs",
    count: props.docCount,
    icon: FileTextIcon,
    countClass: "text-rose-type-doc",
    iconWrapClass: "bg-rose-type-doc-container text-rose-type-doc",
  },
  ...(SHEETS_ENABLED
    ? [
        {
          filter: "sheet" as const,
          label: "Sheets",
          count: props.sheetCount ?? 0,
          icon: Table2Icon,
          countClass: "text-rose-type-sheet",
          iconWrapClass: "bg-rose-type-sheet-container text-rose-type-sheet",
        },
      ]
    : []),
]);

function openFilter(filter: "todo" | "note" | "doc" | "sheet") {
  router.push({ name: "files-folder", query: { filter } });
}
</script>

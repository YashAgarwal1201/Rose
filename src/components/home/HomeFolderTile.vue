<!-- src/components/home/HomeFolderTile.vue -->
<template>
  <router-link
    :to="{ name: routeName, params: { pathMatch: folder.path } }"
    class="flex items-center gap-3 rounded-2xl bg-rose-surface hover:bg-rose-surface-alt transition-colors px-4 py-3.5 min-w-0"
  >
    <span
      class="w-9 h-9 rounded-xl bg-rose-secondary-container flex items-center justify-center shrink-0"
    >
      <FolderIcon :size="18" class="text-rose-on-secondary-container" />
    </span>
    <div class="min-w-0">
      <p class="text-sm font-medium text-rose-text truncate">{{ folder.name }}</p>
      <p class="text-xs text-rose-text-muted">{{ itemLabel }}</p>
    </div>
  </router-link>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { FolderIcon } from "@lucide/vue";
import type { FolderSummary } from "@/composables/home/useHomeSummary";

const { folder, routeName } = defineProps<{
  folder: FolderSummary;
  routeName: string;
}>();

const itemLabel = computed(() => (folder.itemCount === 1 ? "1 item" : `${folder.itemCount} items`));
</script>

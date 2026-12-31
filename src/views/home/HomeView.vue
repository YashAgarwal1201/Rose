<!-- src/views/HomeView.vue -->
<template>
  <div class="p-4 md:p-8 lg:p-10 flex flex-col min-h-full">
    <!-- Greeting -->
    <div class="shrink-0">
      <h1 class="text-3xl sm:text-4xl font-bold text-rose-text tracking-tight">{{ greeting }}</h1>
      <p class="text-sm sm:text-base text-rose-text-muted mt-1">{{ formattedDate }}</p>
    </div>

    <!-- Search -->
    <div v-if="!summary.isEmpty.value" class="relative mt-6 max-w-2xl shrink-0">
      <SearchIcon
        :size="16"
        class="absolute left-3.5 top-1/2 -translate-y-1/2 text-rose-text-muted"
      />
      <input
        v-model="query"
        type="text"
        placeholder="Search your todos, notes and docs..."
        class="w-full pl-11 pr-11 py-3 rounded-full bg-rose-surface-alt border border-transparent focus:border-rose-primary/40 focus:bg-rose-surface text-rose-text placeholder:text-rose-text-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary transition-colors motion-reduce:transition-none"
        @keyup.escape="query = ''"
      />
      <button
        v-if="query.length > 0"
        type="button"
        class="absolute right-3.5 top-1/2 -translate-y-1/2 text-rose-text-muted hover:text-rose-text transition-colors"
        @click="query = ''"
        aria-label="Clear search"
      >
        <XIcon :size="16" />
      </button>

      <div
        v-if="query.trim() && searchResults.length > 0"
        class="absolute z-10 mt-2 w-full rounded-2xl bg-rose-surface-elevated shadow-2xl p-1.5 overflow-hidden"
      >
        <button
          v-for="result in searchResults"
          :key="`${result.type}-${result.id}`"
          type="button"
          class="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-rose-surface-alt transition-colors"
          @click="openItem(result)"
        >
          <ListTodoIcon
            v-if="result.type === 'todo'"
            :size="16"
            class="text-rose-text-muted shrink-0"
          />
          <PenLineIcon
            v-else-if="result.type === 'note'"
            :size="16"
            class="text-rose-text-muted shrink-0"
          />
          <FileTextIcon v-else :size="16" class="text-rose-text-muted shrink-0" />
          <span class="text-sm text-rose-text truncate">{{ result.title }}</span>
        </button>
      </div>

      <div
        v-else-if="query.trim() && summary.isLoaded.value"
        class="absolute z-10 mt-2 w-full rounded-2xl bg-rose-surface-elevated shadow-2xl px-4 py-8 flex flex-col items-center justify-center text-center"
      >
        <img
          :src="NoFileFoundIllustration"
          alt="No matches"
          class="w-24 h-auto mb-3 opacity-80 select-none pointer-events-none"
        />
        <span class="text-sm text-rose-text-muted">No matches for "{{ query.trim() }}"</span>
      </div>
    </div>

    <!-- Empty state: nothing created anywhere yet -->
    <div
      v-if="summary.isEmpty.value"
      class="flex-1 flex flex-col items-center justify-center pb-0 text-center"
    >
      <img
        :src="NoDataIllustration"
        alt="No data yet"
        class="w-52 md:w-64 h-auto mb-6 opacity-80 select-none pointer-events-none"
      />
      <h2 class="text-xl font-semibold text-rose-text">Nothing here yet</h2>
      <p class="text-sm text-rose-text-muted mt-1">
        Head over to your files to create your first folder or document.
      </p>
      <div class="mt-6">
        <button
          @click="router.push({ name: 'files-folder', params: { pathMatch: '' } })"
          class="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-rose-primary text-rose-on-primary text-sm font-medium rounded-full hover:bg-rose-primary-hover transition-colors motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-rose-primary"
        >
          Go to Files
          <ArrowRight :size="16" />
        </button>
      </div>
    </div>

    <!-- Populated state -->
    <template v-else>
      <!-- Folders -->
      <div v-if="summary.topFolders.value.length > 0" class="mt-8">
        <h2 class="font-sans! text-xs font-semibold uppercase tracking-wider text-rose-text-muted">
          Folders
        </h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 mt-3">
          <HomeFolderTile
            v-for="folder in summary.topFolders.value"
            :key="folder.id"
            :folder="folder"
            :route-name="folderRouteName(folder.type)"
          />
          <div
            v-if="summary.overflowFolderCount.value > 0"
            class="flex items-center justify-center rounded-2xl bg-rose-surface-alt text-rose-text-muted text-sm px-4 py-3.5"
          >
            +{{ summary.overflowFolderCount.value }} more
          </div>
        </div>
      </div>

      <!-- Pinned -->
      <div v-if="summary.pinnedItems.value.length > 0" class="mt-8">
        <h2 class="font-sans! text-xs font-semibold uppercase tracking-wider text-rose-text-muted">
          Pinned
        </h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 mt-3">
          <HomeFileCard
            v-for="item in summary.pinnedItems.value"
            :key="`pinned-${item.type}-${item.id}`"
            :item="item"
            @open="openItem(item)"
          />
        </div>
      </div>

      <!-- Recent -->
      <div v-if="summary.recentItems.value.length > 0" class="mt-8">
        <h2 class="font-sans! text-xs font-semibold uppercase tracking-wider text-rose-text-muted">
          Recently opened
        </h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 mt-3">
          <HomeFileCard
            v-for="item in summary.recentItems.value"
            :key="`${item.type}-${item.id}`"
            :item="item"
            @open="openItem(item)"
          />
        </div>
      </div>

      <HomeRecentScroller
        title="Recent todos"
        :items="summary.recentTodos.value"
        @open="openItem"
      />
      <HomeRecentScroller title="Recent docs" :items="summary.recentDocs.value" @open="openItem" />
      <HomeRecentScroller
        title="Recent notes"
        :items="summary.recentNotes.value"
        @open="openItem"
      />
      <HomeRecentScroller
        v-if="SHEETS_ENABLED"
        title="Recent spreadsheets"
        :items="summary.recentSheets.value"
        @open="openItem"
      />

      <!-- Due Soon Widget -->
      <HomeDueSoonWidget
        v-if="summary.dueSoonTodos.value.length > 0"
        :items="summary.dueSoonTodos.value"
        :total-count="summary.totalDueSoonCount.value"
        @open="openDueSoonItem"
        @view-all="viewAllTodos"
      />

      <HomeActivityCard v-if="settingsStore.showActivityChart" />
      <HomeStatsWidget
        :list-count="summary.listCount.value"
        :note-count="summary.noteCount.value"
        :doc-count="summary.docCount.value"
        :sheet-count="summary.sheetCount.value"
      />
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import {
  ArrowRight,
  FileTextIcon,
  ListTodoIcon,
  PenLineIcon,
  SearchIcon,
  XIcon,
} from "@lucide/vue";
import { useSettingsStore } from "@/stores/settings";
import {
  type DueSoonItem,
  type HomeItem,
  useHomeSummary,
} from "@/composables/home/useHomeSummary.ts";
import NoDataIllustration from "@/assets/illustrations/no-data-home.svg";
import NoFileFoundIllustration from "@/assets/illustrations/no-file-found.svg";
import HomeFolderTile from "@/components/home/HomeFolderTile.vue";
import HomeFileCard from "@/components/home/HomeFileCard.vue";
import type { FeatureType } from "@/db/types";
import HomeRecentScroller from "@/components/home/HomeRecentScroller.vue";
import HomeDueSoonWidget from "@/components/home/HomeDueSoonWidget.vue";
import HomeActivityCard from "@/components/home/HomeActivityCard.vue";
import HomeStatsWidget from "@/components/home/HomeStatsWidget.vue";
import { SHEETS_ENABLED } from "@/utils/features";

const router = useRouter();
const settingsStore = useSettingsStore();
const summary = useHomeSummary();

const query = ref("");

function timeOfDayFor(hour: number): string {
  if (hour < 12) {
    return "morning";
  }
  if (hour < 18) {
    return "afternoon";
  }
  return "evening";
}

const greeting = computed(() => {
  const timeOfDay = timeOfDayFor(new Date().getHours());
  return settingsStore.username
    ? `Good ${timeOfDay}, ${settingsStore.username}`
    : `Good ${timeOfDay}`;
});

const formattedDate = computed(() =>
  new Date().toLocaleDateString(undefined, {
    day: "numeric",
    month: "long",
    weekday: "long",
  }),
);

const searchResults = computed(() => summary.search(query.value));

const folderRouteNames: Record<FeatureType | "mixed", string> = {
  doc: "files-folder",
  note: "files-folder",
  sheet: "files-folder",
  todo: "files-folder",
  mixed: "files-folder",
};

function folderRouteName(type: FeatureType | "mixed"): string {
  return folderRouteNames[type];
}

function openItem(item: HomeItem) {
  query.value = "";
  if (item.type === "todo") {
    router.push({ name: "files-list", params: { pathMatch: item.path } });
  } else if (item.type === "note") {
    router.push({ name: "files-note", params: { pathMatch: item.path } });
  } else if (item.type === "sheet" && SHEETS_ENABLED) {
    router.push({ name: "sheets-sheet", params: { id: item.id } });
  } else {
    router.push({ name: "files-doc", params: { pathMatch: item.path } });
  }
}

function openDueSoonItem(item: DueSoonItem) {
  router.push({ name: "files-list", params: { pathMatch: item.listPath } });
}

function viewAllTodos() {
  router.push({ name: "files-folder", query: { filter: "todo" } });
}

onMounted(summary.refresh);
</script>

<!-- src/components/GlobalSearchModal.vue -->
<template>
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
        v-if="uiStore.isSearchOpen"
        ref="dialogRef"
        class="fixed inset-0 z-120 bg-black/40 backdrop-blur-sm flex items-start justify-center pt-[10vh] px-4"
        role="dialog"
        aria-modal="true"
        aria-label="Global search"
        @click.self="closeOnBackdrop && uiStore.closeSearch()"
        @keydown.escape="handleEscape"
      >
        <div
          class="w-full max-w-2xl bg-rose-surface-elevated rounded-3xl shadow-2xl overflow-hidden flex flex-col"
        >
          <div class="relative shrink-0">
            <SearchIcon
              :size="20"
              class="absolute left-4 top-1/2 -translate-y-1/2 text-rose-text-muted"
            />
            <input
              ref="searchInputRef"
              v-model="query"
              type="text"
              placeholder="Search your todos, notes and docs..."
              aria-label="Search"
              class="w-full pl-12 pr-12 py-4 bg-transparent text-rose-text placeholder:text-rose-text-muted focus:outline-none text-lg"
              @keydown.escape.prevent="handleEscape"
              @keydown.down.prevent="navigateResults(1)"
              @keydown.up.prevent="navigateResults(-1)"
              @keydown.enter.prevent="selectResult(selectedIndex)"
            />
            <button
              v-if="query.length > 0"
              type="button"
              class="absolute right-4 top-1/2 -translate-y-1/2 text-rose-text-muted hover:text-rose-text transition-colors"
              @click="
                query = '';
                searchInputRef?.focus();
              "
              aria-label="Clear search"
            >
              <XIcon :size="20" />
            </button>
          </div>

          <div v-if="!query.trim()" class="border-t border-rose-border/50 px-4 py-3 flex gap-2">
            <button
              class="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-full bg-rose-secondary-container text-rose-on-secondary-container hover:opacity-90 transition-opacity motion-reduce:transition-none text-sm font-medium"
              @click="openFilteredFiles('todo')"
            >
              <ListTodoIcon :size="16" /> Todos
            </button>
            <button
              class="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-full bg-rose-secondary-container text-rose-on-secondary-container hover:opacity-90 transition-opacity motion-reduce:transition-none text-sm font-medium"
              @click="openFilteredFiles('note')"
            >
              <PenLineIcon :size="16" /> Notes
            </button>
            <button
              class="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-full bg-rose-secondary-container text-rose-on-secondary-container hover:opacity-90 transition-opacity motion-reduce:transition-none text-sm font-medium"
              @click="openFilteredFiles('doc')"
            >
              <FileTextIcon :size="16" /> Docs
            </button>
          </div>

          <div aria-live="polite" class="sr-only">
            {{
              query.trim()
                ? searchResults.length > 0
                  ? `${searchResults.length} results found`
                  : `No matches found for ${query.trim()}`
                : ""
            }}
          </div>

          <div
            v-if="query.trim() && searchResults.length > 0"
            role="listbox"
            aria-label="Search results"
            class="border-t border-rose-border max-h-[60vh] overflow-y-auto"
          >
            <button
              v-for="(result, index) in searchResults"
              :key="`${result.type}-${result.id}`"
              ref="resultRefs"
              role="option"
              :aria-selected="index === selectedIndex"
              type="button"
              class="w-full flex items-center gap-3 px-4 py-3 text-left transition-colors"
              :class="index === selectedIndex ? 'bg-rose-surface-alt' : 'hover:bg-rose-surface-alt'"
              @click="selectResult(index)"
              @mouseenter="selectedIndex = index"
            >
              <ListTodoIcon
                v-if="result.type === 'todo'"
                :size="18"
                class="text-rose-text-muted shrink-0"
                :class="index === selectedIndex ? 'text-rose-primary' : ''"
              />
              <PenLineIcon
                v-else-if="result.type === 'note'"
                :size="18"
                class="text-rose-text-muted shrink-0"
                :class="index === selectedIndex ? 'text-rose-primary' : ''"
              />
              <FileTextIcon
                v-else
                :size="18"
                class="text-rose-text-muted shrink-0"
                :class="index === selectedIndex ? 'text-rose-primary' : ''"
              />
              <div class="min-w-0 flex-1 flex flex-col">
                <span class="text-base text-rose-text truncate">{{ result.title }}</span>
                <span v-if="result.matchSnippet" class="text-xs text-rose-text-muted truncate">{{
                  result.matchSnippet
                }}</span>
              </div>
            </button>
          </div>
          <div
            v-else-if="query.trim() && summary.isLoaded.value"
            class="border-t border-rose-border px-4 py-12 flex flex-col items-center justify-center text-center"
          >
            <img
              :src="NoFileFoundIllustration"
              alt="No matches"
              class="w-32 h-auto mb-4 opacity-80 select-none pointer-events-none"
            />
            <span class="text-sm text-rose-text-muted"
              >No matches found for "{{ query.trim() }}"</span
            >
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { FileTextIcon, ListTodoIcon, PenLineIcon, SearchIcon, XIcon } from "@lucide/vue";
import { useUiStore } from "@/stores/ui";
import { useHomeSummary } from "@/composables/home/useHomeSummary.ts";
import { useBackButtonClose } from "@/composables/ui/useBackButtonClose.ts";
import { useSettingsStore } from "@/stores/settings";
import { useFocusTrap } from "@vueuse/integrations/useFocusTrap";
import NoFileFoundIllustration from "@/assets/illustrations/no-file-found.svg";

const uiStore = useUiStore();
const router = useRouter();
const summary = useHomeSummary();
const closeOnBackdrop = computed(() => {
  try {
    return useSettingsStore().closeModalOnBackdrop;
  } catch {
    return true;
  }
});

const dialogRef = ref<HTMLElement | null>(null);
const { activate, deactivate } = useFocusTrap(dialogRef, { escapeDeactivates: false });
watch(dialogRef, (el) => (el ? nextTick().then(() => activate()) : deactivate()));

useBackButtonClose(
  computed(() => uiStore.isSearchOpen),
  "search",
  () => uiStore.closeSearch(),
  () => uiStore.openSearch(),
);

const query = ref("");
const searchInputRef = ref<HTMLInputElement | null>(null);
const resultRefs = ref<HTMLElement[]>([]);
const selectedIndex = ref(-1);

const searchResults = computed(() => summary.search(query.value));

watch(
  () => uiStore.isSearchOpen,
  async (isOpen) => {
    if (isOpen) {
      query.value = "";
      selectedIndex.value = -1;
      summary.refresh(); // Ensure we have the latest items loaded
      await nextTick();
      searchInputRef.value?.focus();
    }
  },
);

watch(query, () => {
  selectedIndex.value = searchResults.value.length > 0 ? 0 : -1;
});

function handleEscape() {
  if (query.value) {
    query.value = "";
  } else {
    uiStore.closeSearch();
  }
}

function navigateResults(direction: number) {
  if (searchResults.value.length === 0) {
    return;
  }
  const newIndex = selectedIndex.value + direction;
  if (newIndex >= 0 && newIndex < searchResults.value.length) {
    selectedIndex.value = newIndex;

    // Scroll into view
    nextTick().then(() => {
      const el = resultRefs.value[selectedIndex.value];
      if (el) {
        el.scrollIntoView({ block: "nearest" });
      }
    });
  }
}

function selectResult(index: number) {
  if (index >= 0 && index < searchResults.value.length) {
    const result = searchResults.value[index];
    if (!result) {
      return;
    }

    uiStore.closeSearch();

    setTimeout(() => {
      if (result.type === "todo") {
        router.push({ name: "files-list", params: { pathMatch: result.path } });
      } else if (result.type === "note") {
        router.push({ name: "files-note", params: { pathMatch: result.path } });
      } else if (result.type === "doc") {
        router.push({ name: "files-doc", params: { pathMatch: result.path } });
      } else if (result.type === "sheet") {
        router.push({ name: "sheets-sheet", params: { id: result.id } });
      }
    }, 100);
  }
}

function openFilteredFiles(filter: "todo" | "note" | "doc") {
  uiStore.closeSearch();
  setTimeout(() => {
    router.push({ name: "files-folder", query: { filter } });
  }, 100);
}
</script>

<script setup lang="ts">
import { computed, defineAsyncComponent, ref } from "vue";
import { useRouter } from "vue-router";
import { ENABLE_FORTUNE_SHEET, ENABLE_JSPREADSHEET, ENABLE_UNIVER } from "./config";

type EngineId = "fortunesheet" | "jspreadsheet" | "univer";

const router = useRouter();

const FortuneSheetPoc = ENABLE_FORTUNE_SHEET
  ? defineAsyncComponent(() => import("./engines/FortuneSheetPoc.vue"))
  : null;

const JspreadsheetPoc = ENABLE_JSPREADSHEET
  ? defineAsyncComponent(() => import("./engines/JspreadsheetPoc.vue"))
  : null;

const UniverPoc = ENABLE_UNIVER
  ? defineAsyncComponent(() => import("./engines/UniverPoc.vue"))
  : null;

const availableEngines = computed(() => {
  const list: Array<{ id: EngineId; label: string; badge: string }> = [];
  if (ENABLE_UNIVER) {
    list.push({ id: "univer", label: "Univer Core", badge: "Apache 2.0 · Dark Mode" });
  }
  if (ENABLE_FORTUNE_SHEET) {
    list.push({ id: "fortunesheet", label: "FortuneSheet", badge: "MIT · React wrapper" });
  }
  if (ENABLE_JSPREADSHEET) {
    list.push({ id: "jspreadsheet", label: "Jspreadsheet CE", badge: "MIT · Vanilla JS" });
  }
  return list;
});

const activeEngine = ref<EngineId>(availableEngines.value[0]?.id ?? "univer");
</script>

<template>
  <div class="flex h-full min-h-0 flex-col gap-2 bg-rose-bg p-2 text-rose-text sm:gap-3 sm:p-4">
    <!-- M3 Outer Shell Header -->
    <header
      class="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3"
    >
      <div class="flex items-center justify-between gap-2 sm:justify-start sm:gap-3">
        <div class="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            class="shrink-0 rounded-full border border-rose-border bg-rose-surface px-3 py-1 text-sm font-medium text-rose-text transition-colors hover:bg-rose-surface-alt sm:px-3.5 sm:py-1.5"
            @click="router.push({ name: 'home' })"
          >
            ← Back
          </button>
          <div class="min-w-0">
            <h1 class="truncate text-base font-semibold leading-tight text-rose-text sm:text-lg">
              Spreadsheet POC
            </h1>
            <p class="hidden text-xs text-rose-text-muted sm:block">
              Isolated sandbox — themed with Rose M3 tokens
            </p>
          </div>
        </div>
        <!-- Slot target for active engine's compact header actions (e.g., Import/Export) -->
        <div id="spreadsheet-poc-header-actions" class="flex shrink-0 items-center gap-1" />
      </div>

      <!-- Engine Switcher (hidden automatically when only one engine is enabled) -->
      <div
        v-if="availableEngines.length > 1"
        class="flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-rose-border bg-rose-surface p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <button
          v-for="engine in availableEngines"
          :key="engine.id"
          type="button"
          class="shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium transition-colors sm:px-3.5 sm:py-1.5 sm:text-sm"
          :class="
            activeEngine === engine.id
              ? 'bg-rose-primary-container text-rose-on-primary-container'
              : 'text-rose-text-muted hover:bg-rose-surface-alt hover:text-rose-text'
          "
          @click="activeEngine = engine.id"
        >
          {{ engine.label }}
          <span class="ml-1 hidden text-[11px] opacity-75 md:inline">({{ engine.badge }})</span>
        </button>
      </div>
    </header>

    <!-- Isolated Engine Viewport -->
    <main class="min-h-0 flex-1">
      <div
        v-if="availableEngines.length === 0"
        class="flex h-full items-center justify-center rounded-xl border border-dashed border-rose-border bg-rose-surface p-6 text-sm text-rose-text-muted sm:rounded-2xl"
      >
        No spreadsheet POC engines are enabled in
        <code>src/modules/spreadsheet-poc/config.ts</code>.
      </div>
      <component :is="UniverPoc" v-else-if="activeEngine === 'univer' && UniverPoc" />
      <component
        :is="FortuneSheetPoc"
        v-else-if="activeEngine === 'fortunesheet' && FortuneSheetPoc"
      />
      <component
        :is="JspreadsheetPoc"
        v-else-if="activeEngine === 'jspreadsheet' && JspreadsheetPoc"
      />
    </main>
  </div>
</template>

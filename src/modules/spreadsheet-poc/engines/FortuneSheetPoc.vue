<script setup lang="ts">
// Isolated FortuneSheet (React-in-Vue) adapter.
// To remove FortuneSheet completely: delete this file and uninstall
// @fortune-sheet/react, react, react-dom, @types/react, @types/react-dom.
import { onBeforeUnmount, onMounted, ref } from "vue";
import React from "react";
import { createRoot, type Root } from "react-dom/client";
import { Workbook } from "@fortune-sheet/react";
import "@fortune-sheet/react/dist/index.css";
import { buildFortuneSheetData } from "../sampleData";

const containerRef = ref<HTMLDivElement | null>(null);
let reactRoot: Root | null = null;

onMounted(() => {
  if (!containerRef.value) return;

  reactRoot = createRoot(containerRef.value);
  reactRoot.render(
    React.createElement(Workbook, {
      data: buildFortuneSheetData() as never,
      showToolbar: true,
      showFormulaBar: true,
      showSheetTabs: true,
    }),
  );
});

onBeforeUnmount(() => {
  reactRoot?.unmount();
  reactRoot = null;
});
</script>

<template>
  <div
    ref="containerRef"
    class="rose-fs-shell h-full w-full overflow-hidden rounded-xl border border-rose-border bg-rose-surface text-rose-text sm:rounded-2xl"
  />
</template>

<style scoped>
/* Map Rose M3 tokens onto FortuneSheet's outer chrome.
   Note: FortuneSheet renders the cell grid itself on <canvas>, so CSS can theme
   the toolbar, formula bar, and sheet tabs, but NOT the painted cell grid colors. */
.rose-fs-shell {
  font-family: var(--font-content);
}

.rose-fs-shell :deep(.fortune-toolbar),
.rose-fs-shell :deep(.luckysheet-wa-editor) {
  background-color: var(--rose-surface-elevated) !important;
  border-bottom: 1px solid var(--rose-border) !important;
  color: var(--rose-text) !important;
}

.rose-fs-shell :deep(.fortune-toolbar-button),
.rose-fs-shell :deep(.fortune-toolbar-combo-button),
.rose-fs-shell :deep(.fortune-toolbar-select) {
  color: var(--rose-text) !important;
  border-radius: 0.5rem;
}

.rose-fs-shell :deep(.fortune-toolbar-button:hover),
.rose-fs-shell :deep(.fortune-toolbar-combo-button:hover) {
  background-color: var(--rose-surface-alt) !important;
}

.rose-fs-shell :deep(.fortune-formula-bar),
.rose-fs-shell :deep(.luckysheet-wa-calculate),
.rose-fs-shell :deep(.fortune-fx-input) {
  background-color: var(--rose-surface) !important;
  border-color: var(--rose-border) !important;
  color: var(--rose-text) !important;
}

.rose-fs-shell :deep(.fortune-sheet-area),
.rose-fs-shell :deep(.fortune-footer),
.rose-fs-shell :deep(.luckysheet-stat-area) {
  background-color: var(--rose-surface-elevated) !important;
  border-top: 1px solid var(--rose-border) !important;
  color: var(--rose-text) !important;
}

.rose-fs-shell :deep(.fortune-sheettab-button) {
  color: var(--rose-text-muted) !important;
  border-radius: 0.5rem;
}

.rose-fs-shell :deep(.fortune-sheettab-button-active) {
  background-color: var(--rose-primary-container) !important;
  color: var(--rose-on-primary-container) !important;
  font-weight: 600;
}

/* Keep the canvas grid readable even in dark mode */
.rose-fs-shell :deep(canvas) {
  color-scheme: light;
}

/* Small screen / mobile enhancements */
@media (max-width: 767px) {
  .rose-fs-shell :deep(.fortune-toolbar) {
    overflow-x: auto;
    overflow-y: hidden;
    flex-wrap: nowrap;
    scrollbar-width: none;
    -webkit-overflow-scrolling: touch;
  }

  .rose-fs-shell :deep(.fortune-toolbar::-webkit-scrollbar) {
    display: none;
  }

  .rose-fs-shell :deep(.fortune-sheettab-container) {
    overflow-x: auto;
    touch-action: pan-x;
    scrollbar-width: none;
  }

  .rose-fs-shell :deep(.fortune-formula-bar) {
    min-height: 36px;
  }
}
</style>


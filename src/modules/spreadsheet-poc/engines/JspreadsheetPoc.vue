<script setup lang="ts">
// Isolated Jspreadsheet CE adapter.
// To remove Jspreadsheet completely: delete this file and uninstall
// jspreadsheet-ce and jsuites.
import { onBeforeUnmount, onMounted, ref } from "vue";
import jspreadsheet from "jspreadsheet-ce";
import "jsuites/dist/jsuites.css";
import "jspreadsheet-ce/dist/jspreadsheet.css";
import { buildJspreadsheetData, SAMPLE_HEADERS } from "../sampleData";

const containerRef = ref<HTMLDivElement | null>(null);
let destroyFn: (() => void) | null = null;

onMounted(() => {
  if (!containerRef.value) return;

  // Jspreadsheet CE's default toolbar uses the Material Icons ligature font.
  // Inject it dynamically only while this POC file is active so removing it leaves no trace.
  const iconFontId = "jspreadsheet-poc-material-icons";
  if (!document.getElementById(iconFontId)) {
    const link = document.createElement("link");
    link.id = iconFontId;
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/icon?family=Material+Icons";
    document.head.appendChild(link);
  }

  const instance = jspreadsheet(containerRef.value, {
    worksheets: [
      {
        data: buildJspreadsheetData(),
        columns: SAMPLE_HEADERS.map((title, idx) => ({
          type: idx === 2 || idx === 3 || idx === 4 ? "numeric" : "text",
          title,
          width: idx === 5 ? 180 : 120,
        })),
        minDimensions: [8, 15],
      },
    ],
    toolbar: true,
  } as never);

  destroyFn = () => {
    const api = instance as unknown as { destroy?: () => void };
    if (typeof api?.destroy === "function") {
      api.destroy();
    } else if (containerRef.value) {
      containerRef.value.innerHTML = "";
    }
  };
});

onBeforeUnmount(() => {
  destroyFn?.();
  destroyFn = null;
});
</script>

<template>
  <div
    class="rose-jss-shell h-full w-full overflow-auto rounded-xl border border-rose-border bg-rose-surface p-1.5 text-rose-text sm:rounded-2xl sm:p-2"
  >
    <div ref="containerRef" />
  </div>
</template>

<style scoped>
/* Map Rose M3 tokens onto Jspreadsheet CE's DOM-based grid and toolbar */
.rose-jss-shell {
  font-family: var(--font-content);
}

.rose-jss-shell :deep(.jss_container),
.rose-jss-shell :deep(.jss_content),
.rose-jss-shell :deep(.jss_worksheet) {
  background-color: var(--rose-surface);
  color: var(--rose-text);
  font-family: var(--font-content);
}

.rose-jss-shell :deep(.jss_toolbar) {
  background-color: var(--rose-surface-elevated);
  border: 1px solid var(--rose-border);
  border-radius: 0.75rem;
  color: var(--rose-text);
  margin-bottom: 0.5rem;
  padding: 0.25rem 0.5rem;
}

.rose-jss-shell :deep(.jss_toolbar i),
.rose-jss-shell :deep(.jss_toolbar .jss_toolbar_item) {
  color: var(--rose-text);
  border-radius: 0.5rem;
}

.rose-jss-shell :deep(.jss_toolbar i:hover),
.rose-jss-shell :deep(.jss_toolbar .jss_toolbar_item:hover) {
  background-color: var(--rose-surface-alt);
}

.rose-jss-shell :deep(.jss_worksheet > thead > tr > td),
.rose-jss-shell :deep(.jss_worksheet > tbody > tr > td.jss_row) {
  background-color: var(--rose-surface-alt);
  border-color: var(--rose-border);
  color: var(--rose-text-muted);
  font-weight: 600;
}

.rose-jss-shell :deep(.jss_worksheet > tbody > tr > td) {
  background-color: var(--rose-surface);
  border-color: var(--rose-border);
  color: var(--rose-text);
}

.rose-jss-shell :deep(.jss_worksheet > tbody > tr > td.highlight) {
  background-color: var(--rose-primary-container);
  color: var(--rose-on-primary-container);
}

.rose-jss-shell :deep(.jss_worksheet > tbody > tr > td.highlight-selected),
.rose-jss-shell :deep(.jss_corner) {
  border-color: var(--rose-primary);
}

.rose-jss-shell :deep(.jss_worksheet > thead > tr > td.selected),
.rose-jss-shell :deep(.jss_worksheet > tbody > tr > td.jss_row.selected) {
  background-color: var(--rose-primary-container);
  color: var(--rose-on-primary-container);
}

.rose-jss-shell :deep(.jss_editor),
.rose-jss-shell :deep(.jss_worksheet input),
.rose-jss-shell :deep(.jss_worksheet textarea) {
  background-color: var(--rose-surface-elevated);
  color: var(--rose-text);
  font-family: var(--font-content);
}

/* Small screen / mobile enhancements */
@media (max-width: 767px) {
  .rose-jss-shell {
    -webkit-overflow-scrolling: touch;
    touch-action: pan-x pan-y;
  }

  .rose-jss-shell :deep(.jss_toolbar) {
    display: flex;
    flex-wrap: nowrap;
    overflow-x: auto;
    scrollbar-width: none;
    -webkit-overflow-scrolling: touch;
    gap: 0.125rem;
  }

  .rose-jss-shell :deep(.jss_toolbar::-webkit-scrollbar) {
    display: none;
  }

  .rose-jss-shell :deep(.jss_worksheet > tbody > tr > td) {
    padding: 6px 8px;
    font-size: 13px;
    min-width: 84px;
  }
}
</style>


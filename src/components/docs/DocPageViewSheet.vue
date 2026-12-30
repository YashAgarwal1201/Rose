<!-- src/components/docs/DocPageViewSheet.vue -->
<script setup lang="ts">
import { type Editor, EditorContent } from "@tiptap/vue-3";
import { A4_SHEET_HEIGHT_PX, A4_SHEET_WIDTH_PX } from "@/composables/docs/usePageView";

defineProps<{
  editor?: Editor;
  isPageView: boolean;
  isReadMode: boolean;
  isFullWidth: boolean;
  effectiveScale: number;
  totalSheetHeight?: number;
}>();
</script>

<template>
  <div
    :class="
      isPageView
        ? 'page-view-sheet-wrapper'
        : [
            'continuous-doc-card w-full flex-1 flex flex-col',
            isFullWidth ? 'continuous-full-width' : 'continuous-standard-width',
          ]
    "
    :style="
      isPageView
        ? {
            width: `${A4_SHEET_WIDTH_PX * effectiveScale}px`,
            minHeight: `${(totalSheetHeight || A4_SHEET_HEIGHT_PX) * effectiveScale}px`,
          }
        : undefined
    "
  >
    <div
      :class="isPageView ? 'page-view-sheet-scaler' : 'w-full flex-1 flex flex-col'"
      :style="
        isPageView
          ? {
              transform: `scale(${effectiveScale})`,
              transformOrigin: 'top center',
              width: `${A4_SHEET_WIDTH_PX}px`,
            }
          : undefined
      "
    >
      <div
        :class="isPageView ? 'page-view-sheet' : 'w-full flex-1 flex flex-col'"
        :style="
          isPageView
            ? {
                minHeight: `${totalSheetHeight || A4_SHEET_HEIGHT_PX}px`,
              }
            : undefined
        "
      >
        <EditorContent
          :editor="editor"
          class="prose prose-invert max-w-none rose-editor-content flex-1"
          :class="[
            isPageView ? 'page-view-content' : { 'full-width-content': isFullWidth },
            { 'read-mode': isReadMode },
          ]"
        />
      </div>
    </div>
  </div>
</template>

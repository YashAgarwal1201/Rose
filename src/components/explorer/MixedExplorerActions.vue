<!-- src/components/explorer/MixedExplorerActions.vue -->
<script setup lang="ts">
import { nextTick, ref, watch } from "vue";
import {
  FileTextIcon,
  FolderPlusIcon,
  ListTodoIcon,
  PenLineIcon,
  PlusIcon,
  Table2Icon,
  XIcon,
} from "@lucide/vue";
import { useFocusTrap } from "@vueuse/integrations/useFocusTrap";
import { SHEETS_ENABLED } from "@/utils/features";

const { shiftFabUp = false } = defineProps<{
  shiftFabUp?: boolean;
}>();

const emit = defineEmits<{
  createFolder: [];
  createDoc: [];
  createNote: [];
  createTodo: [];
  createSheet: [];
}>();

const fabOpen = ref(false);
const fabContainerRef = ref<HTMLElement | null>(null);

const desktopPopoverOpen = ref(false);
const desktopPopoverRef = ref<HTMLElement | null>(null);

import { onClickOutside } from "@vueuse/core";
onClickOutside(desktopPopoverRef, () => {
  desktopPopoverOpen.value = false;
});

const { activate, deactivate } = useFocusTrap(fabContainerRef, {
  escapeDeactivates: false,
  returnFocusOnDeactivate: false,
});
watch(fabOpen, (isOpen) => {
  if (isOpen) {
    nextTick().then(() => activate());
  } else {
    deactivate();
  }
});

function handleFolderClick() {
  fabOpen.value = false;
  emit("createFolder");
}
function handleDocClick() {
  fabOpen.value = false;
  desktopPopoverOpen.value = false;
  emit("createDoc");
}
function handleNoteClick() {
  fabOpen.value = false;
  desktopPopoverOpen.value = false;
  emit("createNote");
}
function handleTodoClick() {
  fabOpen.value = false;
  desktopPopoverOpen.value = false;
  emit("createTodo");
}
function handleSheetClick() {
  fabOpen.value = false;
  desktopPopoverOpen.value = false;
  emit("createSheet");
}
</script>

<template>
  <!-- Desktop: inline pill buttons -->
  <div class="hidden md:flex items-center gap-2 relative">
    <button
      class="flex items-center gap-1.5 px-4 py-2 rounded-full bg-rose-secondary-container text-rose-on-secondary-container hover:opacity-90 transition-opacity motion-reduce:transition-none text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary"
      @click="handleFolderClick"
    >
      <FolderPlusIcon class="w-4 h-4" /> New folder
    </button>
    <div ref="desktopPopoverRef" class="relative">
      <button
        class="flex items-center gap-1.5 px-4 py-2 rounded-full bg-rose-primary text-rose-on-primary hover:bg-rose-primary-hover transition-colors motion-reduce:transition-none text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary"
        @click="desktopPopoverOpen = !desktopPopoverOpen"
      >
        <PlusIcon class="w-4 h-4" /> New file
      </button>
      <Transition
        enter-active-class="transition duration-150 ease-[var(--ease-m3-emphasized-decel)] motion-reduce:transition-none"
        enter-from-class="opacity-0 scale-95 -translate-y-1"
        enter-to-class="opacity-100 scale-100 translate-y-0"
        leave-active-class="transition duration-100 ease-[var(--ease-m3-emphasized-accel)] motion-reduce:transition-none"
        leave-from-class="opacity-100 scale-100 translate-y-0"
        leave-to-class="opacity-0 scale-95 -translate-y-1"
      >
        <div
          v-if="desktopPopoverOpen"
          class="absolute right-0 mt-2 w-40 bg-rose-surface-elevated rounded-2xl shadow-2xl p-1.5 z-30 flex flex-col gap-0.5"
        >
          <button
            class="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-sm text-rose-text hover:bg-rose-surface-overlay focus:outline-none focus:bg-rose-surface-overlay transition-colors"
            @click="handleDocClick"
          >
            <FileTextIcon class="w-4 h-4 text-rose-type-doc" /> New doc
          </button>
          <button
            class="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-sm text-rose-text hover:bg-rose-surface-overlay focus:outline-none focus:bg-rose-surface-overlay transition-colors"
            @click="handleNoteClick"
          >
            <PenLineIcon class="w-4 h-4 text-rose-type-note" /> New note
          </button>
          <button
            class="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-sm text-rose-text hover:bg-rose-surface-overlay focus:outline-none focus:bg-rose-surface-overlay transition-colors"
            @click="handleTodoClick"
          >
            <ListTodoIcon class="w-4 h-4 text-rose-type-todo" /> New list
          </button>
          <button
            v-if="SHEETS_ENABLED"
            class="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-sm text-rose-text hover:bg-rose-surface-overlay focus:outline-none focus:bg-rose-surface-overlay transition-colors"
            @click="handleSheetClick"
          >
            <Table2Icon class="w-4 h-4 text-rose-type-sheet" /> New sheet
          </button>
        </div>
      </Transition>
    </div>
  </div>

  <!-- Mobile: speed-dial FAB, dynamically shifts above filter pills when horizontal space is tight -->
  <div
    ref="fabContainerRef"
    class="mr-1 md:hidden absolute right-4 z-30 flex flex-col items-end gap-3 transition-[bottom] duration-200 ease-[var(--ease-m3-standard)] motion-reduce:transition-none"
    :class="shiftFabUp ? 'bottom-20' : 'bottom-4'"
    @keydown.escape="fabOpen = false"
  >
    <Transition
      enter-active-class="transition duration-150 ease-out"
      enter-from-class="opacity-0 translate-y-2 scale-95"
      enter-to-class="opacity-100 translate-y-0 scale-100"
      leave-active-class="transition duration-100 ease-in"
      leave-from-class="opacity-100 translate-y-0 scale-100"
      leave-to-class="opacity-0 translate-y-2 scale-95"
    >
      <div v-if="fabOpen" class="flex flex-col items-end gap-2">
        <div class="flex items-center gap-2">
          <span class="px-2 py-1 rounded-md bg-rose-surface text-rose-text text-sm shadow"
            >New doc</span
          >
          <button
            type="button"
            class="w-11 h-11 rounded-full bg-rose-type-doc-container text-rose-type-doc shadow-lg flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-type-doc"
            aria-label="New doc"
            @click="handleDocClick"
          >
            <FileTextIcon class="w-5 h-5" />
          </button>
        </div>
        <div class="flex items-center gap-2">
          <span class="px-2 py-1 rounded-md bg-rose-surface text-rose-text text-sm shadow"
            >New note</span
          >
          <button
            type="button"
            class="w-11 h-11 rounded-full bg-rose-type-note-container text-rose-type-note shadow-lg flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-type-note"
            aria-label="New note"
            @click="handleNoteClick"
          >
            <PenLineIcon class="w-5 h-5" />
          </button>
        </div>
        <div class="flex items-center gap-2">
          <span class="px-2 py-1 rounded-md bg-rose-surface text-rose-text text-sm shadow"
            >New list</span
          >
          <button
            type="button"
            class="w-11 h-11 rounded-full bg-rose-type-todo-container text-rose-type-todo shadow-lg flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-type-todo"
            aria-label="New list"
            @click="handleTodoClick"
          >
            <ListTodoIcon class="w-5 h-5" />
          </button>
        </div>
        <div v-if="SHEETS_ENABLED" class="flex items-center gap-2">
          <span class="px-2 py-1 rounded-md bg-rose-surface text-rose-text text-sm shadow"
            >New sheet</span
          >
          <button
            type="button"
            class="w-11 h-11 rounded-full bg-rose-type-sheet-container text-rose-type-sheet shadow-lg flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-type-sheet"
            aria-label="New sheet"
            @click="handleSheetClick"
          >
            <Table2Icon class="w-5 h-5" />
          </button>
        </div>
        <div class="flex items-center gap-2">
          <span class="px-2 py-1 rounded-md bg-rose-surface text-rose-text text-sm shadow"
            >New folder</span
          >
          <button
            type="button"
            class="w-11 h-11 rounded-full bg-rose-surface-alt text-rose-text shadow-lg flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary"
            aria-label="New folder"
            @click="handleFolderClick"
          >
            <FolderPlusIcon class="w-5 h-5 text-rose-green" />
          </button>
        </div>
      </div>
    </Transition>

    <button
      type="button"
      class="w-10 h-10 rounded-full bg-rose-primary text-white shadow-xl flex items-center justify-center transition-transform focus:outline-none focus-visible:ring-4 focus-visible:ring-rose-primary-hover"
      :class="fabOpen ? 'rotate-45' : ''"
      :aria-label="fabOpen ? 'Close action menu' : 'Open action menu'"
      :aria-expanded="fabOpen"
      @click="fabOpen = !fabOpen"
    >
      <XIcon v-if="fabOpen" class="w-5 h-5 text-rose-cream" />
      <PlusIcon v-else class="w-5 h-5 text-rose-cream" />
    </button>
  </div>

  <!-- Backdrop to close FAB on outside tap -->
  <div
    v-if="fabOpen"
    class="md:hidden fixed inset-0 z-20"
    aria-hidden="true"
    tabindex="-1"
    @click="fabOpen = false"
  ></div>
</template>

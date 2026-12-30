<!-- src/components/ui/InputDialog.vue -->
<script setup lang="ts">
import { nextTick, ref, watch } from "vue";
import { CheckIcon, XIcon } from "@lucide/vue";
import { useInput } from "@/composables/ui/useInput.ts";
import { useBackButtonClose } from "@/composables/ui/useBackButtonClose.ts";
import RoseModal from "@/components/ui/RoseModal.vue";

const { isOpen, options, inputValue, handleConfirm, handleCancel } = useInput();
const inputRef = ref<HTMLInputElement | null>(null);

useBackButtonClose(isOpen, "input", handleCancel);

watch(isOpen, async (open) => {
  if (open) {
    await nextTick();
    inputRef.value?.focus();
    inputRef.value?.select();
  }
});
</script>

<template>
  <RoseModal
    :is-open="isOpen"
    :title="options.title || 'Enter value'"
    max-width-class="max-w-sm"
    @close="handleCancel"
  >
    <p v-if="options.message" class="text-sm text-rose-text-muted mb-3">
      {{ options.message }}
    </p>

    <input
      ref="inputRef"
      v-model="inputValue"
      type="text"
      :aria-label="options.title || options.placeholder || 'Input text'"
      :placeholder="options.placeholder || ''"
      class="w-full px-3.5 py-2.5 bg-rose-surface-alt rounded-xl text-sm text-rose-text border border-transparent focus:border-rose-primary focus:bg-rose-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary/30 transition-colors motion-reduce:transition-none"
      @keyup.enter="handleConfirm"
      @keyup.escape="handleCancel"
    />

    <template #footer>
      <button
        type="button"
        class="flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-full text-rose-text hover:bg-rose-surface-overlay transition-colors motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary"
        @click="handleCancel"
      >
        <XIcon class="w-4 h-4" />
        <span>{{ options.cancelLabel || "Cancel" }}</span>
      </button>

      <button
        type="button"
        class="flex items-center gap-1.5 px-5 py-2 text-sm font-medium rounded-full bg-rose-primary text-rose-on-primary hover:bg-rose-primary-hover transition-colors motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary"
        @click="handleConfirm"
      >
        <CheckIcon class="w-4 h-4" />
        <span>{{ options.confirmLabel || "Confirm" }}</span>
      </button>
    </template>
  </RoseModal>
</template>

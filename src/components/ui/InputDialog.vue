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
      class="w-full px-3 py-2 bg-rose-bg border border-rose-border rounded-lg text-sm text-rose-text focus:outline-none focus:ring-2 focus:ring-rose-primary"
      @keyup.enter="handleConfirm"
      @keyup.escape="handleCancel"
    />

    <template #footer>
      <button
        type="button"
        class="flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg border border-rose-border text-rose-text hover:bg-rose-surface-alt transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary"
        @click="handleCancel"
      >
        <XIcon class="w-4 h-4" />
        <span>{{ options.cancelLabel || "Cancel" }}</span>
      </button>

      <button
        type="button"
        class="flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg bg-rose-primary text-white hover:bg-rose-primary-hover transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary"
        @click="handleConfirm"
      >
        <CheckIcon class="w-4 h-4" />
        <span>{{ options.confirmLabel || "Confirm" }}</span>
      </button>
    </template>
  </RoseModal>
</template>

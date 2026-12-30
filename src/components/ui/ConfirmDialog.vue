<!-- src/components/ui/ConfirmDialog.vue -->
<script setup lang="ts">
import { computed } from "vue";
import { CheckIcon, Trash2Icon, XIcon } from "@lucide/vue";
import { useConfirm } from "@/composables/ui/useConfirm.ts";
import { useBackButtonClose } from "@/composables/ui/useBackButtonClose.ts";
import RoseModal from "@/components/ui/RoseModal.vue";

const { isOpen, options, handleConfirm, handleCancel } = useConfirm();

const cancelIconComponent = computed(() => options.value.cancelIcon || XIcon);

const isDestructive = computed(() => {
  const label = (options.value.confirmLabel || "").toLowerCase();
  return (
    !label ||
    label.includes("trash") ||
    label.includes("delete") ||
    label.includes("reset") ||
    label.includes("remove")
  );
});

const confirmIconComponent = computed(() => {
  if (options.value.confirmIcon) {
    return options.value.confirmIcon;
  }
  return isDestructive.value ? Trash2Icon : CheckIcon;
});

useBackButtonClose(isOpen, "confirm", handleCancel);
</script>

<template>
  <RoseModal
    :is-open="isOpen"
    :title="options.title || 'Confirm'"
    described-by="confirm-dialog-desc"
    max-width-class="max-w-sm"
    @close="handleCancel"
  >
    <p id="confirm-dialog-desc" class="text-sm text-rose-text-muted">
      {{ options.message }}
    </p>

    <template #footer>
      <button
        type="button"
        class="flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg border border-rose-border text-rose-text hover:bg-rose-surface-alt transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary"
        @click="handleCancel"
      >
        <component :is="cancelIconComponent" class="w-4 h-4" />
        <span>{{ options.cancelLabel || "Cancel" }}</span>
      </button>

      <button
        type="button"
        class="flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg text-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary"
        :class="
          isDestructive
            ? 'bg-red-500 hover:bg-red-600'
            : 'bg-rose-primary hover:bg-rose-primary-hover'
        "
        @click="handleConfirm"
      >
        <component :is="confirmIconComponent" class="w-4 h-4" />
        <span>{{ options.confirmLabel || "Confirm" }}</span>
      </button>
    </template>
  </RoseModal>
</template>

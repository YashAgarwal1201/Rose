<!-- src/components/ui/NameCollisionDialog.vue -->
<script setup lang="ts">
import { ref, watch } from "vue";
import { AlertTriangleIcon, CheckIcon, XIcon } from "@lucide/vue";
import RoseModal from "@/components/ui/RoseModal.vue";

const props = defineProps<{
  isOpen: boolean;
  itemName: string;
  targetFolderName: string;
  suggestedName: string;
}>();

const emit = defineEmits<{
  (e: "close"): void;
  (e: "confirm", newName: string): void;
}>();

const newNameInput = ref("");

watch(
  () => props.isOpen,
  (open) => {
    if (open) {
      newNameInput.value = props.suggestedName || props.itemName;
    }
  },
  { immediate: true },
);

function handleConfirm() {
  const trimmed = newNameInput.value.trim();
  if (trimmed) {
    emit("confirm", trimmed);
  }
}
</script>

<template>
  <RoseModal
    :is-open="isOpen"
    title="Item Already Exists"
    max-width-class="max-w-md"
    @close="emit('close')"
  >
    <template #header>
      <div class="flex items-center gap-2.5 text-amber-500 min-w-0">
        <AlertTriangleIcon class="w-5 h-5 shrink-0" />
        <h2 class="text-lg font-semibold text-rose-text truncate">Item Already Exists</h2>
      </div>
    </template>

    <div class="space-y-3">
      <p class="text-sm text-rose-text">
        An item named <span class="font-semibold text-rose-text">"{{ itemName }}"</span> already
        exists in <span class="font-semibold text-rose-text">{{ targetFolderName }}</span>.
      </p>
      <div class="space-y-1.5">
        <label class="block text-xs font-medium text-rose-text-muted" for="new-item-name-input">
          Enter a new name for the moved item:
        </label>
        <input
          id="new-item-name-input"
          v-model="newNameInput"
          type="text"
          class="w-full px-3 py-2 rounded-lg bg-rose-surface-alt border border-rose-border text-sm text-rose-text focus:outline-none focus:ring-2 focus:ring-rose-primary"
          @keyup.enter="handleConfirm"
        />
      </div>
    </div>

    <template #footer>
      <button
        type="button"
        class="flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg border border-rose-border text-rose-text hover:bg-rose-surface-alt transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary"
        @click="emit('close')"
      >
        <XIcon class="w-4 h-4" />
        <span>Cancel</span>
      </button>
      <button
        type="button"
        class="flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg bg-rose-primary text-white hover:bg-rose-primary-hover transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary"
        @click="handleConfirm"
      >
        <CheckIcon class="w-4 h-4" />
        <span>Move & Rename</span>
      </button>
    </template>
  </RoseModal>
</template>

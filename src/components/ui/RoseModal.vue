<!-- src/components/ui/RoseModal.vue -->
<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from "vue";
import { XIcon } from "@lucide/vue";
import { useFocusTrap } from "@vueuse/integrations/useFocusTrap";
import { useSettingsStore } from "@/stores/settings";

const props = withDefaults(
  defineProps<{
    isOpen: boolean;
    title?: string;
    describedBy?: string;
    maxWidthClass?: string;
    hideHeader?: boolean;
  }>(),
  {
    title: "",
    describedBy: undefined,
    maxWidthClass: "max-w-md",
    hideHeader: false,
  },
);

const emit = defineEmits<{
  close: [];
}>();

const titleId = useId();
const modalRef = ref<HTMLElement | null>(null);
const { activate, deactivate } = useFocusTrap(modalRef, {
  escapeDeactivates: false,
  allowOutsideClick: true,
});

const closeOnBackdrop = computed(() => {
  try {
    return useSettingsStore().closeModalOnBackdrop;
  } catch {
    return true;
  }
});

watch(
  () => props.isOpen,
  (open) => {
    if (open) {
      nextTick().then(() => activate());
    } else {
      deactivate();
    }
  },
  { immediate: true },
);

function handleBackdropClick() {
  if (closeOnBackdrop.value) {
    emit("close");
  }
}
</script>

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
        v-if="isOpen"
        class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-sm"
        @click.self="handleBackdropClick"
        @keydown.escape.stop="emit('close')"
      >
        <div
          ref="modalRef"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="!hideHeader && title ? titleId : undefined"
          :aria-describedby="describedBy"
          class="w-full rounded-3xl bg-rose-surface-elevated shadow-2xl p-6 text-rose-text flex flex-col max-h-[90vh]"
          :class="maxWidthClass"
        >
          <header v-if="!hideHeader" class="flex items-center justify-between gap-3 mb-4 shrink-0">
            <slot name="header">
              <h2 :id="titleId" class="text-lg font-semibold text-rose-text truncate">
                {{ title }}
              </h2>
            </slot>
            <button
              type="button"
              aria-label="Close dialog"
              class="p-2 rounded-full text-rose-text-muted hover:text-rose-text hover:bg-rose-surface-overlay transition-colors motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary shrink-0"
              @click="emit('close')"
            >
              <XIcon class="w-4 h-4" />
            </button>
          </header>

          <div class="flex-1 min-h-0 overflow-y-auto">
            <slot />
          </div>

          <footer v-if="$slots.footer" class="mt-6 flex items-center justify-end gap-2 shrink-0">
            <slot name="footer" />
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

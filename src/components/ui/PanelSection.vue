<!-- src/components/PanelSection.vue -->
<template>
  <div class="bg-rose-surface rounded-md">
    <button
      type="button"
      class="w-full rounded-[inherit] flex items-center justify-between gap-2 px-4 py-3.5 cursor-pointer hover:bg-rose-surface-alt/70 transition-colors motion-reduce:transition-none"
      :aria-expanded="isOpen"
      @click="emit('toggle')"
    >
      <span class="flex items-center gap-3 text-sm font-medium text-rose-text">
        <span
          class="w-8 h-8 rounded-full bg-rose-secondary-container flex items-center justify-center shrink-0"
        >
          <component
            :is="icon"
            class="w-4 h-4 text-rose-on-secondary-container"
            :class="isOpen ? 'animate-icon-expand-nudge' : ''"
          />
        </span>
        {{ label }}
      </span>

      <span class="flex items-center gap-2">
        <span v-if="!isOpen" class="flex items-center gap-2">
          <slot name="collapsed-preview" />
        </span>
        <ChevronDownIcon
          class="w-4 h-4 text-rose-text-muted transition-transform duration-300 ease-[var(--ease-m3-emphasized-decel)] motion-reduce:transition-none"
          :class="isOpen ? 'rotate-180' : ''"
        />
      </span>
    </button>

    <Transition name="panel-slide">
      <div v-if="isOpen" class="panel-slide-outer px-4 pb-4 pt-1">
        <div class="panel-slide-inner">
          <slot />
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ChevronDownIcon } from "@lucide/vue";
import type { Component } from "vue";

defineProps<{
  icon: Component;
  label: string;
  isOpen: boolean;
}>();

const emit = defineEmits<{ toggle: [] }>();
</script>

<style scoped>
/* Outer wrapper — scales vertically from the top */
.panel-slide-outer {
  transform-origin: top;
  will-change: transform, opacity;
}

/* Inner wrapper — counter-scales to keep content undistorted */
.panel-slide-inner {
  transform-origin: top;
  will-change: transform;
}

/* Enter: collapsed → expanded */
.panel-slide-enter-active .panel-slide-outer {
  transition:
    transform 0.3s var(--ease-m3-emphasized-decel),
    opacity 0.25s ease;
}
.panel-slide-enter-active .panel-slide-inner {
  transition: transform 0.3s var(--ease-m3-emphasized-decel);
}

/* Leave: expanded → collapsed */
.panel-slide-leave-active .panel-slide-outer {
  transition:
    transform 0.22s var(--ease-m3-emphasized-accel),
    opacity 0.18s ease;
}
.panel-slide-leave-active .panel-slide-inner {
  transition: transform 0.22s var(--ease-m3-emphasized-accel);
}

.panel-slide-enter-from .panel-slide-outer,
.panel-slide-leave-to .panel-slide-outer {
  transform: scaleY(0);
  opacity: 0;
}
.panel-slide-enter-from .panel-slide-inner,
.panel-slide-leave-to .panel-slide-inner {
  transform: scaleY(9999); /* counter-scale cancels outer distortion */
}

.panel-slide-enter-to .panel-slide-outer,
.panel-slide-leave-from .panel-slide-outer {
  transform: scaleY(1);
  opacity: 1;
}
.panel-slide-enter-to .panel-slide-inner,
.panel-slide-leave-from .panel-slide-inner {
  transform: scaleY(1);
}
</style>

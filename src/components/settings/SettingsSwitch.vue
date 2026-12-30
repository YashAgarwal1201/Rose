<!-- src/components/settings/SettingsSwitch.vue -->
<template>
  <button
    type="button"
    role="switch"
    :aria-checked="modelValue"
    :aria-labelledby="ariaLabelledby"
    :aria-describedby="ariaDescribedby"
    class="relative w-13 h-8 shrink-0 rounded-full p-1 flex items-center transition-colors duration-200 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary focus-visible:ring-offset-2 focus-visible:ring-offset-rose-surface"
    :class="
      modelValue
        ? 'bg-rose-primary justify-end'
        : 'bg-rose-surface-alt ring-2 ring-inset ring-rose-text-muted/50 justify-start'
    "
    @click="emit('update:modelValue', !modelValue)"
  >
    <span
      class="rounded-full flex items-center justify-center shadow-sm transition-all duration-200 motion-reduce:transition-none"
      :class="
        modelValue
          ? 'w-6 h-6 bg-rose-on-primary text-rose-primary'
          : 'w-4 h-4 ml-0.5 bg-rose-text-muted text-transparent'
      "
    >
      <CheckIcon v-if="modelValue" class="w-3.5 h-3.5" :stroke-width="3" />
    </span>
  </button>
</template>

<script setup lang="ts">
import { CheckIcon } from "@lucide/vue";

defineProps<{
  modelValue: boolean;
  ariaLabelledby?: string;
  ariaDescribedby?: string;
}>();

const emit = defineEmits<{ "update:modelValue": [value: boolean] }>();
</script>

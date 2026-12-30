<!-- src/components/ui/M3Checkbox.vue -->
<script setup lang="ts">
import { CheckIcon } from "@lucide/vue";

const props = withDefaults(
  defineProps<{
    modelValue: boolean;
    label?: string;
    disabled?: boolean;
  }>(),
  {
    label: "",
    disabled: false,
  },
);

const emit = defineEmits<{
  "update:modelValue": [value: boolean];
}>();
</script>

<template>
  <label
    class="inline-flex items-center gap-3 select-none group"
    :class="props.disabled ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer'"
  >
    <span
      class="relative inline-flex items-center justify-center w-9 h-9 -m-2 rounded-full transition-colors group-hover:bg-rose-primary/10"
    >
      <input
        type="checkbox"
        :checked="props.modelValue"
        :disabled="props.disabled"
        class="peer sr-only"
        @change="emit('update:modelValue', ($event.target as HTMLInputElement).checked)"
      />
      <span
        class="w-[18px] h-[18px] rounded-[4px] flex items-center justify-center transition-all duration-150 motion-reduce:transition-none peer-focus-visible:ring-2 peer-focus-visible:ring-rose-primary peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-rose-surface"
        :class="
          props.modelValue
            ? 'bg-rose-primary text-rose-on-primary'
            : 'border-2 border-rose-text-muted bg-transparent group-hover:border-rose-text'
        "
      >
        <CheckIcon v-if="props.modelValue" class="w-3.5 h-3.5" :stroke-width="3" />
      </span>
    </span>
    <span v-if="props.label || $slots.default" class="text-sm text-rose-text">
      <slot>{{ props.label }}</slot>
    </span>
  </label>
</template>

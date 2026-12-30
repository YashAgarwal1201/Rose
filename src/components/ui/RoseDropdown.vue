<!-- src/components/ui/RoseDropdown.vue -->
<script setup lang="ts" generic="T extends string">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { CheckIcon, ChevronDownIcon } from "@lucide/vue";

export interface DropdownOption<V extends string = string> {
  value: V;
  label: string;
  dotClass?: string;
}

const props = withDefaults(
  defineProps<{
    modelValue: T;
    options: DropdownOption<T>[];
    ariaLabel?: string;
    size?: "xs" | "sm";
    align?: "left" | "right";
  }>(),
  {
    ariaLabel: "Select option",
    size: "xs",
    align: "right",
  },
);

const emit = defineEmits<{
  "update:modelValue": [value: T];
}>();

const isOpen = ref(false);
const containerRef = ref<HTMLElement | null>(null);

const selectedOption = computed(() => props.options.find((opt) => opt.value === props.modelValue));
const selectedLabel = computed(() => selectedOption.value?.label ?? props.modelValue);

function toggle() {
  isOpen.value = !isOpen.value;
}

function close() {
  isOpen.value = false;
}

function selectOption(value: T) {
  emit("update:modelValue", value);
  close();
}

function handleClickOutside(event: MouseEvent) {
  if (containerRef.value && !containerRef.value.contains(event.target as Node)) {
    close();
  }
}

onMounted(() => {
  document.addEventListener("click", handleClickOutside);
});

onBeforeUnmount(() => {
  document.removeEventListener("click", handleClickOutside);
});
</script>

<template>
  <div ref="containerRef" class="relative inline-block" @keydown.escape.stop="close">
    <button
      type="button"
      aria-haspopup="listbox"
      :aria-expanded="isOpen"
      :aria-label="ariaLabel"
      class="flex items-center justify-between gap-1.5 rounded-lg border border-rose-border bg-rose-surface-alt text-rose-text hover:bg-rose-surface transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary cursor-pointer"
      :class="size === 'sm' ? 'px-3 py-1.5 text-sm' : 'px-2.5 py-1 text-xs font-medium'"
      @click.stop="toggle"
    >
      <span class="flex items-center gap-1.5 min-w-0">
        <span
          v-if="selectedOption?.dotClass"
          class="w-2 h-2 rounded-full shrink-0"
          :class="selectedOption.dotClass"
          aria-hidden="true"
        />
        <span class="truncate">{{ selectedLabel }}</span>
      </span>
      <ChevronDownIcon
        class="w-3.5 h-3.5 text-rose-text-muted shrink-0 transition-transform duration-150"
        :class="{ 'rotate-180': isOpen }"
      />
    </button>

    <Transition
      enter-active-class="transition duration-100 ease-out"
      enter-from-class="opacity-0 scale-95"
      enter-to-class="opacity-100 scale-100"
      leave-active-class="transition duration-75 ease-in"
      leave-from-class="opacity-100 scale-100"
      leave-to-class="opacity-0 scale-95"
    >
      <div
        v-if="isOpen"
        role="listbox"
        :aria-label="ariaLabel"
        class="absolute z-50 mt-1 min-w-36 rounded-xl bg-rose-surface border border-rose-border shadow-xl py-1 overflow-hidden"
        :class="align === 'left' ? 'left-0' : 'right-0'"
      >
        <button
          v-for="opt in options"
          :key="opt.value"
          type="button"
          role="option"
          :aria-selected="opt.value === modelValue"
          class="w-full flex items-center justify-between gap-2 px-3 py-2 text-left transition-colors focus:outline-none focus-visible:bg-rose-surface-alt"
          :class="[
            size === 'sm' ? 'text-sm' : 'text-xs',
            opt.value === modelValue
              ? 'bg-rose-primary/10 text-rose-primary font-medium'
              : 'text-rose-text hover:bg-rose-surface-alt',
          ]"
          @click.stop="selectOption(opt.value)"
        >
          <span class="flex items-center gap-2 min-w-0">
            <span
              v-if="opt.dotClass"
              class="w-2 h-2 rounded-full shrink-0"
              :class="opt.dotClass"
              aria-hidden="true"
            />
            <span class="truncate">{{ opt.label }}</span>
          </span>
          <CheckIcon v-if="opt.value === modelValue" class="w-3.5 h-3.5 shrink-0" />
        </button>
      </div>
    </Transition>
  </div>
</template>

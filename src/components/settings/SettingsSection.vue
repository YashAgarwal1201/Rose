<!-- src/components/settings/SettingsSection.vue -->
<template>
  <section class="flex flex-col h-fit">
    <div class="flex items-center gap-2 px-2 mb-2.5">
      <component :is="icon" :size="15" class="text-rose-primary shrink-0" />
      <h2 class="font-sans! text-xs font-semibold uppercase tracking-wider text-rose-primary">
        {{ title }}
      </h2>
    </div>
    <p v-if="description" class="px-2 -mt-1.5 mb-2.5 text-xs text-rose-text-muted">
      {{ description }}
    </p>
    <div class="rounded-2xl overflow-hidden flex flex-col gap-0.5">
      <slot />
    </div>
  </section>
</template>

<script setup lang="ts">
defineProps<{
  icon: unknown;
  title: string;
  description?: string;
}>();
</script>

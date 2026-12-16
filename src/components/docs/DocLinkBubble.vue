<!-- src/components/docs/DocLinkBubble.vue -->
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import {
  AppWindowIcon,
  CheckIcon,
  CheckSquareIcon,
  Columns2Icon,
  CopyIcon,
  ExternalLinkIcon,
  FileTextIcon,
  GlobeIcon,
  PaletteIcon,
  PencilIcon,
  Trash2Icon,
} from "@lucide/vue";

const props = defineProps<{
  isOpen: boolean;
  url: string;
  anchorRect: DOMRect | null;
}>();

const emit = defineEmits<{
  open: [url: string];
  openSplit: [url: string];
  openTab: [url: string];
  edit: [];
  unlink: [];
  close: [];
}>();

const bubbleRef = ref<HTMLElement | null>(null);
const coords = ref<{ top: number; left: number }>({ top: 0, left: 0 });
const hasCopied = ref(false);

const isInternal = computed(() => {
  return props.url.startsWith("/");
});

const internalCategory = computed(() => {
  if (props.url.startsWith("/docs")) return "doc";
  if (props.url.startsWith("/notes")) return "note";
  if (props.url.startsWith("/todos")) return "todo";
  return "workspace";
});

const displayLabel = computed(() => {
  if (!props.url) return "";
  if (isInternal.value) {
    const parts = props.url.split("/").filter(Boolean);
    const last = decodeURIComponent(parts[parts.length - 1] || "");
    return last || props.url;
  }
  try {
    const u = new URL(props.url);
    return u.hostname + (u.pathname !== "/" ? u.pathname : "");
  } catch {
    return props.url;
  }
});

function updatePosition() {
  if (!props.anchorRect || !bubbleRef.value) return;
  const bubble = bubbleRef.value.getBoundingClientRect();
  const rect = props.anchorRect;
  const gap = 8;
  const margin = 8;

  // Prefer below anchor, flip above if not enough space
  let top = rect.bottom + gap;
  if (top + bubble.height > window.innerHeight - margin) {
    top = Math.max(margin, rect.top - bubble.height - gap);
  }

  // Center horizontally relative to anchor
  let left = rect.left + rect.width / 2 - bubble.width / 2;
  left = Math.min(Math.max(left, margin), window.innerWidth - bubble.width - margin);

  coords.value = { top, left };
}

watch(
  () => [props.isOpen, props.anchorRect],
  () => {
    if (props.isOpen && props.anchorRect) {
      nextTick(() => {
        updatePosition();
      });
    }
  },
  { deep: true },
);

async function handleCopy() {
  try {
    await navigator.clipboard.writeText(props.url);
    hasCopied.value = true;
    setTimeout(() => {
      hasCopied.value = false;
    }, 1500);
  } catch {
    // Ignore clipboard error
  }
}

function handleOpen() {
  emit("open", props.url);
}

function handleOpenSplit() {
  emit("openSplit", props.url);
}

function handleOpenTab() {
  emit("openTab", props.url);
}

function handleEdit() {
  emit("edit");
}

function handleUnlink() {
  emit("unlink");
}

function handleClickOutside(event: MouseEvent | TouchEvent) {
  if (!props.isOpen) return;
  const target = event.target as Node | null;
  if (bubbleRef.value && !bubbleRef.value.contains(target)) {
    emit("close");
  }
}

onMounted(() => {
  window.addEventListener("scroll", updatePosition, true);
  window.addEventListener("resize", updatePosition);
  document.addEventListener("mousedown", handleClickOutside);
  document.addEventListener("touchstart", handleClickOutside);
});

onBeforeUnmount(() => {
  window.removeEventListener("scroll", updatePosition, true);
  window.removeEventListener("resize", updatePosition);
  document.removeEventListener("mousedown", handleClickOutside);
  document.removeEventListener("touchstart", handleClickOutside);
});
</script>

<template>
  <Teleport to="body">
    <div
      v-if="isOpen && anchorRect"
      ref="bubbleRef"
      class="fixed z-105 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-surface border border-rose-border shadow-xl text-xs text-rose-text select-none animate-in fade-in zoom-in-95 duration-100"
      :style="{ top: `${coords.top}px`, left: `${coords.left}px` }"
      role="tooltip"
    >
      <!-- Icon + Link Text -->
      <div
        class="flex items-center gap-1.5 max-w-[200px] sm:max-w-[260px] cursor-pointer group hover:text-rose-primary transition-colors"
        :title="url"
        @click="handleOpen"
      >
        <FileTextIcon
          v-if="internalCategory === 'doc'"
          class="w-3.5 h-3.5 text-rose-primary shrink-0"
        />
        <PaletteIcon
          v-else-if="internalCategory === 'note'"
          class="w-3.5 h-3.5 text-rose-green shrink-0"
        />
        <CheckSquareIcon
          v-else-if="internalCategory === 'todo'"
          class="w-3.5 h-3.5 text-amber-500 shrink-0"
        />
        <GlobeIcon v-else class="w-3.5 h-3.5 text-rose-text-muted shrink-0" />

        <span
          class="truncate font-medium underline underline-offset-2 decoration-rose-border group-hover:decoration-rose-primary"
        >
          {{ displayLabel }}
        </span>
      </div>

      <div class="w-px h-3.5 bg-rose-border mx-0.5 shrink-0" role="separator"></div>

      <!-- Quick Actions -->
      <div class="flex items-center gap-0.5 shrink-0">
        <!-- Open in Split (Screens >= 896px) -->
        <button
          v-if="isInternal"
          type="button"
          class="p-1 rounded-md text-rose-text-muted hover:text-rose-text hover:bg-rose-surface-alt transition-colors hidden min-[896px]:inline-flex"
          title="Open in split view"
          aria-label="Open in split view"
          @click="handleOpenSplit"
        >
          <Columns2Icon class="w-3.5 h-3.5" />
        </button>

        <!-- Open in Tab -->
        <button
          v-if="isInternal"
          type="button"
          class="p-1 rounded-md text-rose-text-muted hover:text-rose-text hover:bg-rose-surface-alt transition-colors"
          title="Open as workspace tab"
          aria-label="Open as workspace tab"
          @click="handleOpenTab"
        >
          <AppWindowIcon class="w-3.5 h-3.5" />
        </button>

        <!-- Open -->
        <button
          type="button"
          class="p-1 rounded-md text-rose-text-muted hover:text-rose-text hover:bg-rose-surface-alt transition-colors"
          title="Open link"
          aria-label="Open link"
          @click="handleOpen"
        >
          <ExternalLinkIcon class="w-3.5 h-3.5" />
        </button>

        <!-- Copy -->
        <button
          type="button"
          class="p-1 rounded-md text-rose-text-muted hover:text-rose-text hover:bg-rose-surface-alt transition-colors"
          title="Copy link"
          aria-label="Copy link"
          @click="handleCopy"
        >
          <CheckIcon v-if="hasCopied" class="w-3.5 h-3.5 text-emerald-500" />
          <CopyIcon v-else class="w-3.5 h-3.5" />
        </button>

        <!-- Edit -->
        <button
          type="button"
          class="p-1 rounded-md text-rose-text-muted hover:text-rose-text hover:bg-rose-surface-alt transition-colors"
          title="Edit link"
          aria-label="Edit link"
          @click="handleEdit"
        >
          <PencilIcon class="w-3.5 h-3.5" />
        </button>

        <!-- Unlink -->
        <button
          type="button"
          class="p-1 rounded-md text-rose-text-muted hover:text-red-500 hover:bg-red-500/10 transition-colors"
          title="Remove link"
          aria-label="Remove link"
          @click="handleUnlink"
        >
          <Trash2Icon class="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  </Teleport>
</template>

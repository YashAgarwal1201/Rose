<!-- src/components/SideMenu.vue -->
<template>
  <Transition
    enter-active-class="transition-opacity duration-300"
    enter-from-class="opacity-0"
    enter-to-class="opacity-100"
    leave-active-class="transition-opacity duration-300"
    leave-from-class="opacity-100"
    leave-to-class="opacity-0"
  >
    <div
      v-if="isOpen"
      class="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
      @click="closeOnBackdrop && close()"
      aria-hidden="true"
    ></div>
  </Transition>

  <Transition
    enter-active-class="transition-transform duration-300 ease-[var(--ease-m3-emphasized-decel)] motion-reduce:transition-none"
    enter-from-class="translate-x-full"
    enter-to-class="translate-x-0"
    leave-active-class="transition-transform duration-200 ease-[var(--ease-m3-emphasized-accel)] motion-reduce:transition-none"
    leave-from-class="translate-x-0"
    leave-to-class="translate-x-full"
  >
    <div
      v-if="isOpen"
      ref="menuRef"
      role="dialog"
      aria-modal="true"
      aria-label="More options"
      @keydown.escape="close"
      class="fixed top-0 right-0 h-full z-50 w-full max-w-md md:rounded-l-3xl bg-rose-bg shadow-2xl flex flex-col"
    >
      <div class="flex items-center justify-between px-6 pt-6 pb-4 shrink-0">
        <h3 class="text-xl font-semibold text-rose-text">More Options</h3>
        <button
          class="p-2 hover:bg-rose-surface-overlay rounded-full transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary"
          @click="close"
          aria-label="Close menu"
        >
          <XIcon class="w-5 h-5 text-rose-text" />
        </button>
      </div>

      <div class="grow overflow-y-auto px-5 pb-6 flex flex-col gap-6">
        <!-- PREFERENCES -->
        <section class="flex flex-col">
          <h4
            class="font-sans! text-xs font-semibold uppercase tracking-wider text-rose-primary px-2 mb-2"
          >
            Preferences
          </h4>
          <div
            class="rounded-2xl flex flex-col gap-0.5 [&>*:first-child]:rounded-t-2xl [&>*:last-child]:rounded-b-2xl"
          >
            <!-- Appearance -->
            <PanelSection
              :icon="PaletteIcon"
              label="Appearance"
              :is-open="openPanel === 0"
              @toggle="togglePanel(0)"
            >
              <template #collapsed-preview>
                <MonitorIcon
                  v-if="selectedMode === 'system'"
                  class="w-4 h-4 text-rose-text-muted"
                />
                <SunIcon
                  v-else-if="selectedMode === 'light'"
                  class="w-4 h-4 text-rose-text-muted"
                />
                <MoonIcon v-else class="w-4 h-4 text-rose-text-muted" />
              </template>

              <div class="flex items-center justify-between gap-3 pt-1 pb-1">
                <span class="text-sm text-rose-text">Theme</span>
                <RoseDropdown
                  v-model="selectedMode"
                  aria-label="Theme"
                  size="sm"
                  :options="[
                    { value: 'system', label: 'System' },
                    { value: 'light', label: 'Light' },
                    { value: 'dark', label: 'Dark' },
                  ]"
                />
              </div>
            </PanelSection>

            <!-- Keyboard Shortcuts -->
            <PanelSection
              :icon="KeyboardIcon"
              label="Keyboard Shortcuts"
              :is-open="openPanel === 1"
              @toggle="togglePanel(1)"
            >
              <div class="flex flex-col gap-y-4 pt-1 text-sm">
                <div v-for="cat in shortcutCategories" :key="cat.label">
                  <h4
                    class="font-sans! text-xs font-semibold text-rose-text-muted uppercase tracking-wider mb-2"
                  >
                    {{ cat.label }}
                  </h4>
                  <ul class="flex flex-col gap-y-1.5">
                    <li
                      v-for="s in cat.items"
                      :key="s.action"
                      class="flex items-center justify-between py-0.5"
                    >
                      <span class="text-rose-text-muted">{{ s.action }}</span>
                      <kbd
                        class="px-2 py-0.5 rounded-lg bg-rose-surface-alt text-rose-text text-xs font-mono"
                      >
                        {{ s.keys }}
                      </kbd>
                    </li>
                  </ul>
                </div>
              </div>
            </PanelSection>
          </div>
        </section>

        <!-- WORKSPACE -->
        <section class="flex flex-col">
          <h4
            class="font-sans! text-xs font-semibold uppercase tracking-wider text-rose-primary px-2 mb-2"
          >
            Workspace
          </h4>
          <div
            class="rounded-2xl flex flex-col gap-0.5 [&>*:first-child]:rounded-t-2xl [&>*:last-child]:rounded-b-2xl"
          >
            <button
              type="button"
              class="w-full flex items-center gap-3 px-4 py-3.5 rounded-md transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-rose-primary"
              :class="
                router.currentRoute.value.name === 'settings'
                  ? 'bg-rose-primary-container/60 text-rose-on-primary-container'
                  : 'bg-rose-surface hover:bg-rose-surface-alt/70 text-rose-text'
              "
              @click="goToSettings"
            >
              <span
                class="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                :class="
                  router.currentRoute.value.name === 'settings'
                    ? 'bg-rose-primary text-rose-on-primary'
                    : 'bg-rose-secondary-container text-rose-on-secondary-container'
                "
              >
                <SettingsIcon class="w-4 h-4" />
              </span>
              <span class="text-sm font-medium">Settings</span>
            </button>

            <a
              href="/trash"
              class="w-full flex items-center justify-between px-4 py-3.5 rounded-md transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-rose-primary"
              :class="
                router.currentRoute.value.name === 'trash'
                  ? 'bg-rose-primary-container/60 text-rose-on-primary-container'
                  : 'bg-rose-surface hover:bg-rose-surface-alt/70 text-rose-text'
              "
              @click.prevent="goToTrash"
            >
              <div class="flex items-center gap-3">
                <span
                  class="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                  :class="
                    router.currentRoute.value.name === 'trash'
                      ? 'bg-rose-primary text-rose-on-primary'
                      : 'bg-rose-secondary-container text-rose-on-secondary-container'
                  "
                >
                  <Trash2Icon class="w-4 h-4" />
                </span>
                <span class="text-sm font-medium">Trash</span>
              </div>
              <span
                v-if="trashStore.trashedCount > 0"
                class="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-rose-primary-container text-rose-on-primary-container"
              >
                {{ trashStore.trashedCount }}
              </span>
            </a>
          </div>
        </section>

        <!-- APP -->
        <section class="flex flex-col">
          <h4
            class="font-sans! text-xs font-semibold uppercase tracking-wider text-rose-primary px-2 mb-2"
          >
            App
          </h4>
          <div
            class="rounded-2xl flex flex-col gap-0.5 [&>*:first-child]:rounded-t-2xl [&>*:last-child]:rounded-b-2xl"
          >
            <!-- Share -->
            <PanelSection
              :icon="Share2Icon"
              label="Share"
              :is-open="openPanel === 2"
              @toggle="togglePanel(2)"
            >
              <div class="flex flex-col items-center gap-y-4 pt-2 pb-1">
                <p class="text-sm text-rose-text-muted text-center w-full">
                  Share Rose with others.
                </p>

                <div class="flex flex-wrap items-center justify-center gap-2.5 w-full">
                  <button
                    v-for="option in shareOptions"
                    :key="option.name"
                    class="flex items-center justify-center w-10 h-10 rounded-full text-white shadow-sm hover:scale-105 transition-transform motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-rose-primary"
                    :class="option.colorClass"
                    :title="`Share on ${option.name}`"
                    @click="option.action"
                  >
                    <component :is="option.icon" class="w-5 h-5" />
                  </button>
                </div>

                <div class="flex items-center gap-2 w-full mt-1">
                  <button
                    class="flex-1 px-4 py-2 rounded-full bg-rose-secondary-container text-rose-on-secondary-container text-sm font-medium hover:opacity-90 transition-opacity motion-reduce:transition-none"
                    @click="handleShare"
                  >
                    {{ copied ? "Copied!" : "Copy link" }}
                  </button>
                </div>
              </div>
            </PanelSection>

            <button
              type="button"
              class="w-full flex items-center gap-3 px-4 py-3.5 rounded-md bg-rose-surface hover:bg-rose-surface-alt/70 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-rose-primary"
              @click="emit('open-feedback')"
            >
              <span
                class="w-8 h-8 rounded-full bg-rose-secondary-container flex items-center justify-center shrink-0"
              >
                <MessageSquareIcon class="w-4 h-4 text-rose-on-secondary-container" />
              </span>
              <span class="text-sm font-medium text-rose-text">Give Feedback</span>
            </button>

            <!-- About This App -->
            <PanelSection
              :icon="InfoIcon"
              label="About This App"
              :is-open="openPanel === 3"
              @toggle="togglePanel(3)"
            >
              <div class="flex flex-col gap-y-4 pt-1">
                <div class="flex items-center justify-between">
                  <span class="text-sm text-rose-text-muted">Version</span>
                  <span
                    class="px-3 py-1 rounded-full bg-rose-surface-alt text-rose-text text-xs font-mono"
                  >
                    {{ appVersion }}
                  </span>
                </div>

                <div class="flex flex-col gap-y-2">
                  <span class="text-sm text-rose-text-muted">Built with</span>
                  <div class="flex flex-wrap gap-1.5">
                    <span
                      v-for="tech in techStack"
                      :key="tech.label"
                      class="flex items-center gap-x-1.5 px-3 py-1 rounded-full bg-rose-surface-alt text-rose-text text-xs"
                    >
                      <span
                        class="w-1.5 h-1.5 rounded-full shrink-0"
                        :style="{ backgroundColor: tech.color }"
                      ></span>
                      {{ tech.label }}
                    </span>
                  </div>
                </div>
              </div>
            </PanelSection>
          </div>
        </section>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";
import {
  InfoIcon,
  KeyboardIcon,
  MessageSquareIcon,
  MonitorIcon,
  MoonIcon,
  PaletteIcon,
  SettingsIcon,
  Share2Icon,
  SunIcon,
  Trash2Icon,
  XIcon,
} from "@lucide/vue";
import WhatsappIcon from "@/components/icons/WhatsappIcon.vue";
import TelegramIcon from "@/components/icons/TelegramIcon.vue";
import RedditIcon from "@/components/icons/RedditIcon.vue";
import MessagesIcon from "@/components/icons/MessagesIcon.vue";
import EmailIcon from "@/components/icons/EmailIcon.vue";
import SignalIcon from "@/components/icons/SignalIcon.vue";
import { useFocusTrap } from "@vueuse/integrations/useFocusTrap";
import { useThemeStore } from "@/stores/theme";
import { useTrashStore } from "@/stores/trash";
import { useSettingsStore } from "@/stores/settings";
import PanelSection from "@/components/ui/PanelSection.vue";
import RoseDropdown from "@/components/ui/RoseDropdown.vue";
import { useRouter } from "vue-router";
import { SHEETS_ENABLED } from "@/utils/features";

const closeOnBackdrop = computed(() => {
  try {
    return useSettingsStore().closeModalOnBackdrop;
  } catch {
    return true;
  }
});

const { isOpen, initialPanel } = defineProps<{ isOpen: boolean; initialPanel?: number }>();
const emit = defineEmits<{ close: []; "open-feedback": [] }>();

const themeStore = useThemeStore();
const trashStore = useTrashStore();
const router = useRouter();

const menuRef = ref<HTMLElement | null>(null);
const { activate, deactivate } = useFocusTrap(menuRef, {
  escapeDeactivates: false,
  allowOutsideClick: true,
});
watch(
  () => isOpen,
  (val) => {
    if (val) {
      trashStore.loadTrash();
      nextTick().then(() => activate());
    } else {
      deactivate();
    }
  },
);

const selectedMode = computed({
  get: () => themeStore.mode,
  set: (value: "light" | "dark" | "system") => themeStore.setMode(value),
});

const openPanel = ref(-1);
function togglePanel(index: number) {
  openPanel.value = openPanel.value === index ? -1 : index;
}

// When the overlay opens with an initialPanel specified, auto-expand that panel
watch(
  () => isOpen,
  (newIsOpen) => {
    if (newIsOpen && initialPanel !== undefined && initialPanel >= 0) {
      openPanel.value = initialPanel;
    } else if (!newIsOpen) {
      openPanel.value = -1;
    }
  },
);

const copied = ref(false);
async function handleShare() {
  const url = globalThis.location.href;
  try {
    if (navigator.share) {
      await navigator.share({ title: "Rose", url });
      return;
    }
  } catch {
    // user cancelled native share — fall through to copy
  }
  await navigator.clipboard.writeText(url);
  copied.value = true;
  setTimeout(() => (copied.value = false), 2000);
}

const shareOptions = [
  {
    name: "WhatsApp",
    icon: WhatsappIcon,
    colorClass: "bg-[#25D366]",
    action: () => {
      window.open(
        `https://api.whatsapp.com/send?text=${encodeURIComponent(globalThis.location.href)}`,
        "_blank",
      );
    },
  },
  {
    name: "Telegram",
    icon: TelegramIcon,
    colorClass: "bg-[#26A5E4]",
    action: () => {
      window.open(
        `https://t.me/share/url?url=${encodeURIComponent(globalThis.location.href)}`,
        "_blank",
      );
    },
  },
  {
    name: "Reddit",
    icon: RedditIcon,
    colorClass: "bg-[#FF4500]",
    action: () => {
      window.open(
        `https://reddit.com/submit?url=${encodeURIComponent(globalThis.location.href)}`,
        "_blank",
      );
    },
  },
  {
    name: "Signal",
    icon: SignalIcon,
    colorClass: "bg-[#3A76F0]",
    action: () => {
      globalThis.location.href = `sgnl://share?text=${encodeURIComponent(globalThis.location.href)}`;
    },
  },
  {
    name: "Messages",
    icon: MessagesIcon,
    colorClass: "bg-[#0B84FF]",
    action: () => {
      globalThis.location.href = `sms:?&body=${encodeURIComponent(globalThis.location.href)}`;
    },
  },
  {
    name: "Email",
    icon: EmailIcon,
    colorClass: "bg-[#EA4335]",
    action: () => {
      globalThis.location.href = `mailto:?body=${encodeURIComponent(globalThis.location.href)}`;
    },
  },
];

const shortcutCategories = computed(() => [
  {
    label: "Global",
    items: [
      { action: "Open Settings", keys: "Ctrl+," },
      { action: "Keyboard Shortcuts", keys: "Ctrl+/" },
      { action: "Toggle Theme", keys: "Ctrl+." },
      { action: "Close Overlay", keys: "Esc" },
    ],
  },
  {
    label: "Navigation",
    items: [
      { action: "Search", keys: "Ctrl+K" },
      { action: "Go to Home", keys: "Ctrl+Shift+1" },
      { action: "Files (Lists)", keys: "Ctrl+Shift+2" },
      { action: "Files (Notes)", keys: "Ctrl+Shift+3" },
      { action: "Files (Docs)", keys: "Ctrl+Shift+4" },
      ...(SHEETS_ENABLED ? [{ action: "Files (Sheets)", keys: "Ctrl+Shift+5" }] : []),
    ],
  },
  {
    label: "Create (in Files)",
    items: [
      { action: "New Folder", keys: "Ctrl+Shift+F" },
      { action: "New Doc", keys: "Ctrl+Shift+D" },
      { action: "New Note", keys: "Ctrl+Shift+N" },
      { action: "New List", keys: "Ctrl+Shift+L" },
      ...(SHEETS_ENABLED ? [{ action: "New Sheet", keys: "Ctrl+Shift+S" }] : []),
    ],
  },
  {
    label: "Document Editor",
    items: [
      { action: "Save", keys: "Ctrl+S" },
      { action: "Bold", keys: "Ctrl+B" },
      { action: "Italic", keys: "Ctrl+I" },
      { action: "Underline", keys: "Ctrl+U" },
      { action: "Strikethrough", keys: "Ctrl+Alt+X" },
      { action: "Undo", keys: "Ctrl+Z" },
      { action: "Redo", keys: "Ctrl+Shift+Z" },
    ],
  },
  ...(SHEETS_ENABLED
    ? [
        {
          label: "Spreadsheet Editor",
          items: [
            { action: "Save", keys: "Ctrl+S" },
            { action: "Undo", keys: "Ctrl+Z" },
            { action: "Redo", keys: "Ctrl+Y" },
          ],
        },
      ]
    : []),
  {
    label: "Note Canvas",
    items: [{ action: "Save", keys: "Ctrl+S" }],
  },
]);

const appVersion = __APP_VERSION__;

const techStack = [
  { label: "Vue 3", color: "#42b883" },
  { label: "TypeScript", color: "#3178C6" },
  { label: "Tailwind CSS v4", color: "#38BDF8" },
  { label: "Tiptap", color: "#6366F1" },
  { label: "Vite", color: "#A855F7" },
];

function goToSettings() {
  router.push({ name: "settings" });
}

function goToTrash() {
  close();
  router.push({ name: "trash" });
}

function close() {
  emit("close");
}
</script>

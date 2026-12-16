<!-- src/components/workspace/WorkspaceTabBar.vue -->
<template>
  <nav
    v-if="workspaceTabsStore.openTabs.length > 0"
    role="tablist"
    aria-label="Workspace document tabs"
    class="workspace-tab-bar shrink-0 select-none overflow-x-auto overflow-y-hidden"
    :class="[
      positionClass,
      'bg-rose-surface/80 dark:bg-rose-surface/60 backdrop-blur-sm transition-all duration-150',
    ]"
  >
    <div class="flex items-center gap-1 px-2 h-full min-w-max">
      <div
        v-for="tab in workspaceTabsStore.openTabs"
        :key="tab.id"
        role="tab"
        :aria-selected="tab.id === workspaceTabsStore.activeTabId"
        :tabindex="tab.id === workspaceTabsStore.activeTabId ? 0 : -1"
        class="group relative flex items-center gap-2 px-3 py-1.5 rounded-t-md text-xs sm:text-sm font-medium transition-all duration-150 cursor-pointer border-t-2"
        :class="[
          tab.id === workspaceTabsStore.activeTabId
            ? 'bg-rose-bg text-rose-text border-rose-primary shadow-sm font-semibold'
            : 'border-transparent text-rose-text-muted hover:text-rose-text hover:bg-rose-surface-alt/60',
        ]"
        @click="handleSelectTab(tab)"
        @keydown.enter.prevent="handleSelectTab(tab)"
        @keydown.space.prevent="handleSelectTab(tab)"
        @keydown.left.prevent="cycleTab(-1)"
        @keydown.right.prevent="cycleTab(1)"
      >
        <!-- Item type icon -->
        <component
          :is="getTabIcon(tab.type)"
          class="w-3.5 h-3.5 shrink-0"
          :class="
            tab.id === workspaceTabsStore.activeTabId ? 'text-rose-primary' : 'text-rose-text-muted'
          "
        />

        <!-- Title -->
        <span class="max-w-[140px] sm:max-w-[180px] truncate">
          {{ tab.title || "Untitled" }}
        </span>

        <!-- Vault indicator -->
        <LockIcon
          v-if="tab.isVaulted"
          class="w-3 h-3 text-rose-primary shrink-0 opacity-70"
          title="Vaulted item"
        />

        <!-- Close tab button -->
        <button
          type="button"
          class="p-0.5 rounded-full text-rose-text-muted hover:text-rose-text hover:bg-rose-border/60 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-rose-primary"
          :aria-label="`Close tab ${tab.title}`"
          @click.stop="handleCloseTab(tab.id)"
        >
          <XIcon class="w-3 h-3" />
        </button>
      </div>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useRouter } from "vue-router";
import { CheckSquareIcon, FileTextIcon, LockIcon, PenToolIcon, XIcon } from "@lucide/vue";
import type { FeatureType } from "@/db/types";
import { useWorkspaceTabsStore, type WorkspaceTab } from "@/stores/workspaceTabs";

const props = withDefaults(
  defineProps<{
    position?: "top" | "bottom" | "auto";
  }>(),
  {
    position: "auto",
  },
);

const emit = defineEmits<{
  (e: "select", tab: WorkspaceTab): void;
  (e: "close", tabId: string): void;
}>();

const router = useRouter();
const workspaceTabsStore = useWorkspaceTabsStore();

const positionClass = computed(() => {
  if (props.position === "top") {
    return "w-full border-b border-rose-border h-9 sm:h-10";
  }
  if (props.position === "bottom") {
    return "w-full border-t border-rose-border h-9 sm:h-10";
  }
  // Auto responsive: top on desktop (>=896px), bottom on mobile (<896px)
  return "w-full border-b border-rose-border h-9 sm:h-10 max-[895px]:border-t max-[895px]:border-b-0";
});

function getTabIcon(type: FeatureType) {
  switch (type) {
    case "doc":
      return FileTextIcon;
    case "todo":
      return CheckSquareIcon;
    case "note":
      return PenToolIcon;
    default:
      return FileTextIcon;
  }
}

function handleSelectTab(tab: WorkspaceTab) {
  workspaceTabsStore.setActiveTab(tab.id);
  emit("select", tab);
  router.push(`/files/${tab.type}/${tab.entityId}`);
}

function handleCloseTab(tabId: string) {
  const nextTab = workspaceTabsStore.closeTab(tabId);
  emit("close", tabId);

  // If the closed tab was currently active, navigate to the newly active tab or back to /files
  if (workspaceTabsStore.activeTabId && nextTab) {
    router.push(`/files/${nextTab.type}/${nextTab.entityId}`);
  } else if (workspaceTabsStore.openTabs.length === 0) {
    router.push("/files");
  }
}

function cycleTab(direction: number) {
  const tabs = workspaceTabsStore.openTabs;
  if (tabs.length <= 1) return;
  const currentIndex = tabs.findIndex((t) => t.id === workspaceTabsStore.activeTabId);
  if (currentIndex === -1) return;

  const nextIndex = (currentIndex + direction + tabs.length) % tabs.length;
  const nextTab = tabs[nextIndex];
  if (nextTab) {
    handleSelectTab(nextTab);
  }
}
</script>

<style scoped>
.workspace-tab-bar {
  scrollbar-width: none; /* Firefox */
  -ms-overflow-style: none; /* IE/Edge */
}
.workspace-tab-bar::-webkit-scrollbar {
  display: none; /* Chrome/Safari */
}
</style>

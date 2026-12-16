// src/stores/workspaceTabs.ts
import { computed, ref } from "vue";
import { defineStore } from "pinia";
import type { FeatureType } from "@/db/types";

export const SPLIT_VIEW_MIN_WIDTH_PX = 896;
export const DEFAULT_SPLIT_WIDTH_PERCENT = 45;
export const MIN_SPLIT_WIDTH_PERCENT = 25;
export const MAX_SPLIT_WIDTH_PERCENT = 65;

export interface WorkspaceTab {
  id: string;
  entityId: string;
  type: FeatureType;
  title: string;
  isVaulted: boolean;
  isReadOnly: boolean;
}

export interface OpenItemInput {
  entityId: string;
  type: FeatureType;
  title: string;
  isVaulted?: boolean;
  isReadOnly?: boolean;
}

export const useWorkspaceTabsStore = defineStore("workspaceTabs", () => {
  const openTabs = ref<WorkspaceTab[]>([]);
  const activeTabId = ref<string | null>(null);
  const splitItem = ref<WorkspaceTab | null>(null);
  const splitWidthPercentage = ref<number>(DEFAULT_SPLIT_WIDTH_PERCENT);

  const isSplitOpen = computed(() => splitItem.value !== null);

  const activeTab = computed(() => {
    return openTabs.value.find((tab) => tab.id === activeTabId.value) || null;
  });

  function formatTabId(type: FeatureType, entityId: string): string {
    return `${type}-${entityId}`;
  }

  function openTab(input: OpenItemInput): WorkspaceTab {
    const tabId = formatTabId(input.type, input.entityId);
    const existingIndex = openTabs.value.findIndex((t) => t.id === tabId);

    if (existingIndex >= 0) {
      const existing = openTabs.value[existingIndex]!;
      existing.title = input.title || existing.title;
      if (input.isVaulted !== undefined) existing.isVaulted = input.isVaulted;
      if (input.isReadOnly !== undefined) existing.isReadOnly = input.isReadOnly;
      activeTabId.value = tabId;
      return existing;
    }

    const newTab: WorkspaceTab = {
      id: tabId,
      entityId: input.entityId,
      type: input.type,
      title: input.title || "Untitled",
      isVaulted: input.isVaulted ?? false,
      isReadOnly: input.isReadOnly ?? false,
    };

    openTabs.value.push(newTab);
    activeTabId.value = tabId;
    return newTab;
  }

  function closeTab(tabId: string): WorkspaceTab | null {
    const index = openTabs.value.findIndex((t) => t.id === tabId);
    if (index === -1) return activeTab.value;

    const isClosingActive = activeTabId.value === tabId;
    openTabs.value.splice(index, 1);

    if (isClosingActive) {
      if (openTabs.value.length === 0) {
        activeTabId.value = null;
      } else {
        const nextIndex = Math.min(index, openTabs.value.length - 1);
        activeTabId.value = openTabs.value[nextIndex]!.id;
      }
    }
    return activeTab.value;
  }

  function setActiveTab(tabId: string): void {
    if (openTabs.value.some((t) => t.id === tabId)) {
      activeTabId.value = tabId;
    }
  }

  function updateTabTitle(entityId: string, title: string): void {
    for (const tab of openTabs.value) {
      if (tab.entityId === entityId) {
        tab.title = title;
      }
    }
    if (splitItem.value && splitItem.value.entityId === entityId) {
      splitItem.value.title = title;
    }
  }

  function openSplit(input: OpenItemInput): WorkspaceTab {
    const isMobileOrTablet =
      typeof window !== "undefined" && window.innerWidth < SPLIT_VIEW_MIN_WIDTH_PX;

    if (isMobileOrTablet) {
      return openTab(input);
    }

    const tabId = formatTabId(input.type, input.entityId);
    const item: WorkspaceTab = {
      id: tabId,
      entityId: input.entityId,
      type: input.type,
      title: input.title || "Untitled",
      isVaulted: input.isVaulted ?? false,
      isReadOnly: input.isReadOnly ?? true,
    };

    splitItem.value = item;
    return item;
  }

  function closeSplit(): void {
    splitItem.value = null;
  }

  function setSplitWidth(width: number): void {
    splitWidthPercentage.value = Math.max(
      MIN_SPLIT_WIDTH_PERCENT,
      Math.min(MAX_SPLIT_WIDTH_PERCENT, width),
    );
  }

  function promoteSplitToTab(): WorkspaceTab | null {
    if (!splitItem.value) return null;
    const item = splitItem.value;
    closeSplit();
    return openTab({
      entityId: item.entityId,
      type: item.type,
      title: item.title,
      isVaulted: item.isVaulted,
      isReadOnly: false,
    });
  }

  function reset(): void {
    openTabs.value = [];
    activeTabId.value = null;
    splitItem.value = null;
    splitWidthPercentage.value = DEFAULT_SPLIT_WIDTH_PERCENT;
  }

  return {
    activeTab,
    activeTabId,
    closeSplit,
    closeTab,
    isSplitOpen,
    openSplit,
    openTab,
    openTabs,
    promoteSplitToTab,
    reset,
    setActiveTab,
    setSplitWidth,
    splitItem,
    splitWidthPercentage,
    updateTabTitle,
  };
});

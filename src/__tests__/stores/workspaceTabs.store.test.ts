// src/__tests__/stores/workspaceTabs.store.test.ts
import { beforeEach, describe, expect, it } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import {
  DEFAULT_SPLIT_WIDTH_PERCENT,
  MAX_SPLIT_WIDTH_PERCENT,
  MIN_SPLIT_WIDTH_PERCENT,
  useWorkspaceTabsStore,
} from "../../stores/workspaceTabs";

describe("workspaceTabsStore", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    // Default to desktop width for tests
    window.innerWidth = 1200;
  });

  describe("tab operations", () => {
    it("opens a new tab and sets it active", () => {
      const store = useWorkspaceTabsStore();
      const tab = store.openTab({
        entityId: "doc-1",
        type: "doc",
        title: "Architecture Doc",
      });

      expect(store.openTabs).toHaveLength(1);
      expect(store.activeTabId).toBe("doc-doc-1");
      expect(store.activeTab).toEqual(tab);
      expect(tab.title).toBe("Architecture Doc");
      expect(tab.isReadOnly).toBe(false);
    });

    it("focuses existing tab and updates properties if re-opened", () => {
      const store = useWorkspaceTabsStore();
      store.openTab({
        entityId: "doc-1",
        type: "doc",
        title: "Old Title",
      });
      store.openTab({
        entityId: "doc-2",
        type: "doc",
        title: "Doc 2",
      });

      expect(store.openTabs).toHaveLength(2);
      expect(store.activeTabId).toBe("doc-doc-2");

      store.openTab({
        entityId: "doc-1",
        type: "doc",
        title: "Updated Title",
        isReadOnly: true,
      });

      expect(store.openTabs).toHaveLength(2);
      expect(store.activeTabId).toBe("doc-doc-1");
      expect(store.activeTab?.title).toBe("Updated Title");
      expect(store.activeTab?.isReadOnly).toBe(true);
    });

    it("closes tab and switches active to adjacent tab", () => {
      const store = useWorkspaceTabsStore();
      store.openTab({ entityId: "doc-1", type: "doc", title: "Doc 1" });
      store.openTab({ entityId: "doc-2", type: "doc", title: "Doc 2" });
      store.openTab({ entityId: "doc-3", type: "doc", title: "Doc 3" });

      expect(store.activeTabId).toBe("doc-doc-3");

      store.closeTab("doc-doc-3");
      expect(store.openTabs).toHaveLength(2);
      expect(store.activeTabId).toBe("doc-doc-2");

      store.closeTab("doc-doc-1");
      expect(store.openTabs).toHaveLength(1);
      expect(store.activeTabId).toBe("doc-doc-2");

      store.closeTab("doc-doc-2");
      expect(store.openTabs).toHaveLength(0);
      expect(store.activeTabId).toBeNull();
      expect(store.activeTab).toBeNull();
    });

    it("setActiveTab selects an existing tab", () => {
      const store = useWorkspaceTabsStore();
      store.openTab({ entityId: "doc-1", type: "doc", title: "Doc 1" });
      store.openTab({ entityId: "doc-2", type: "doc", title: "Doc 2" });

      store.setActiveTab("doc-doc-1");
      expect(store.activeTabId).toBe("doc-doc-1");
    });

    it("updateTabTitle updates title across open tabs and split pane", () => {
      const store = useWorkspaceTabsStore();
      store.openTab({ entityId: "doc-1", type: "doc", title: "Doc 1" });
      store.openSplit({ entityId: "doc-1", type: "doc", title: "Doc 1" });

      store.updateTabTitle("doc-1", "Renamed Doc 1");
      expect(store.openTabs[0]?.title).toBe("Renamed Doc 1");
      expect(store.splitItem?.title).toBe("Renamed Doc 1");
    });
  });

  describe("split pane operations", () => {
    it("opens split pane on desktop width >= 896px", () => {
      window.innerWidth = 1024;
      const store = useWorkspaceTabsStore();

      const item = store.openSplit({
        entityId: "note-1",
        type: "note",
        title: "Quick Note",
      });

      expect(store.isSplitOpen).toBe(true);
      expect(store.splitItem).toEqual(item);
      expect(item.isReadOnly).toBe(true);
      expect(store.openTabs).toHaveLength(0); // Split does not pollute open tabs
    });

    it("delegates to openTab on screens < 896px", () => {
      window.innerWidth = 600;
      const store = useWorkspaceTabsStore();

      store.openSplit({
        entityId: "todo-1",
        type: "todo",
        title: "Sprint Tasks",
      });

      expect(store.isSplitOpen).toBe(false);
      expect(store.splitItem).toBeNull();
      expect(store.openTabs).toHaveLength(1);
      expect(store.activeTabId).toBe("todo-todo-1");
    });

    it("closes split pane", () => {
      const store = useWorkspaceTabsStore();
      store.openSplit({ entityId: "doc-2", type: "doc", title: "Doc 2" });
      expect(store.isSplitOpen).toBe(true);

      store.closeSplit();
      expect(store.isSplitOpen).toBe(false);
      expect(store.splitItem).toBeNull();
    });

    it("clamps split width percentage between 25% and 65%", () => {
      const store = useWorkspaceTabsStore();
      expect(store.splitWidthPercentage).toBe(DEFAULT_SPLIT_WIDTH_PERCENT);

      store.setSplitWidth(10);
      expect(store.splitWidthPercentage).toBe(MIN_SPLIT_WIDTH_PERCENT);

      store.setSplitWidth(80);
      expect(store.splitWidthPercentage).toBe(MAX_SPLIT_WIDTH_PERCENT);

      store.setSplitWidth(50);
      expect(store.splitWidthPercentage).toBe(50);
    });

    it("promotes split item to active editable tab and closes split", () => {
      const store = useWorkspaceTabsStore();
      store.openSplit({
        entityId: "doc-99",
        type: "doc",
        title: "Draft Spec",
        isVaulted: true,
      });

      const tab = store.promoteSplitToTab();
      expect(store.isSplitOpen).toBe(false);
      expect(store.splitItem).toBeNull();
      expect(store.openTabs).toHaveLength(1);
      expect(tab?.id).toBe("doc-doc-99");
      expect(tab?.isReadOnly).toBe(false);
      expect(tab?.isVaulted).toBe(true);
    });
  });

  describe("reset", () => {
    it("clears tabs and split state", () => {
      const store = useWorkspaceTabsStore();
      store.openTab({ entityId: "doc-1", type: "doc", title: "Doc 1" });
      store.openSplit({ entityId: "doc-2", type: "doc", title: "Doc 2" });
      store.setSplitWidth(55);

      store.reset();
      expect(store.openTabs).toEqual([]);
      expect(store.activeTabId).toBeNull();
      expect(store.splitItem).toBeNull();
      expect(store.splitWidthPercentage).toBe(DEFAULT_SPLIT_WIDTH_PERCENT);
    });
  });
});

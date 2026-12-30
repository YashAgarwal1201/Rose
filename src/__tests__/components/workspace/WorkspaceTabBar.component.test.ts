// src/__tests__/components/workspace/WorkspaceTabBar.component.test.ts
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import WorkspaceTabBar from "@/components/workspace/WorkspaceTabBar.vue";
import { useWorkspaceTabsStore } from "@/stores/workspaceTabs";

const mockPush = vi.fn();
vi.mock("vue-router", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

describe("WorkspaceTabBar.vue", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    mockPush.mockClear();
  });

  it("renders nothing when there are no open tabs", () => {
    const wrapper = mount(WorkspaceTabBar);
    expect(wrapper.find("nav").exists()).toBe(false);
  });

  it("renders open tabs with their respective titles and type icons", () => {
    const store = useWorkspaceTabsStore();
    store.openTab({ entityId: "doc-1", type: "doc", title: "Project Spec" });
    store.openTab({ entityId: "todo-1", type: "todo", title: "Action Items" });
    store.openTab({ entityId: "note-1", type: "note", title: "Sketches", isVaulted: true });

    const wrapper = mount(WorkspaceTabBar);
    expect(wrapper.find("nav").exists()).toBe(true);

    const tabs = wrapper.findAll("[role='tab']");
    expect(tabs).toHaveLength(3);

    expect(wrapper.text()).toContain("Project Spec");
    expect(wrapper.text()).toContain("Action Items");
    expect(wrapper.text()).toContain("Sketches");

    // Vault lock icon is rendered for the vaulted note
    expect(wrapper.find("svg.lucide-lock").exists()).toBe(true);
  });

  it("navigates to file when tab is clicked", async () => {
    const store = useWorkspaceTabsStore();
    store.openTab({ entityId: "doc-1", type: "doc", title: "Doc 1" });
    store.openTab({ entityId: "todo-2", type: "todo", title: "Todo 2" });

    const wrapper = mount(WorkspaceTabBar);
    const tabs = wrapper.findAll("[role='tab']");

    await tabs[0]?.trigger("click");
    expect(mockPush).toHaveBeenCalledWith("/files/doc/doc-1");
    expect(store.activeTabId).toBe("doc-doc-1");
  });

  it("closes tab on close button click and navigates to next active tab", async () => {
    const store = useWorkspaceTabsStore();
    store.openTab({ entityId: "doc-1", type: "doc", title: "Doc 1" });
    store.openTab({ entityId: "doc-2", type: "doc", title: "Doc 2" });

    const wrapper = mount(WorkspaceTabBar);
    const closeButtons = wrapper.findAll("button[aria-label^='Close tab']");
    expect(closeButtons).toHaveLength(2);

    // Close the currently active tab (doc-2)
    await closeButtons[1]?.trigger("click");

    expect(store.openTabs).toHaveLength(1);
    expect(store.activeTabId).toBe("doc-doc-1");
    expect(mockPush).toHaveBeenCalledWith("/files/doc/doc-1");
  });

  it("navigates to /files when closing the last remaining tab", async () => {
    const store = useWorkspaceTabsStore();
    store.openTab({ entityId: "doc-1", type: "doc", title: "Sole Doc" });

    const wrapper = mount(WorkspaceTabBar);
    const closeBtn = wrapper.find("button[aria-label^='Close tab']");

    await closeBtn.trigger("click");

    expect(store.openTabs).toHaveLength(0);
    expect(store.activeTabId).toBeNull();
    expect(mockPush).toHaveBeenCalledWith("/files");
  });

  it("cycles through tabs using arrow keys", async () => {
    const store = useWorkspaceTabsStore();
    store.openTab({ entityId: "doc-1", type: "doc", title: "Doc 1" });
    store.openTab({ entityId: "doc-2", type: "doc", title: "Doc 2" });
    store.setActiveTab("doc-doc-1");

    const wrapper = mount(WorkspaceTabBar);
    const tabs = wrapper.findAll("[role='tab']");

    await tabs[0]?.trigger("keydown", { key: "ArrowRight" });
    expect(mockPush).toHaveBeenCalledWith("/files/doc/doc-2");
    expect(store.activeTabId).toBe("doc-doc-2");
  });

  it("applies position classes correctly", () => {
    const store = useWorkspaceTabsStore();
    store.openTab({ entityId: "doc-1", type: "doc", title: "Doc 1" });

    const topWrapper = mount(WorkspaceTabBar, { props: { position: "top" } });
    expect(topWrapper.find("nav").classes()).toContain("border-b");

    const bottomWrapper = mount(WorkspaceTabBar, { props: { position: "bottom" } });
    expect(bottomWrapper.find("nav").classes()).toContain("border-t");
  });
});

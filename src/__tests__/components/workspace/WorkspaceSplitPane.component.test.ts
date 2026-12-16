// src/__tests__/components/workspace/WorkspaceSplitPane.component.test.ts
import { beforeEach, describe, expect, it } from "vitest";
import { mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import WorkspaceSplitPane from "@/components/workspace/WorkspaceSplitPane.vue";
import { useWorkspaceTabsStore } from "@/stores/workspaceTabs";

describe("WorkspaceSplitPane.vue", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    window.innerWidth = 1200;
  });

  it("renders nothing when split view is closed", () => {
    const wrapper = mount(WorkspaceSplitPane);
    expect(wrapper.find("aside").exists()).toBe(false);
  });

  it("renders split pane with header and doc viewer when open", () => {
    const store = useWorkspaceTabsStore();
    store.openSplit({
      entityId: "doc-1",
      type: "doc",
      title: "Project RFC",
    });

    const wrapper = mount(WorkspaceSplitPane);
    expect(wrapper.find("aside").exists()).toBe(true);
    expect(wrapper.text()).toContain("Project RFC");
    expect(wrapper.text()).toContain("doc");
    expect(wrapper.findComponent({ name: "DocReadOnlyViewer" }).exists()).toBe(true);
  });

  it("renders todo viewer when type is todo", () => {
    const store = useWorkspaceTabsStore();
    store.openSplit({
      entityId: "list-1",
      type: "todo",
      title: "Milestone Tasks",
    });

    const wrapper = mount(WorkspaceSplitPane);
    expect(wrapper.text()).toContain("Milestone Tasks");
    expect(wrapper.findComponent({ name: "TodoReadOnlyViewer" }).exists()).toBe(true);
  });

  it("renders note viewer when type is note", () => {
    const store = useWorkspaceTabsStore();
    store.openSplit({
      entityId: "note-1",
      type: "note",
      title: "Whiteboard Sketch",
    });

    const wrapper = mount(WorkspaceSplitPane);
    expect(wrapper.text()).toContain("Whiteboard Sketch");
    expect(wrapper.findComponent({ name: "NoteReadOnlyViewer" }).exists()).toBe(true);
  });

  it("closes split view when close button is clicked", async () => {
    const store = useWorkspaceTabsStore();
    store.openSplit({
      entityId: "doc-1",
      type: "doc",
      title: "Design Notes",
    });

    const wrapper = mount(WorkspaceSplitPane);
    const closeBtn = wrapper.find("button[aria-label='Close split view']");
    expect(closeBtn.exists()).toBe(true);

    await closeBtn.trigger("click");
    expect(store.isSplitOpen).toBe(false);
    expect(wrapper.emitted("close")).toBeDefined();
  });

  it("promotes split item to tab when promote button is clicked", async () => {
    const store = useWorkspaceTabsStore();
    store.openSplit({
      entityId: "doc-1",
      type: "doc",
      title: "Design Notes",
    });

    const wrapper = mount(WorkspaceSplitPane);
    const promoteBtn = wrapper.find("button[aria-label='Open in new tab / Edit']");
    expect(promoteBtn.exists()).toBe(true);

    await promoteBtn.trigger("click");
    expect(store.isSplitOpen).toBe(false);
    expect(store.openTabs).toHaveLength(1);
    expect(wrapper.emitted("promote")).toBeDefined();
  });

  it("closes on Escape key press", async () => {
    const store = useWorkspaceTabsStore();
    store.openSplit({
      entityId: "doc-1",
      type: "doc",
      title: "Design Notes",
    });

    mount(WorkspaceSplitPane);
    expect(store.isSplitOpen).toBe(true);

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(store.isSplitOpen).toBe(false);
  });
});

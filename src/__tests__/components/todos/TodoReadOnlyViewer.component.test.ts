// src/__tests__/components/todos/TodoReadOnlyViewer.component.test.ts
import { beforeEach, describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import TodoReadOnlyViewer from "@/components/todos/TodoReadOnlyViewer.vue";
import { useTodosStore } from "@/stores/todos";

describe("TodoReadOnlyViewer.vue", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it("renders task list and allows toggling task completion", async () => {
    const todosStore = useTodosStore();
    vi.spyOn(todosStore, "getTodoList").mockResolvedValue({
      id: "list-1",
      name: "Sprint Checklist",
      folderId: null,
      isVaulted: false,
      iv: null,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      lastOpenedAt: null,
    });

    todosStore.todos = [
      {
        id: "task-1",
        listId: "list-1",
        title: "Deploy release",
        status: "todo",
        priority: "high",
        dueDate: null,
        isVaulted: false,
        iv: null,
        createdAt: 100,
        updatedAt: 100,
      },
      {
        id: "task-2",
        listId: "list-1",
        title: "Review docs",
        status: "done",
        priority: "low",
        dueDate: null,
        isVaulted: false,
        iv: null,
        createdAt: 200,
        updatedAt: 200,
      },
    ];

    vi.spyOn(todosStore, "loadTodos").mockImplementation(async () => {});
    const toggleSpy = vi.spyOn(todosStore, "toggleDone").mockResolvedValue();

    const wrapper = mount(TodoReadOnlyViewer, {
      props: { listId: "list-1" },
    });

    await flushPromises();

    expect(wrapper.text()).toContain("Sprint Checklist");
    expect(wrapper.text()).toContain("Deploy release");
    expect(wrapper.text()).toContain("Review docs");
    expect(wrapper.text()).toContain("1 of 2 completed");

    // Click checkbox of first task
    const checkboxes = wrapper.findAll("input[type='checkbox']");
    expect(checkboxes).toHaveLength(2);
    await checkboxes[0]?.trigger("change");

    expect(toggleSpy).toHaveBeenCalledWith("task-1");
  });

  it("renders error state when list is not found or trashed", async () => {
    const todosStore = useTodosStore();
    vi.spyOn(todosStore, "getTodoList").mockResolvedValue(undefined);

    const wrapper = mount(TodoReadOnlyViewer, {
      props: { listId: "deleted-list" },
    });

    await flushPromises();

    expect(wrapper.text()).toContain("List Unavailable");
    expect(wrapper.text()).toContain("This task list was moved to trash or deleted.");
  });
});

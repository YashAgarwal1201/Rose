// src/__tests__/components/notes/NoteReadOnlyViewer.component.test.ts
import { beforeEach, describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import NoteReadOnlyViewer from "@/components/notes/NoteReadOnlyViewer.vue";
import { useNotesStore } from "@/stores/notes";

describe("NoteReadOnlyViewer.vue", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it("renders note preview with thumbnail", async () => {
    const notesStore = useNotesStore();
    vi.spyOn(notesStore, "getNote").mockResolvedValue({
      id: "note-1",
      title: "Project Sketch",
      folderId: null,
      canvasJSON: { version: "5.3.0", objects: [] },
      backgroundColor: "#fffdfa",
      backgroundPattern: "dots",
      thumbnail: "data:image/png;base64,samplethumbnaildata",
      isVaulted: false,
      iv: null,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      lastOpenedAt: null,
    });

    const wrapper = mount(NoteReadOnlyViewer, {
      props: { noteId: "note-1" },
    });

    await flushPromises();

    expect(wrapper.text()).toContain("Project Sketch");
    expect(wrapper.text()).toContain("Read-only");
    const img = wrapper.find("img");
    expect(img.exists()).toBe(true);
    expect(img.attributes("src")).toBe("data:image/png;base64,samplethumbnaildata");
  });

  it("renders error state when note is not found or trashed", async () => {
    const notesStore = useNotesStore();
    vi.spyOn(notesStore, "getNote").mockResolvedValue(undefined);

    const wrapper = mount(NoteReadOnlyViewer, {
      props: { noteId: "deleted-note" },
    });

    await flushPromises();

    expect(wrapper.text()).toContain("Note Unavailable");
    expect(wrapper.text()).toContain("This note was moved to trash or deleted.");
  });
});

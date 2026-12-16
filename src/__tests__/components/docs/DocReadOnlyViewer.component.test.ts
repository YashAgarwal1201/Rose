// src/__tests__/components/docs/DocReadOnlyViewer.component.test.ts
import { beforeEach, describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import DocReadOnlyViewer from "@/components/docs/DocReadOnlyViewer.vue";
import { useDocsStore } from "@/stores/docs";

describe("DocReadOnlyViewer.vue", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it("renders document title and content from docId", async () => {
    const docsStore = useDocsStore();
    vi.spyOn(docsStore, "getDoc").mockResolvedValue({
      id: "doc-1",
      title: "System Architecture",
      folderId: null,
      contentJSON: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [{ type: "text", text: "Overview of system architecture." }],
          },
        ],
      },
      isVaulted: false,
      iv: null,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      lastOpenedAt: null,
    });

    const wrapper = mount(DocReadOnlyViewer, {
      props: { docId: "doc-1" },
    });

    await flushPromises();

    expect(wrapper.text()).toContain("System Architecture");
    expect(wrapper.text()).toContain("Read-only");
    expect(wrapper.text()).toContain("Overview of system architecture.");
  });

  it("renders error state when document is not found or trashed", async () => {
    const docsStore = useDocsStore();
    vi.spyOn(docsStore, "getDoc").mockResolvedValue(undefined);

    const wrapper = mount(DocReadOnlyViewer, {
      props: { docId: "deleted-doc" },
    });

    await flushPromises();

    expect(wrapper.text()).toContain("Document Unavailable");
    expect(wrapper.text()).toContain("This document was moved to trash or deleted.");
  });
});

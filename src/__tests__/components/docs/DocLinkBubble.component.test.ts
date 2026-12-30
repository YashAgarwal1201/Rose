// src/__tests__/components/docs/DocLinkBubble.component.test.ts
import { describe, expect, it } from "vitest";
import { mount } from "@vue/test-utils";
import DocLinkBubble from "@/components/docs/DocLinkBubble.vue";

describe("DocLinkBubble.vue", () => {
  const dummyRect = {
    bottom: 100,
    height: 20,
    left: 50,
    right: 150,
    top: 80,
    width: 100,
    x: 50,
    y: 80,
    toJSON: () => {},
  } as DOMRect;

  it("renders when isOpen is true with anchorRect", () => {
    const wrapper = mount(DocLinkBubble, {
      props: {
        isOpen: true,
        url: "/files/doc/doc-123",
        anchorRect: dummyRect,
      },
    });

    const tooltip = document.body.querySelector("[role='tooltip']");
    expect(tooltip).not.toBeNull();
    expect(tooltip?.textContent).toContain("doc-123");
    wrapper.unmount();
  });

  it("emits openSplit when split button is clicked for internal link", async () => {
    const wrapper = mount(DocLinkBubble, {
      props: {
        isOpen: true,
        url: "/files/doc/doc-123",
        anchorRect: dummyRect,
      },
    });

    const splitBtn = document.body.querySelector("button[aria-label='Open in split view']");
    expect(splitBtn).not.toBeNull();
    splitBtn?.dispatchEvent(new MouseEvent("click", { bubbles: true }));

    expect(wrapper.emitted("openSplit")).toBeDefined();
    expect(wrapper.emitted("openSplit")?.[0]).toEqual(["/files/doc/doc-123"]);
    wrapper.unmount();
  });

  it("emits openTab when tab button is clicked for internal link", async () => {
    const wrapper = mount(DocLinkBubble, {
      props: {
        isOpen: true,
        url: "/files/todo/todo-abc",
        anchorRect: dummyRect,
      },
    });

    const tabBtn = document.body.querySelector("button[aria-label='Open as workspace tab']");
    expect(tabBtn).not.toBeNull();
    tabBtn?.dispatchEvent(new MouseEvent("click", { bubbles: true }));

    expect(wrapper.emitted("openTab")).toBeDefined();
    expect(wrapper.emitted("openTab")?.[0]).toEqual(["/files/todo/todo-abc"]);
    wrapper.unmount();
  });
});

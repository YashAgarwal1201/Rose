// src/__tests__/utils/workspaceSync.unit.test.ts
import { beforeEach, describe, expect, it } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import { createPinia, setActivePinia } from "pinia";
import db from "@/db";
import { useWorkspaceTabsStore } from "@/stores/workspaceTabs";
import { syncRenamedEntityTitle } from "@/utils/workspaceSync";

async function freshDb(): Promise<void> {
  db.close();
  globalThis.indexedDB = new IDBFactory();
  await db.open();
}

describe("workspaceSync.ts", () => {
  beforeEach(async () => {
    setActivePinia(createPinia());
    await freshDb();
    await db.docs.clear();
  });

  it("updates open tabs and updates matching link text in docs", async () => {
    const tabsStore = useWorkspaceTabsStore();
    tabsStore.openTab({
      entityId: "doc-target",
      type: "doc",
      title: "Original Spec",
    });

    // Add a document that links to doc-target
    await db.docs.add({
      id: "doc-parent",
      folderId: null,
      title: "Parent Doc",
      isVaulted: false,
      iv: null,
      createdAt: 100,
      updatedAt: 100,
      lastOpenedAt: null,
      contentJSON: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [
              {
                type: "text",
                text: "Original Spec",
                marks: [
                  {
                    type: "link",
                    attrs: { href: "/files/doc/doc-target" },
                  },
                ],
              },
            ],
          },
        ],
      },
    });

    await syncRenamedEntityTitle("doc", "doc-target", "Renamed Spec V2");

    // 1. Verifies tab title updated
    expect(tabsStore.openTabs[0]?.title).toBe("Renamed Spec V2");

    // 2. Verifies doc content link text was updated in DB
    const updatedDoc = await db.docs.get("doc-parent");
    const firstPara = (updatedDoc?.contentJSON as any)?.content?.[0];
    const textNode = firstPara?.content?.[0];
    expect(textNode?.text).toBe("Renamed Spec V2");
  });
});

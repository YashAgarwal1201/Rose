// src/utils/workspaceSync.ts
import db from "@/db";
import type { FeatureType } from "@/db/types";
import { useWorkspaceTabsStore } from "@/stores/workspaceTabs";

interface ProseMirrorNode {
  type?: string;
  text?: string;
  content?: ProseMirrorNode[];
  marks?: Array<{
    type?: string;
    attrs?: Record<string, unknown>;
  }>;
}

function updateLinkMarksInTree(
  node: ProseMirrorNode,
  targetHref: string,
  newTitle: string,
): boolean {
  let changed = false;
  if (!node) return false;

  if (Array.isArray(node.content)) {
    for (const child of node.content) {
      if (child.type === "text" && Array.isArray(child.marks)) {
        const linkMark = child.marks.find(
          (m) =>
            m.type === "link" &&
            typeof m.attrs?.href === "string" &&
            m.attrs.href.includes(targetHref),
        );
        if (linkMark && child.text !== newTitle) {
          child.text = newTitle;
          changed = true;
        }
      }
      if (child.content) {
        if (updateLinkMarksInTree(child, targetHref, newTitle)) {
          changed = true;
        }
      }
    }
  }
  return changed;
}

/**
 * Synchronizes title across workspace tabs and updates ProseMirror link nodes
 * in other documents that reference the renamed entity.
 */
export async function syncRenamedEntityTitle(
  type: FeatureType,
  entityId: string,
  newTitle: string,
): Promise<void> {
  const tabsStore = useWorkspaceTabsStore();
  tabsStore.updateTabTitle(entityId, newTitle);

  try {
    const targetHref = `/files/${type}/${entityId}`;
    const allDocs = await db.docs.toArray();

    for (const doc of allDocs) {
      if (!doc.contentJSON || doc.trashedAt) continue;

      const content = structuredClone(doc.contentJSON) as ProseMirrorNode;
      const wasUpdated = updateLinkMarksInTree(content, targetHref, newTitle);

      if (wasUpdated) {
        await db.docs.update(doc.id, {
          contentJSON: content as Record<string, unknown>,
          updatedAt: Date.now(),
        });
      }
    }
  } catch (err) {
    // Non-blocking sync failure should not interrupt rename flow
    console.warn("Failed to synchronize linked document titles:", err);
  }
}

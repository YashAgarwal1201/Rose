<!-- src/views/docs/DocView.vue -->
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { type Editor, useEditor } from "@tiptap/vue-3";
import StarterKit from "@tiptap/starter-kit";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import TextAlign from "@tiptap/extension-text-align";
import { Color, TextStyle } from "@tiptap/extension-text-style";
import { Highlight } from "@tiptap/extension-highlight";
import { Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table";
import Underline from "@tiptap/extension-underline";
import Subscript from "@tiptap/extension-subscript";
import Superscript from "@tiptap/extension-superscript";
import { Markdown } from "@tiptap/markdown";
import { PaginationPlus } from "tiptap-pagination-plus";

import DocHeader from "@/components/docs/DocHeader.vue";
import DocToolbar from "@/components/docs/DocToolbar.vue";
import DocTableContextBar from "@/components/docs/DocTableContextBar.vue";
import DocPageViewSheet from "@/components/docs/DocPageViewSheet.vue";
import DocLinkModal from "@/components/docs/DocLinkModal.vue";
import DocLinkBubble from "@/components/docs/DocLinkBubble.vue";
import WorkspaceSplitPane from "@/components/workspace/WorkspaceSplitPane.vue";
import WorkspaceTabBar from "@/components/workspace/WorkspaceTabBar.vue";
import ErrorBoundary from "@/components/ui/ErrorBoundary.vue";
import RoseModal from "@/components/ui/RoseModal.vue";
import VaultAuthView from "@/components/ui/VaultAuthView.vue";
import { formatBytes } from "@/utils/formatBytes";
import { formatRelativeTime } from "@/utils/formatRelativeTime";

import { useToast } from "@/composables/ui/useToast";
import { useDocumentTitle } from "@/composables/app/useDocumentTitle";
import { useKeyboardShortcuts } from "@/composables/app/useKeyboardShortcuts";
import { useToolbarPosition } from "@/composables/ui/useToolbarPosition";
import {
  A4_SHEET_GAP_PX,
  A4_SHEET_HEIGHT_PX,
  A4_SHEET_WIDTH_PX,
  usePageView,
} from "@/composables/docs/usePageView";
import { useDocExport } from "@/composables/docs/useDocExport";
import { useDocPersistence } from "@/composables/docs/useDocPersistence";
import { fileToDataUrl, useDocFileImport } from "@/composables/docs/useDocFileImport";
import { MAX_TABLE_COLS, MAX_TABLE_ROWS } from "@/composables/docs/useDocTableActions";
import { TOAST_AUTO_DISMISS_MS } from "@/utils/constants";
import { SPLIT_VIEW_MIN_WIDTH_PX, useWorkspaceTabsStore } from "@/stores/workspaceTabs";
import { useSettingsStore } from "@/stores/settings";

const { pathMatch } = defineProps<{ pathMatch?: string | string[] }>();

const router = useRouter();
const route = useRoute();
const workspaceTabsStore = useWorkspaceTabsStore();
const settingsStore = useSettingsStore();
const { showToast } = useToast();

const segments = computed(() =>
  Array.isArray(pathMatch) ? pathMatch : pathMatch ? [pathMatch] : [],
);

const { effectivePosition, savedPosition, isVertical, isMobile, setPosition } =
  useToolbarPosition();
const isDesktop = computed(() => !isMobile.value);
const {
  isPageView,
  togglePageView,
  isFullWidth,
  toggleFullWidth,
  zoomLevel,
  effectiveScale,
  setContainerWidth,
  setZoom,
  zoomIn,
  zoomOut,
  pageCount,
  setPageCount,
  totalSheetHeight,
} = usePageView();

const isReadMode = ref(isMobile.value);
const editorScrollContainerRef = ref<HTMLElement | null>(null);
let resizeObserver: ResizeObserver | null = null;
const a11yAnnouncement = ref("");

function announceA11y(msg: string) {
  a11yAnnouncement.value = "";
  nextTick(() => {
    a11yAnnouncement.value = msg;
  });
}

function handleTogglePageView() {
  togglePageView();
  announceA11y(
    isPageView.value
      ? "Switched to Page View. A4 print layout active."
      : "Switched to Continuous View.",
  );
}

function handleToggleFullWidth() {
  toggleFullWidth();
  announceA11y(
    isFullWidth.value ? "Full width layout enabled." : "Standard readable width (72ch) enabled.",
  );
}

function handleZoomIn() {
  zoomIn();
  announceA11y(`Zoom increased to ${Math.round(effectiveScale.value * 100)}%`);
}

function handleZoomOut() {
  zoomOut();
  announceA11y(`Zoom decreased to ${Math.round(effectiveScale.value * 100)}%`);
}

function handleCycleZoom() {
  cycleZoom();
  announceA11y(
    zoomLevel.value === "fit"
      ? "Zoom set to Fit to width"
      : `Zoom set to ${Math.round(effectiveScale.value * 100)}%`,
  );
}

function updateContainerWidth() {
  if (editorScrollContainerRef.value) {
    setContainerWidth(editorScrollContainerRef.value.clientWidth);
  }
}

function cycleZoom() {
  if (zoomLevel.value === "fit") {
    setZoom(1);
  } else if (zoomLevel.value === 1) {
    setZoom(1.25);
  } else if (zoomLevel.value === 1.25) {
    setZoom(0.75);
  } else if (zoomLevel.value === 0.75) {
    setZoom("fit");
  } else {
    setZoom("fit");
  }
}

// Editor ref for persistence, export, and toolbar
const editor = shallowRef<Editor | undefined>(undefined);

// Persistence composable
const {
  currentDoc,
  isVaultLocked,
  isRenaming,
  renameValue,
  saveContent,
  flushPendingSave,
  loadDoc,
  goBack,
  startRenameTitle,
  confirmRenameTitle,
  cancelRenameTitle,
} = useDocPersistence({
  editor,
  router,
  isPageView,
  isReadMode,
  isMobile,
  segments,
});

useDocumentTitle(() => currentDoc.value?.title || "Doc");

const isInfoOpen = ref(false);
const docWordCount = computed(() => {
  const text = editor.value?.getText().trim() ?? "";
  return text ? text.split(/\s+/).length : 0;
});
const docCharCount = computed(() => editor.value?.getText().length ?? 0);
const docEstimatedSize = computed(() => {
  const bytes = new Blob([JSON.stringify(currentDoc.value?.contentJSON ?? {})]).size;
  return formatBytes(bytes);
});

// Export composable
const isExportMenuOpen = ref(false);
const docTitle = computed(() => currentDoc.value?.title);
const { exportAsHtml, exportAsMarkdown, exportAsText, exportAsPdf } = useDocExport(
  editor,
  docTitle,
  isExportMenuOpen,
);

// File import composable
const {
  fileInputRef,
  csvFileInputRef,
  triggerImagePick,
  handleImageSelect,
  triggerCsvPick,
  handleCsvSelect,
} = useDocFileImport({ editor });

// Table extensions
const BorderedTable = Table.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      bordered: {
        default: true,
        parseHTML: (element) => element.getAttribute("data-bordered") !== "false",
        renderHTML: (attributes) => ({
          "data-bordered": attributes.bordered ? "true" : "false",
        }),
      },
    };
  },
});

const ColorableTableCell = TableCell.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      backgroundColor: {
        default: null,
        parseHTML: (element) => element.style.backgroundColor || null,
        renderHTML: (attributes) =>
          attributes.backgroundColor
            ? { style: `background-color: ${attributes.backgroundColor}` }
            : {},
      },
    };
  },
});

const ColorableTableHeader = TableHeader.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      backgroundColor: {
        default: null,
        parseHTML: (element) => element.style.backgroundColor || null,
        renderHTML: (attributes) =>
          attributes.backgroundColor
            ? { style: `background-color: ${attributes.backgroundColor}` }
            : {},
      },
    };
  },
});

function insertTable(rows: number, cols: number) {
  editor.value?.chain().focus().insertTable({ rows, cols, withHeaderRow: true }).run();
}

// Link modal and link preview bubble state
const isLinkModalOpen = ref(false);
const linkModalText = ref("");
const linkModalUrl = ref("");
const isEditingLink = ref(false);
const savedLinkSelection = ref<{ from: number; to: number }>({ from: 0, to: 0 });

const isLinkBubbleOpen = ref(false);
const linkBubbleUrl = ref("");
const linkBubbleAnchorRect = ref<DOMRect | null>(null);

function setLink() {
  if (!editor.value) return;
  const { from, to, empty } = editor.value.state.selection;
  savedLinkSelection.value = { from, to };
  const activeUrl = (editor.value.getAttributes("link").url as string) || "";
  const selectedText = empty ? "" : editor.value.state.doc.textBetween(from, to, " ");

  linkModalText.value = selectedText;
  linkModalUrl.value = activeUrl;
  isEditingLink.value = Boolean(activeUrl);
  isLinkModalOpen.value = true;
  isLinkBubbleOpen.value = false;
}

function handleApplyLink({ text, url }: { text: string; url: string }) {
  if (!editor.value) return;
  const { from, to } = savedLinkSelection.value;
  const isCollapsed = from === to;

  if (!isCollapsed) {
    const existingText = editor.value.state.doc.textBetween(from, to, " ");
    if (text && text !== existingText) {
      editor.value
        .chain()
        .focus()
        .setTextSelection({ from, to })
        .insertContent({
          type: "text",
          text,
          marks: [{ type: "link", attrs: { href: url } }],
        })
        .run();
    } else {
      editor.value.chain().focus().setTextSelection({ from, to }).setLink({ href: url }).run();
    }
  } else {
    const displayText = text.trim() || url;
    editor.value
      .chain()
      .focus()
      .setTextSelection(from)
      .insertContent({
        type: "text",
        text: displayText,
        marks: [{ type: "link", attrs: { href: url } }],
      })
      .run();
  }

  isLinkModalOpen.value = false;
}

function handleUnlink() {
  if (!editor.value) return;
  const { from, to } = savedLinkSelection.value;
  editor.value
    .chain()
    .focus()
    .setTextSelection({ from, to })
    .extendMarkRange("link")
    .unsetLink()
    .run();
  isLinkModalOpen.value = false;
  isLinkBubbleOpen.value = false;
}

function handleOpenLink(url: string) {
  isLinkBubbleOpen.value = false;
  if (url.startsWith("/")) {
    const match = url.match(/^\/files\/(doc|note|todo)\/(.+)$/);
    if (match && match[1] && match[2]) {
      const type = match[1];
      const entityId = match[2];
      if (type === "doc" && entityId === currentDoc.value?.id) {
        showToast("This link references the current document", "info", TOAST_AUTO_DISMISS_MS);
        return;
      }
      if (settingsStore.linkedDocOpenBehavior === "split" && window.innerWidth >= 896) {
        workspaceTabsStore.openSplit({
          entityId,
          type: type as "doc" | "note" | "todo",
          title: "",
        });
        return;
      } else if (settingsStore.linkedDocOpenBehavior === "new-browser-tab") {
        window.open(url, "_blank", "noopener,noreferrer");
        return;
      }
    }
    router.push(url);
  } else {
    window.open(url, "_blank", "noopener,noreferrer");
  }
}

function handlePromoteSplit(item: { entityId: string; type: string }) {
  if (item.type === "doc") {
    router.push(`/files/doc/${item.entityId}`);
  } else if (item.type === "todo") {
    router.push(`/files/todo/${item.entityId}`);
  } else if (item.type === "note") {
    router.push(`/files/note/${item.entityId}`);
  }
}

function handleOpenLinkSplit(url: string) {
  isLinkBubbleOpen.value = false;
  const match = url.match(/^\/files\/(doc|note|todo)\/(.+)$/);
  if (match && match[1] && match[2]) {
    const type = match[1] as "doc" | "note" | "todo";
    const entityId = match[2];
    if (type === "doc" && entityId === currentDoc.value?.id) {
      showToast("This link references the current document", "info", TOAST_AUTO_DISMISS_MS);
      return;
    }
    workspaceTabsStore.openSplit({ entityId, type, title: "" });
  } else {
    handleOpenLink(url);
  }
}

function handleOpenLinkTab(url: string) {
  isLinkBubbleOpen.value = false;
  const match = url.match(/^\/files\/(doc|note|todo)\/(.+)$/);
  if (match && match[1] && match[2]) {
    const type = match[1] as "doc" | "note" | "todo";
    const entityId = match[2];
    workspaceTabsStore.openTab({ entityId, type, title: "" });
    router.push(url);
  } else {
    handleOpenLink(url);
  }
}

function handleEditFromBubble() {
  if (!editor.value) return;
  const activeUrl = linkBubbleUrl.value;
  const { from, to } = savedLinkSelection.value;
  const selectedText = from !== to ? editor.value.state.doc.textBetween(from, to, " ") : "";

  linkModalUrl.value = activeUrl;
  linkModalText.value = selectedText;
  isEditingLink.value = true;
  isLinkBubbleOpen.value = false;
  isLinkModalOpen.value = true;
}

// Tiptap Editor initialization
const tiptapEditor = useEditor({
  editable: !isReadMode.value,
  autofocus: !isReadMode.value && !isMobile.value ? "end" : false,
  content: "",
  extensions: [
    StarterKit.configure({ link: false, underline: false }),
    TaskList,
    TaskItem.configure({
      nested: true,
      onReadOnlyChecked(node, checked) {
        if (!editor.value || !currentDoc.value) {
          return false;
        }
        let foundPos: number | null = null;
        editor.value.state.doc.descendants((docNode, pos) => {
          if (docNode === node) {
            foundPos = pos;
            return false;
          }
          return true;
        });
        if (foundPos !== null) {
          const { tr } = editor.value.state;
          tr.setNodeMarkup(foundPos, undefined, { ...node.attrs, checked });
          editor.value.view.dispatch(tr);
          saveContent(currentDoc.value.id);
          return true;
        }
        return false;
      },
    }),
    Link.configure({
      openOnClick: false,
      autolink: true,
      linkOnPaste: true,
      defaultProtocol: "https",
    }),
    Image,
    Placeholder.configure({ placeholder: "Start writing…" }),
    TextAlign.configure({ types: ["heading", "paragraph"] }),
    TextStyle,
    Color,
    Highlight.configure({ multicolor: true }),
    Underline,
    Subscript,
    Superscript,
    BorderedTable.configure({ resizable: true, lastColumnResizable: true, cellMinWidth: 60 }),
    TableRow,
    ColorableTableCell,
    ColorableTableHeader,
    Markdown.configure({ markedOptions: { gfm: true } }),
    PaginationPlus.configure({
      enabled: isPageView.value,
      pageHeight: A4_SHEET_HEIGHT_PX,
      pageWidth: A4_SHEET_WIDTH_PX,
      pageGap: A4_SHEET_GAP_PX,
      marginTop: 76,
      marginBottom: 76,
      marginLeft: 68,
      marginRight: 68,
      contentMarginTop: 0,
      contentMarginBottom: 0,
      pageBreakBackground: "var(--desk-bg, #ded6d8)",
      footerRight: "",
    }),
  ],
  onCreate({ editor: currentEditor }) {
    if (isPageView.value) {
      currentEditor.commands?.enablePagination?.();
    } else {
      currentEditor.commands?.disablePagination?.();
    }
  },
  onTransaction() {
    if (!isPageView.value) return;
    requestAnimationFrame(() => {
      if (editor.value?.view?.dom && isPageView.value) {
        const paginationElement = editor.value.view.dom.querySelector("[data-rm-pagination]");
        const count = paginationElement?.children?.length || 1;
        setPageCount(count);
      }
    });
  },
  editorProps: {
    handleClick(view, pos, event) {
      const target = event.target as HTMLElement;
      const link = target.closest("a");
      if (!link) {
        isLinkBubbleOpen.value = false;
        return false;
      }

      const href = link.getAttribute("href") ?? "";

      // In read mode, or with Cmd/Ctrl pressed: follow link directly
      if (isReadMode.value || event.metaKey || event.ctrlKey) {
        event.preventDefault();
        handleOpenLink(href);
        return true;
      }

      // In edit mode (mobile touch or desktop click): show the floating link bubble
      event.preventDefault();
      linkBubbleUrl.value = href;
      linkBubbleAnchorRect.value = link.getBoundingClientRect();
      isLinkBubbleOpen.value = true;

      let start = pos;
      let end = pos;
      while (
        start > 0 &&
        view.state.doc
          .resolve(start - 1)
          .marks()
          .some((m) => m.type.name === "link")
      ) {
        start--;
      }
      while (
        end < view.state.doc.content.size &&
        view.state.doc
          .resolve(end + 1)
          .marks()
          .some((m) => m.type.name === "link")
      ) {
        end++;
      }
      savedLinkSelection.value = { from: start, to: end };
      return true;
    },
    handleDrop(view, event) {
      const files = [...(event.dataTransfer?.files ?? [])].filter((f) =>
        f.type.startsWith("image/"),
      );
      if (files.length === 0) {
        return false;
      }
      event.preventDefault();
      files.forEach(async (file) => {
        const src = await fileToDataUrl(file);
        editor.value?.chain().focus().setImage({ src }).run();
      });
      return true;
    },
    handlePaste(view, event) {
      const text = event.clipboardData?.getData("text/plain")?.trim();
      // Smart Paste-to-Link: If text is a valid URL and user has text selected, wrap it!
      if (text && !view.state.selection.empty) {
        const isUrl = /^https?:\/\/[^\s]+$/i.test(text) || /^\/[^\s]+$/.test(text);
        if (isUrl) {
          event.preventDefault();
          editor.value?.chain().focus().setLink({ href: text }).run();
          return true;
        }
      }

      const files = [...(event.clipboardData?.files ?? [])].filter((f) =>
        f.type.startsWith("image/"),
      );
      if (files.length === 0) {
        return false;
      }
      event.preventDefault();
      files.forEach(async (file) => {
        const src = await fileToDataUrl(file);
        editor.value?.chain().focus().setImage({ src }).run();
      });
      return true;
    },
  },
  onUpdate() {
    if (!currentDoc.value) {
      return;
    }
    saveContent(currentDoc.value.id);
  },
});

watch(
  tiptapEditor,
  (instance) => {
    editor.value = instance;
  },
  { immediate: true },
);

watch(isPageView, (active) => {
  nextTick().then(() => {
    if (active) {
      editor.value?.commands?.enablePagination?.();
      updateContainerWidth();
      if (
        !isDesktop.value ||
        (editorScrollContainerRef.value && editorScrollContainerRef.value.clientWidth < 850)
      ) {
        setZoom("fit");
      }
      if (editor.value?.view?.dom) {
        const paginationElement = editor.value.view.dom.querySelector("[data-rm-pagination]");
        const count = paginationElement?.children?.length || 1;
        setPageCount(count);
      }
    } else {
      editor.value?.commands?.disablePagination?.();
      setPageCount(1);
    }
  });
});

watch(isReadMode, (readOnly) => {
  editor.value?.setEditable(!readOnly);
  if (!readOnly && !isMobile.value) {
    nextTick().then(() => {
      editor.value?.commands.focus("end");
    });
  }
});

const toolbarRef = ref<InstanceType<typeof DocToolbar> | null>(null);

useKeyboardShortcuts([
  {
    key: "s",
    ctrl: true,
    handler: () => {
      flushPendingSave();
      showToast("Document saved", "info", TOAST_AUTO_DISMISS_MS);
    },
  },
  {
    key: "b",
    ctrl: true,
    handler: () => {
      if (isReadMode.value) return false;
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return false;
      editor.value?.chain().focus().toggleBold().run();
    },
  },
  {
    key: "i",
    ctrl: true,
    handler: () => {
      if (isReadMode.value) return false;
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return false;
      editor.value?.chain().focus().toggleItalic().run();
    },
  },
  {
    key: "u",
    ctrl: true,
    handler: () => {
      if (isReadMode.value) return false;
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return false;
      editor.value?.chain().focus().toggleUnderline().run();
    },
  },
  {
    key: "x",
    ctrl: true,
    alt: true,
    handler: () => {
      if (isReadMode.value) return false;
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return false;
      editor.value?.chain().focus().toggleStrike().run();
    },
  },
  {
    key: "k",
    ctrl: true,
    handler: () => {
      if (isReadMode.value) return false;
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return false;
      setLink();
    },
  },
  {
    key: "s",
    ctrl: true,
    shift: true,
    handler: () => {
      if (isReadMode.value) return false;
      toolbarRef.value?.toggleExportMenu();
    },
  },
  {
    key: "p",
    ctrl: true,
    alt: true,
    handler: () => {
      if (isReadMode.value) return false;
      handleTogglePageView();
    },
  },
  {
    key: "f",
    ctrl: true,
    alt: true,
    handler: () => {
      if (isReadMode.value || isPageView.value) return false;
      handleToggleFullWidth();
    },
  },
  {
    key: "0",
    ctrl: true,
    alt: true,
    handler: () => {
      if (isReadMode.value || !isPageView.value) return false;
      setZoom("fit");
      announceA11y("Zoom set to Fit to width");
    },
  },
]);

function handleVisibilityChange() {
  if (document.visibilityState === "hidden") {
    flushPendingSave();
  }
}

const isWideScreen = ref(
  typeof window !== "undefined" ? window.innerWidth >= SPLIT_VIEW_MIN_WIDTH_PX : true,
);

function updateWideScreen() {
  if (typeof window !== "undefined") {
    isWideScreen.value = window.innerWidth >= SPLIT_VIEW_MIN_WIDTH_PX;
  }
}

watch(
  () => currentDoc.value,
  (doc) => {
    if (doc) {
      workspaceTabsStore.openTab({
        entityId: doc.id,
        type: "doc",
        title: doc.title,
        isVaulted: doc.isVaulted,
      });
    }
  },
  { immediate: true },
);

watch(
  () => currentDoc.value?.title,
  (newTitle) => {
    if (currentDoc.value && newTitle) {
      workspaceTabsStore.updateTabTitle(currentDoc.value.id, newTitle);
    }
  },
);

function initSplitFromQuery() {
  const splitParam = route.query.split;
  if (typeof splitParam === "string" && splitParam.includes("-")) {
    const [type, ...rest] = splitParam.split("-");
    const entityId = rest.join("-");
    if ((type === "doc" || type === "note" || type === "todo") && entityId) {
      if (type === "doc" && entityId === currentDoc.value?.id) {
        return;
      }
      workspaceTabsStore.openSplit({
        entityId,
        type: type as "doc" | "note" | "todo",
        title: "",
      });
    }
  }
}

watch(
  () => workspaceTabsStore.splitItem,
  (item) => {
    const currentQuery = { ...route.query };
    if (item) {
      const splitParam = `${item.type}-${item.entityId}`;
      if (currentQuery.split !== splitParam) {
        router.replace({ query: { ...currentQuery, split: splitParam } });
      }
    } else if (currentQuery.split) {
      delete currentQuery.split;
      router.replace({ query: currentQuery });
    }
  },
);

onMounted(() => {
  if (isMobile.value) {
    isReadMode.value = true;
  }
  loadDoc();
  initSplitFromQuery();
  updateWideScreen();
  updateContainerWidth();
  if (typeof ResizeObserver !== "undefined" && editorScrollContainerRef.value) {
    resizeObserver = new ResizeObserver(() => updateContainerWidth());
    resizeObserver.observe(editorScrollContainerRef.value);
  }
  window.addEventListener("resize", updateContainerWidth);
  window.addEventListener("resize", updateWideScreen);
  window.addEventListener("pagehide", flushPendingSave);
  document.addEventListener("visibilitychange", handleVisibilityChange);
});

watch(
  () => pathMatch,
  () => {
    flushPendingSave();
    isReadMode.value = isMobile.value;
    loadDoc();
  },
);

onBeforeUnmount(() => {
  flushPendingSave();
  resizeObserver?.disconnect();
  window.removeEventListener("resize", updateContainerWidth);
  window.removeEventListener("resize", updateWideScreen);
  window.removeEventListener("pagehide", flushPendingSave);
  document.removeEventListener("visibilitychange", handleVisibilityChange);
  editor.value?.destroy();
});
</script>

<template>
  <div class="flex h-full flex-col bg-rose-bg">
    <VaultAuthView v-if="isVaultLocked" @unlocked="() => loadDoc()" />
    <template v-else-if="currentDoc">
      <div class="flex flex-col h-full overflow-hidden">
        <!-- Live screen reader announcements for view and zoom adjustments -->
        <div class="sr-only" aria-live="polite" aria-atomic="true">
          {{ a11yAnnouncement }}
        </div>

        <!-- Header -->
        <DocHeader
          :title="currentDoc?.title"
          :updated-at="currentDoc?.updatedAt"
          :is-renaming="isRenaming"
          :rename-value="renameValue"
          :is-read-mode="isReadMode"
          :is-desktop="isDesktop"
          :is-page-view="isPageView"
          :is-full-width="isFullWidth"
          :page-count="pageCount"
          :zoom-level="zoomLevel"
          :effective-scale="effectiveScale"
          :saved-position="savedPosition"
          @back="goBack"
          @start-rename="startRenameTitle"
          @confirm-rename="confirmRenameTitle"
          @cancel-rename="cancelRenameTitle"
          @update:rename-value="renameValue = $event"
          @set-read-mode="isReadMode = $event"
          @toggle-page-view="handleTogglePageView"
          @toggle-full-width="handleToggleFullWidth"
          @zoom-in="handleZoomIn"
          @zoom-out="handleZoomOut"
          @cycle-zoom="handleCycleZoom"
          @set-position="setPosition"
          @open-info="isInfoOpen = true"
        />

        <!-- Desktop Workspace Tab Bar (>= 896px: above editor toolbar) -->
        <WorkspaceTabBar v-if="isWideScreen" position="top" />

        <!-- Body: toolbar + editor, direction depends on position -->
        <ErrorBoundary>
          <div class="flex flex-col flex-1 min-h-0">
            <div class="flex flex-1 min-h-0" :class="isVertical ? 'flex-row' : 'flex-col'">
              <!-- Toolbar: left or top -->
              <DocToolbar
                ref="toolbarRef"
                v-if="
                  !isReadMode &&
                  editor &&
                  (effectivePosition === 'top' || effectivePosition === 'left')
                "
                :editor="editor"
                :max-table-rows="MAX_TABLE_ROWS"
                :max-table-cols="MAX_TABLE_COLS"
                :position="effectivePosition"
                @trigger-image-pick="triggerImagePick"
                @set-link="setLink"
                @insert-table="insertTable"
                @trigger-csv-pick="triggerCsvPick"
                @export-as-html="exportAsHtml"
                @export-as-markdown="exportAsMarkdown"
                @export-as-text="exportAsText"
                @export-as-pdf="exportAsPdf"
                @toggle-read-mode="isReadMode = true"
              />

              <!-- Center Area: Editor Scroll Container + Side Split Pane -->
              <div class="flex flex-1 min-w-0 min-h-0 overflow-hidden relative">
                <!-- Editor + table context bar -->
                <div
                  ref="editorScrollContainerRef"
                  class="flex flex-col flex-1 min-w-0 min-h-0 overflow-y-auto px-2 sm:px-4 md:px-6 pt-4"
                  :class="[
                    !isReadMode && effectivePosition === 'bottom' ? 'pb-12 md:pb-8' : 'pb-8',
                    isPageView ? 'page-view-desk' : 'continuous-view-canvas',
                  ]"
                >
                  <!-- Table context toolbar -->
                  <DocTableContextBar
                    :editor="editor"
                    :is-read-mode="isReadMode"
                    :is-page-view="isPageView"
                    :is-full-width="isFullWidth"
                    :effective-scale="effectiveScale"
                  />

                  <input
                    ref="fileInputRef"
                    type="file"
                    accept="image/*"
                    class="hidden"
                    aria-label="Upload image"
                    @change="handleImageSelect"
                  />
                  <input
                    ref="csvFileInputRef"
                    type="file"
                    accept=".csv,text/csv"
                    class="hidden"
                    aria-label="Import CSV"
                    @change="handleCsvSelect"
                  />

                  <!-- UNIFIED PERSISTENT EDITOR SHEET (A4 PAGE VIEW OR CONTINUOUS VIEW) -->
                  <DocPageViewSheet
                    :editor="editor"
                    :is-page-view="isPageView"
                    :is-read-mode="isReadMode"
                    :is-full-width="isFullWidth"
                    :effective-scale="effectiveScale"
                    :total-sheet-height="totalSheetHeight"
                  />
                </div>

                <!-- Resizable Side-by-Side Split View -->
                <WorkspaceSplitPane
                  v-if="workspaceTabsStore.isSplitOpen"
                  @promote="handlePromoteSplit"
                />
              </div>

              <!-- Toolbar: right position -->
              <DocToolbar
                ref="toolbarRef"
                v-if="!isReadMode && editor && effectivePosition === 'right'"
                :editor="editor"
                :max-table-rows="MAX_TABLE_ROWS"
                :max-table-cols="MAX_TABLE_COLS"
                :position="effectivePosition"
                @trigger-image-pick="triggerImagePick"
                @set-link="setLink"
                @insert-table="insertTable"
                @trigger-csv-pick="triggerCsvPick"
                @export-as-html="exportAsHtml"
                @export-as-markdown="exportAsMarkdown"
                @export-as-text="exportAsText"
                @export-as-pdf="exportAsPdf"
                @toggle-read-mode="isReadMode = true"
              />

              <!-- Toolbar: bottom position -->
              <DocToolbar
                ref="toolbarRef"
                v-if="!isReadMode && editor && effectivePosition === 'bottom'"
                :editor="editor"
                :max-table-rows="MAX_TABLE_ROWS"
                :max-table-cols="MAX_TABLE_COLS"
                :position="effectivePosition"
                @trigger-image-pick="triggerImagePick"
                @set-link="setLink"
                @insert-table="insertTable"
                @trigger-csv-pick="triggerCsvPick"
                @export-as-html="exportAsHtml"
                @export-as-markdown="exportAsMarkdown"
                @export-as-text="exportAsText"
                @export-as-pdf="exportAsPdf"
                @toggle-read-mode="isReadMode = true"
              />
            </div>
          </div>
        </ErrorBoundary>

        <!-- Link Insertion / Editing Modal -->
        <DocLinkModal
          :is-open="isLinkModalOpen"
          :initial-text="linkModalText"
          :initial-url="linkModalUrl"
          :is-editing="isEditingLink"
          @apply="handleApplyLink"
          @unlink="handleUnlink"
          @close="isLinkModalOpen = false"
        />

        <!-- Floating Link Preview & Action Bubble -->
        <DocLinkBubble
          :is-open="isLinkBubbleOpen"
          :url="linkBubbleUrl"
          :anchor-rect="linkBubbleAnchorRect"
          @open="handleOpenLink"
          @open-split="handleOpenLinkSplit"
          @open-tab="handleOpenLinkTab"
          @edit="handleEditFromBubble"
          @unlink="handleUnlink"
          @close="isLinkBubbleOpen = false"
        />

        <!-- Mobile Workspace Tab Bar (< 896px docked right above navigation controls) -->
        <WorkspaceTabBar v-if="!isWideScreen" position="bottom" />

        <!-- Document properties / info modal -->
        <RoseModal
          :is-open="isInfoOpen"
          title="Document properties"
          max-width-class="max-w-sm"
          @close="isInfoOpen = false"
        >
          <dl class="space-y-3 text-sm">
            <div class="flex justify-between gap-4">
              <dt class="text-rose-text-muted">Name</dt>
              <dd class="text-rose-text font-medium truncate max-w-48">
                {{ currentDoc?.title }}
              </dd>
            </div>
            <div class="flex justify-between gap-4">
              <dt class="text-rose-text-muted">Words</dt>
              <dd class="text-rose-text font-medium">{{ docWordCount }}</dd>
            </div>
            <div class="flex justify-between gap-4">
              <dt class="text-rose-text-muted">Characters</dt>
              <dd class="text-rose-text font-medium">{{ docCharCount }}</dd>
            </div>
            <div class="flex justify-between gap-4">
              <dt class="text-rose-text-muted">Estimated size</dt>
              <dd class="text-rose-text font-medium">{{ docEstimatedSize }}</dd>
            </div>
            <div class="flex justify-between gap-4">
              <dt class="text-rose-text-muted">Created</dt>
              <dd class="text-rose-text font-medium">
                {{ currentDoc?.createdAt ? formatRelativeTime(currentDoc.createdAt) : "—" }}
              </dd>
            </div>
            <div class="flex justify-between gap-4">
              <dt class="text-rose-text-muted">Last modified</dt>
              <dd class="text-rose-text font-medium">
                {{ currentDoc?.updatedAt ? formatRelativeTime(currentDoc.updatedAt) : "—" }}
              </dd>
            </div>
          </dl>
        </RoseModal>
      </div>
    </template>
  </div>
</template>

<style>
@import "@/assets/styles/doc-editor.css";
@import "@/assets/styles/doc-page-view.css";
</style>

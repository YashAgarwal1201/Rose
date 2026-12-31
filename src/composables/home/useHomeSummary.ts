// src/composables/useHomeSummary.ts
import { computed, ref } from "vue";
import db from "@/db";
import type { Doc, Folder, Note, Spreadsheet, Todo, TodoList } from "@/db/types";
import { MS_PER_WEEK } from "@/utils/constants";
import { SHEETS_ENABLED } from "@/utils/features";

export type RecentItemType = "todo" | "doc" | "note" | "sheet";

export interface HomeItem {
  id: string;
  type: RecentItemType;
  title: string;
  lastOpenedAt: number | null;
  pinnedAt?: number | null;
  updatedAt: number;
  folderName: string | null;
  path: string[];
  matchSnippet?: string;
}

export interface FolderSummary {
  id: string;
  type: Folder["type"];
  name: string;
  itemCount: number;
  updatedAt: number;
  path: string[]; // route pathMatch segments to navigate into this folder
}

export interface DueSoonItem {
  id: string;
  listId: string;
  title: string;
  dueDate: number;
  priority: "low" | "medium" | "high" | null;
  listName: string;
  listPath: string[];
}

const RECENT_ITEMS_LIMIT = 6;
const RECENT_BY_TYPE_LIMIT = 12;
const TOP_FOLDERS_LIMIT = 3;
const SEARCH_RESULTS_LIMIT = 6;
const SNIPPET_RADIUS = 30;

/** Extracts plain text from TipTap JSON content for full-text search. */
function extractDocText(node: unknown): string {
  if (!node || typeof node !== "object") {
    return "";
  }
  const record = node as { text?: unknown; content?: unknown };
  const parts: string[] = [];
  if (typeof record.text === "string") {
    parts.push(record.text);
  }
  if (Array.isArray(record.content)) {
    for (const child of record.content) {
      const childText = extractDocText(child);
      if (childText) {
        parts.push(childText);
      }
    }
  }
  return parts.join(" ").replaceAll(/\s+/g, " ").trim();
}

function buildSnippet(text: string, query: string): string {
  const lower = text.toLowerCase();
  const idx = lower.indexOf(query);
  if (idx === -1) {
    return "";
  }
  const start = Math.max(0, idx - SNIPPET_RADIUS);
  const end = Math.min(text.length, idx + query.length + SNIPPET_RADIUS);
  const prefix = start > 0 ? "…" : "";
  const suffix = end < text.length ? "…" : "";
  return `${prefix}${text.slice(start, end).trim()}${suffix}`;
}

function buildFolderPath(folderId: string | null, folders: Folder[]): string[] {
  const path: string[] = [];
  let cursor = folderId;
  while (cursor !== null) {
    const folder = folders.find((candidate) => candidate.id === cursor);
    if (!folder) {
      break;
    }
    path.unshift(folder.name);
    cursor = folder.parentId;
  }
  return path;
}

function immediateFolderName(folderId: string | null, folders: Folder[]): string | null {
  if (folderId === null) {
    return null;
  }
  return folders.find((folder) => folder.id === folderId)?.name ?? null;
}

export function useHomeSummary() {
  const folders = ref<Folder[]>([]);
  const todoLists = ref<TodoList[]>([]);
  const todos = ref<Todo[]>([]);
  const openTodoCount = ref(0);
  const docs = ref<Doc[]>([]);
  const notes = ref<Note[]>([]);
  const sheets = ref<Spreadsheet[]>([]);
  const isLoaded = ref(false);

  async function refresh() {
    const [folderRows, listRows, todoRows, docRows, noteRows, sheetRows] = await Promise.all([
      db.folders.toArray(),
      db.todoLists.toArray(),
      db.todos.toArray(),
      db.docs.toArray(),
      db.notes.toArray(),
      SHEETS_ENABLED ? db.spreadsheets.toArray() : Promise.resolve([]),
    ]);

    folders.value = folderRows.filter(
      (f) => !f.isVaulted && f.id !== "vault" && (f.trashedAt ?? null) === null,
    );
    todoLists.value = listRows.filter((l) => !l.isVaulted && (l.trashedAt ?? null) === null);
    docs.value = docRows.filter((d) => !d.isVaulted && (d.trashedAt ?? null) === null);
    notes.value = noteRows.filter((n) => !n.isVaulted && (n.trashedAt ?? null) === null);
    sheets.value = sheetRows.filter((s) => !s.isVaulted && (s.trashedAt ?? null) === null);
    todos.value = todoRows.filter((t) => !t.isVaulted);
    const activeListIds = new Set(todoLists.value.map((l) => l.id));
    openTodoCount.value = todos.value.filter(
      (todo) => todo.status !== "done" && activeListIds.has(todo.listId),
    ).length;
    isLoaded.value = true;
  }

  const allItems = computed<HomeItem[]>(() => [
    ...todoLists.value.map((list) => ({
      folderName: immediateFolderName(list.folderId, folders.value),
      id: list.id,
      lastOpenedAt: list.lastOpenedAt ?? null,
      pinnedAt: list.pinnedAt ?? null,
      path: [...buildFolderPath(list.folderId, folders.value), list.name],
      title: list.name,
      type: "todo" as const,
      updatedAt: list.updatedAt,
    })),
    ...docs.value.map((doc) => ({
      folderName: immediateFolderName(doc.folderId, folders.value),
      id: doc.id,
      lastOpenedAt: doc.lastOpenedAt ?? null,
      pinnedAt: doc.pinnedAt ?? null,
      path: [...buildFolderPath(doc.folderId, folders.value), doc.title],
      title: doc.title,
      type: "doc" as const,
      updatedAt: doc.updatedAt,
    })),
    ...notes.value.map((note) => ({
      folderName: immediateFolderName(note.folderId, folders.value),
      id: note.id,
      lastOpenedAt: note.lastOpenedAt ?? null,
      pinnedAt: note.pinnedAt ?? null,
      path: [...buildFolderPath(note.folderId, folders.value), note.title],
      title: note.title,
      type: "note" as const,
      updatedAt: note.updatedAt,
    })),
    ...sheets.value.map((sheet) => ({
      folderName: immediateFolderName(sheet.folderId, folders.value),
      id: sheet.id,
      lastOpenedAt: sheet.lastOpenedAt ?? null,
      pinnedAt: sheet.pinnedAt ?? null,
      path: [...buildFolderPath(sheet.folderId, folders.value), sheet.title],
      title: sheet.title,
      type: "sheet" as const,
      updatedAt: sheet.updatedAt,
    })),
  ]);

  const pinnedItems = computed(() =>
    allItems.value
      .filter((item) => item.pinnedAt != null)
      .toSorted((a, b) => (b.pinnedAt as number) - (a.pinnedAt as number)),
  );

  const recentItems = computed(() =>
    allItems.value
      .filter((item) => item.lastOpenedAt !== null)
      .toSorted((a, b) => (b.lastOpenedAt as number) - (a.lastOpenedAt as number))
      .slice(0, RECENT_ITEMS_LIMIT),
  );
  function recentByType(type: RecentItemType): HomeItem[] {
    const cutoff = Date.now() - MS_PER_WEEK;
    return allItems.value
      .filter((item) => item.type === type && item.updatedAt >= cutoff)
      .toSorted((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, RECENT_BY_TYPE_LIMIT);
  }

  const recentTodos = computed(() => recentByType("todo"));
  const recentDocs = computed(() => recentByType("doc"));
  const recentNotes = computed(() => recentByType("note"));
  const recentSheets = computed(() => recentByType("sheet"));

  function countForFolder(folder: Folder): number {
    if (folder.type === "todo") {
      return todoLists.value.filter((list) => list.folderId === folder.id).length;
    }
    if (folder.type === "doc") {
      return docs.value.filter((doc) => doc.folderId === folder.id).length;
    }
    if (folder.type === "note") {
      return notes.value.filter((note) => note.folderId === folder.id).length;
    }
    if (folder.type === "mixed") {
      return (
        todoLists.value.filter((list) => list.folderId === folder.id).length +
        docs.value.filter((doc) => doc.folderId === folder.id).length +
        notes.value.filter((note) => note.folderId === folder.id).length
      );
    }
    return 0;
  }

  const allTopFolders = computed<FolderSummary[]>(() =>
    folders.value
      .filter((folder) => folder.parentId === null)
      .map((folder) => ({
        id: folder.id,
        itemCount: countForFolder(folder),
        name: folder.name,
        path: buildFolderPath(folder.id, folders.value),
        type: folder.type,
        updatedAt: folder.updatedAt,
      }))
      .sort((a, b) => b.updatedAt - a.updatedAt),
  );

  const topFolders = computed(() => allTopFolders.value.slice(0, TOP_FOLDERS_LIMIT));
  const overflowFolderCount = computed(() =>
    Math.max(allTopFolders.value.length - TOP_FOLDERS_LIMIT, 0),
  );

  const isEmpty = computed(
    () =>
      folders.value.length === 0 &&
      todoLists.value.length === 0 &&
      docs.value.length === 0 &&
      notes.value.length === 0,
  );

  const docTextMap = computed(() => {
    const map = new Map<string, string>();
    for (const doc of docs.value) {
      if (!doc.isVaulted) {
        map.set(doc.id, extractDocText(doc.contentJSON));
      }
    }
    return map;
  });

  const todoItemsByList = computed(() => {
    const map = new Map<string, string[]>();
    for (const todo of todos.value) {
      if (todo.isVaulted) {
        continue;
      }
      const text = todo.title || (todo as { text?: string }).text || "";
      if (!text) {
        continue;
      }
      const existing = map.get(todo.listId);
      if (existing) {
        existing.push(text);
      } else {
        map.set(todo.listId, [text]);
      }
    }
    return map;
  });

  function search(query: string): HomeItem[] {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) {
      return [];
    }

    const titleMatches: HomeItem[] = [];
    const contentMatches: HomeItem[] = [];

    for (const item of allItems.value) {
      if (item.title.toLowerCase().includes(trimmed)) {
        titleMatches.push(item);
        continue;
      }

      if (item.type === "doc") {
        const text = docTextMap.value.get(item.id) ?? "";
        if (text.toLowerCase().includes(trimmed)) {
          contentMatches.push({
            ...item,
            matchSnippet: buildSnippet(text, trimmed),
          });
        }
      } else if (item.type === "todo") {
        const tasks = todoItemsByList.value.get(item.id) ?? [];
        const matchedTask = tasks.find((task) => task.toLowerCase().includes(trimmed));
        if (matchedTask) {
          contentMatches.push({
            ...item,
            matchSnippet: `Task: ${buildSnippet(matchedTask, trimmed)}`,
          });
        }
      }
    }

    return [...titleMatches, ...contentMatches].slice(0, SEARCH_RESULTS_LIMIT);
  }

  const dueSoonTodos = computed<DueSoonItem[]>(() => {
    const now = Date.now();
    const current = new Date(now);
    const endOfWindow = new Date(
      current.getFullYear(),
      current.getMonth(),
      current.getDate() + 3,
      23,
      59,
      59,
      999,
    ).getTime();

    const listMap = new Map(todoLists.value.map((list) => [list.id, list]));

    return todos.value
      .filter((t) => {
        if (t.status === "done" || t.isVaulted || !t.dueDate) {
          return false;
        }
        if (!listMap.has(t.listId)) {
          return false;
        }
        return t.dueDate <= endOfWindow;
      })
      .toSorted((a, b) => (a.dueDate ?? 0) - (b.dueDate ?? 0))
      .slice(0, 5)
      .map((t) => {
        const list = listMap.get(t.listId)!;
        return {
          id: t.id,
          listId: t.listId,
          title: t.title || (t as { text?: string }).text || "Untitled",
          dueDate: t.dueDate!,
          priority: t.priority ?? null,
          listName: list.name,
          listPath: [...buildFolderPath(list.folderId, folders.value), list.name],
        };
      });
  });

  const totalDueSoonCount = computed(() => {
    const now = Date.now();
    const current = new Date(now);
    const endOfWindow = new Date(
      current.getFullYear(),
      current.getMonth(),
      current.getDate() + 3,
      23,
      59,
      59,
      999,
    ).getTime();

    const listMap = new Map(todoLists.value.map((list) => [list.id, list]));

    return todos.value.filter((t) => {
      if (t.status === "done" || t.isVaulted || !t.dueDate) {
        return false;
      }
      if (!listMap.has(t.listId)) {
        return false;
      }
      return t.dueDate <= endOfWindow;
    }).length;
  });

  // return {
  //   docCount: computed(() => docs.value.length),
  //   folderCount: computed(() => folders.value.length),
  //   isEmpty,
  //   isLoaded,
  //   listCount: computed(() => todoLists.value.length),
  //   openTodoCount,
  //   overflowFolderCount,
  //   recentItems,
  //   refresh,
  //   search,
  //   topFolders,
  // };

  return {
    docCount: computed(() => docs.value.length),
    dueSoonTodos,
    folderCount: computed(() => folders.value.length),
    isEmpty,
    isLoaded,
    listCount: computed(() => todoLists.value.length),
    noteCount: computed(() => notes.value.length),
    sheetCount: computed(() => sheets.value.length),
    openTodoCount,
    overflowFolderCount,
    pinnedItems,
    recentDocs,
    recentItems,
    recentNotes,
    recentSheets,
    recentTodos,
    refresh,
    search,
    topFolders,
    totalDueSoonCount,
  };
}

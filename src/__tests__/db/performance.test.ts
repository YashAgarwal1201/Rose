import { afterAll, beforeEach, describe, expect, it } from "vitest";
import db from "../../db";

const FOLDER_COUNT = 50;
const LIST_COUNT = 50;
const TODO_COUNT = 1000;
const NOTE_COUNT = 500;
const DOC_COUNT = 500;

describe("IndexedDB Performance & Large-Dataset", () => {
  beforeEach(async () => {
    await Promise.all([
      db.folders.clear(),
      db.todoLists.clear(),
      db.todos.clear(),
      db.notes.clear(),
      db.docs.clear(),
    ]);
  });

  afterAll(async () => {
    await Promise.all([
      db.folders.clear(),
      db.todoLists.clear(),
      db.todos.clear(),
      db.notes.clear(),
      db.docs.clear(),
    ]);
  });

  it("bulk inserts and queries 2,000+ records within acceptable latency", async () => {
    const now = Date.now();

    const folders = Array.from({ length: FOLDER_COUNT }, (_, idx) => ({
      id: `folder-${idx}`,
      name: `Folder ${idx}`,
      type: "mixed" as const,
      parentId: null,
      order: idx,
      isVaulted: false,
      iv: null,
      createdAt: now + idx,
      updatedAt: now + idx,
      deletedAt: null,
    }));

    const todoLists = Array.from({ length: LIST_COUNT }, (_, idx) => ({
      id: `list-${idx}`,
      folderId: `folder-${idx % FOLDER_COUNT}`,
      name: `Todo List ${idx}`,
      isVaulted: false,
      iv: null,
      createdAt: now + idx,
      updatedAt: now + idx,
      lastOpenedAt: null,
      deletedAt: null,
    }));

    const todos = Array.from({ length: TODO_COUNT }, (_, idx) => ({
      id: `todo-${idx}`,
      listId: `list-${idx % LIST_COUNT}`,
      title: `Todo Item ${idx}`,
      status: idx % 2 === 0 ? ("done" as const) : ("todo" as const),
      priority: (["low", "medium", "high"] as const)[idx % 3]!,
      dueDate: idx % 4 === 0 ? now + 86_400_000 : null,
      order: idx,
      isVaulted: false,
      iv: null,
      createdAt: now + idx,
      updatedAt: now + idx,
      deletedAt: null,
    }));

    const notes = Array.from({ length: NOTE_COUNT }, (_, idx) => ({
      id: `note-${idx}`,
      folderId: `folder-${idx % FOLDER_COUNT}`,
      title: `Note ${idx}`,
      canvasJSON: {},
      thumbnail: null,
      backgroundColor: "#ffffff",
      backgroundPattern: "solid" as const,
      isVaulted: false,
      iv: null,
      createdAt: now + idx,
      updatedAt: now + idx,
      lastOpenedAt: null,
      deletedAt: null,
    }));

    const docs = Array.from({ length: DOC_COUNT }, (_, idx) => ({
      id: `doc-${idx}`,
      folderId: `folder-${idx % FOLDER_COUNT}`,
      title: `Doc ${idx}`,
      contentJSON: { type: "doc", content: [] },
      isVaulted: false,
      iv: null,
      createdAt: now + idx,
      updatedAt: now + idx,
      lastOpenedAt: null,
      deletedAt: null,
    }));

    const insertStart = performance.now();
    await Promise.all([
      db.folders.bulkAdd(folders),
      db.todoLists.bulkAdd(todoLists),
      db.todos.bulkAdd(todos),
      db.notes.bulkAdd(notes),
      db.docs.bulkAdd(docs),
    ]);
    const insertDurationMs = performance.now() - insertStart;

    const queryStart = performance.now();
    const [folderTodos, folderNotes, folderDocs, allTodos] = await Promise.all([
      db.todos.where("listId").equals("list-0").toArray(),
      db.notes.where("folderId").equals("folder-0").toArray(),
      db.docs.where("folderId").equals("folder-0").toArray(),
      db.todos.toArray(),
    ]);
    const queryDurationMs = performance.now() - queryStart;

    expect(folderTodos).toHaveLength(TODO_COUNT / LIST_COUNT);
    expect(folderNotes).toHaveLength(NOTE_COUNT / FOLDER_COUNT);
    expect(folderDocs).toHaveLength(DOC_COUNT / FOLDER_COUNT);
    expect(allTodos).toHaveLength(TODO_COUNT);

    expect(insertDurationMs).toBeLessThan(5000);
    expect(queryDurationMs).toBeLessThan(1000);
  });
});

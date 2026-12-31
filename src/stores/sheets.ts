// src/stores/sheets.ts
import { defineStore } from "pinia";
import { ref } from "vue";
import db from "@/db";
import type { Spreadsheet } from "@/db/types";
import { useActivityStore } from "./activity";
import { useFoldersStore } from "./folders";
import { useVaultStore } from "./vault";
import { decryptJSONField, encryptJSONField } from "@/utils/crypto";
import { createEmptyWorkbookSnapshot } from "@/utils/sheetIO";

export const useSheetsStore = defineStore("sheets", () => {
  const sheets = ref<Spreadsheet[]>([]);

  async function loadSheets() {
    sheets.value = (await db.spreadsheets.toArray()).filter((s) => !s.trashedAt);
  }

  async function createSheet(title: string, folderId: string | null = null): Promise<string> {
    const trimmed = title.trim() || "Untitled sheet";
    if (trimmed.includes("/")) {
      throw new Error('Sheet title cannot contain "/".');
    }
    const duplicate = sheets.value.find(
      (s) => s.folderId === folderId && s.title.toLowerCase() === trimmed.toLowerCase(),
    );
    if (duplicate) {
      throw new Error(`A sheet named "${trimmed}" already exists here.`);
    }

    let isVaulted = false;
    if (folderId) {
      const folder = await db.folders.get(folderId);
      isVaulted = folder?.isVaulted ?? false;
    }

    const now = Date.now();
    const sheet: Spreadsheet = {
      id: crypto.randomUUID(),
      folderId,
      title: trimmed,
      snapshotJSON: createEmptyWorkbookSnapshot(trimmed) as Record<string, unknown>,
      schemaVersion: 1,
      isVaulted,
      iv: null,
      createdAt: now,
      updatedAt: now,
      lastOpenedAt: now,
      trashedAt: null,
      trashedByFolderId: null,
    };

    if (isVaulted && sheet.snapshotJSON) {
      const vault = useVaultStore();
      if (!vault.derivedKey) {
        throw new Error("Vault is locked");
      }
      await encryptJSONField(
        vault.derivedKey,
        sheet as Spreadsheet & { iv: string | null },
        "snapshotJSON",
      );
    }

    await db.spreadsheets.add(sheet);
    await useActivityStore().record("sheet_created", sheet.id);
    if (folderId) {
      await useFoldersStore().ensureFolderSupports(folderId, "sheet");
    }
    await loadSheets();
    return sheet.id;
  }

  async function getSheet(id: string): Promise<Spreadsheet | undefined> {
    const sheet = await db.spreadsheets.get(id);
    if (!sheet) {
      return;
    }
    if (sheet.isVaulted && sheet.snapshotJSON) {
      const vault = useVaultStore();
      if (!vault.derivedKey) {
        throw new Error("Vault is locked");
      }
      await decryptJSONField(vault.derivedKey, sheet, "snapshotJSON");
    }
    return sheet;
  }

  async function touchSheet(id: string) {
    await db.spreadsheets.update(id, { lastOpenedAt: Date.now() });
  }

  async function updateSheet(
    id: string,
    changes: Partial<Pick<Spreadsheet, "title" | "snapshotJSON">>,
  ) {
    const sheet = await db.spreadsheets.get(id);
    if (!sheet || sheet.trashedAt) {
      return;
    }

    if (changes.title !== undefined) {
      const trimmed = changes.title.trim() || "Untitled sheet";
      if (trimmed.includes("/")) {
        throw new Error('Sheet title cannot contain "/".');
      }
      const duplicate = sheets.value.find(
        (s) =>
          s.id !== id &&
          s.folderId === sheet.folderId &&
          s.title.toLowerCase() === trimmed.toLowerCase(),
      );
      if (duplicate) {
        throw new Error(`A sheet named "${trimmed}" already exists here.`);
      }
      changes = { ...changes, title: trimmed };
    }

    const sanitized: Partial<Spreadsheet> = { ...changes, updatedAt: Date.now() };
    if ("snapshotJSON" in changes) {
      sanitized.snapshotJSON = changes.snapshotJSON
        ? (JSON.parse(JSON.stringify(changes.snapshotJSON)) as Record<string, unknown>)
        : null;
    }

    if (sheet.isVaulted && "snapshotJSON" in sanitized && sanitized.snapshotJSON) {
      const vault = useVaultStore();
      if (!vault.derivedKey) {
        throw new Error("Vault is locked");
      }
      await encryptJSONField(
        vault.derivedKey,
        sanitized as Partial<Spreadsheet> & { iv: string | null },
        "snapshotJSON",
      );
    }

    await db.spreadsheets.update(id, sanitized);
    // Update the in-memory record immediately instead of reloading the entire table on every autosave
    const idx = sheets.value.findIndex((s) => s.id === id);
    if (idx !== -1) {
      sheets.value[idx] = { ...sheets.value[idx]!, ...sanitized };
    }
    if (changes.title !== undefined) {
      await useActivityStore().record("sheet_updated", id);
    }
  }

  async function deleteSheet(id: string) {
    await db.spreadsheets.delete(id);
    await loadSheets();
  }

  return {
    sheets,
    loadSheets,
    createSheet,
    getSheet,
    touchSheet,
    updateSheet,
    deleteSheet,
  };
});


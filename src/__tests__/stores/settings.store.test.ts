// src/__tests__/stores/settings.store.test.ts
import { beforeEach, describe, expect, it } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import { createPinia, setActivePinia } from "pinia";
import db from "../../db";
import { useSettingsStore } from "../../stores/settings";

async function freshDb(): Promise<void> {
  db.close();
  globalThis.indexedDB = new IDBFactory();
  await db.open();
}

describe("settingsStore", () => {
  beforeEach(async () => {
    setActivePinia(createPinia());
    await freshDb();
    await db.settings.clear();
  });

  describe("loadSettings", () => {
    it("creates default settings on first run", async () => {
      expect.hasAssertions();
      const store = useSettingsStore();
      await store.loadSettings();
      expect(store.isLoaded).toBe(true);
      expect(store.username).toBeNull();
      expect(store.showActivityChart).toBe(true);
      expect(store.linkedDocOpenBehavior).toBe("split");
    });

    it("persists default settings to DB on first run", async () => {
      expect.hasAssertions();
      const store = useSettingsStore();
      await store.loadSettings();
      const row = await db.settings.get(1);
      expect(row).toBeDefined();
      expect(row?.showActivityChart).toBe(true);
    });

    it("loads existing settings on subsequent runs", async () => {
      expect.hasAssertions();
      const store1 = useSettingsStore();
      await store1.loadSettings();
      await store1.updateUsername("Yash");

      setActivePinia(createPinia());
      const store2 = useSettingsStore();
      await store2.loadSettings();
      expect(store2.username).toBe("Yash");
    });
  });

  describe("updateUsername", () => {
    it("persists a trimmed username", async () => {
      expect.hasAssertions();
      const store = useSettingsStore();
      await store.loadSettings();
      await store.updateUsername("  Alice  ");
      expect(store.username).toBe("Alice");
    });

    it("sets username to null for empty string", async () => {
      expect.hasAssertions();
      const store = useSettingsStore();
      await store.loadSettings();
      await store.updateUsername("Alice");
      await store.updateUsername("");
      expect(store.username).toBeNull();
    });

    it("sets username to null when passed null", async () => {
      expect.hasAssertions();
      const store = useSettingsStore();
      await store.loadSettings();
      await store.updateUsername("Alice");
      await store.updateUsername(null);
      expect(store.username).toBeNull();
    });
  });

  describe("setLinkedDocOpenBehavior", () => {
    it("updates and persists linkedDocOpenBehavior", async () => {
      expect.hasAssertions();
      const store = useSettingsStore();
      await store.loadSettings();
      expect(store.linkedDocOpenBehavior).toBe("split");

      await store.setLinkedDocOpenBehavior("tab");
      expect(store.linkedDocOpenBehavior).toBe("tab");

      const row = await db.settings.get(1);
      expect(row?.linkedDocOpenBehavior).toBe("tab");
    });
  });

  describe("toggleActivityChart", () => {
    it("toggles the showActivityChart flag", async () => {
      expect.hasAssertions();
      const store = useSettingsStore();
      await store.loadSettings();
      expect(store.showActivityChart).toBe(true);

      await store.toggleActivityChart();
      expect(store.showActivityChart).toBe(false);

      await store.toggleActivityChart();
      expect(store.showActivityChart).toBe(true);
    });

    it("persists to DB", async () => {
      expect.hasAssertions();
      const store = useSettingsStore();
      await store.loadSettings();
      await store.toggleActivityChart();
      const row = await db.settings.get(1);
      expect(row?.showActivityChart).toBe(false);
    });
  });
});

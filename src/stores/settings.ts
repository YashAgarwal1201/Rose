// src/stores/settings.ts
import { defineStore } from "pinia";
import { ref } from "vue";
import db from "@/db";
import type { AppSettings, LinkedDocOpenBehavior, TodoStatus, TodoStatusConfig } from "@/db/types";

export const DEFAULT_TODO_STATUSES: TodoStatusConfig[] = [
  { id: "todo", label: "To do" },
  { id: "in_progress", label: "In progress" },
  { id: "done", label: "Done" },
];

const VALID_STATUS_IDS = new Set<TodoStatus>(["todo", "in_progress", "done"]);

function normalizeTodoStatuses(raw?: TodoStatusConfig[]): TodoStatusConfig[] {
  if (!Array.isArray(raw) || raw.length !== 3) {
    return DEFAULT_TODO_STATUSES.map((s) => ({ ...s }));
  }
  const seen = new Set<TodoStatus>();
  const result: TodoStatusConfig[] = [];
  for (const item of raw) {
    if (!item || !VALID_STATUS_IDS.has(item.id) || seen.has(item.id)) {
      return DEFAULT_TODO_STATUSES.map((s) => ({ ...s }));
    }
    seen.add(item.id);
    const defaultLabel = DEFAULT_TODO_STATUSES.find((d) => d.id === item.id)!.label;
    const trimmed = typeof item.label === "string" ? item.label.trim().slice(0, 32) : "";
    result.push({ id: item.id, label: trimmed || defaultLabel });
  }
  return result;
}

const SETTINGS_ID = 1;

function createDefaultSettings(): AppSettings {
  return {
    createdAt: Date.now(),
    id: SETTINGS_ID,
    linkedDocOpenBehavior: "split",
    onboardingCompleted: false,
    onboardingStep: 0,
    showActivityChart: true,
    closeModalOnBackdrop: true,
    username: null,
  };
}

export const useSettingsStore = defineStore("settings", () => {
  const username = ref<string | null>(null);
  const onboardingCompleted = ref(false);
  const onboardingStep = ref(0);
  const showActivityChart = ref(true);
  const linkedDocOpenBehavior = ref<LinkedDocOpenBehavior>("split");
  const todoStatuses = ref<TodoStatusConfig[]>(DEFAULT_TODO_STATUSES.map((s) => ({ ...s })));
  const closeModalOnBackdrop = ref(true);
  const isLoaded = ref(false);

  function applySettings(settings: AppSettings) {
    username.value = settings.username;
    onboardingCompleted.value = settings.onboardingCompleted;
    onboardingStep.value = settings.onboardingStep;
    showActivityChart.value = settings.showActivityChart ?? true;
    linkedDocOpenBehavior.value = settings.linkedDocOpenBehavior ?? "split";
    todoStatuses.value = normalizeTodoStatuses(settings.todoStatuses);
    closeModalOnBackdrop.value = settings.closeModalOnBackdrop ?? true;
  }

  // Loads the singleton settings row, creating it with defaults on first run.
  // Call this once at app boot, before the router resolves its first route.
  async function loadSettings() {
    let settings = await db.settings.get(SETTINGS_ID);
    if (!settings) {
      settings = createDefaultSettings();
      await db.settings.add(settings);
    }
    applySettings(settings);
    isLoaded.value = true;
  }

  async function persist(changes: Partial<Omit<AppSettings, "id" | "createdAt">>) {
    await db.settings.update(SETTINGS_ID, changes);
    const settings = await db.settings.get(SETTINGS_ID);
    if (settings) {
      applySettings(settings);
    }
  }

  async function updateUsername(name: string | null) {
    const trimmed = name?.trim() || null;
    await persist({ username: trimmed });
  }

  async function setOnboardingStep(step: number) {
    await persist({ onboardingStep: step });
  }

  async function toggleActivityChart() {
    await persist({ showActivityChart: !showActivityChart.value });
  }

  async function completeOnboarding() {
    await persist({ onboardingCompleted: true, onboardingStep: 0 });
  }

  async function setLinkedDocOpenBehavior(behavior: LinkedDocOpenBehavior) {
    await persist({ linkedDocOpenBehavior: behavior });
  }

  async function updateTodoStatuses(statuses: TodoStatusConfig[]) {
    await persist({ todoStatuses: normalizeTodoStatuses(statuses) });
  }

  async function setCloseModalOnBackdrop(enabled: boolean) {
    await persist({ closeModalOnBackdrop: enabled });
  }

  async function resetTodoStatuses() {
    await persist({ todoStatuses: DEFAULT_TODO_STATUSES.map((s) => ({ ...s })) });
  }

  // Used by the "Replay onboarding" button and by "Reset app completely".
  async function resetOnboarding() {
    await persist({ onboardingCompleted: false, onboardingStep: 0 });
  }

  return {
    closeModalOnBackdrop,
    completeOnboarding,
    isLoaded,
    linkedDocOpenBehavior,
    loadSettings,
    onboardingCompleted,
    onboardingStep,
    resetOnboarding,
    resetTodoStatuses,
    setCloseModalOnBackdrop,
    setLinkedDocOpenBehavior,
    setOnboardingStep,
    showActivityChart,
    todoStatuses,
    toggleActivityChart,
    updateTodoStatuses,
    updateUsername,
    username,
  };
});

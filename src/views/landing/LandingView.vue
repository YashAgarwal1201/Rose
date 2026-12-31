<!-- src/views/landing/LandingView.vue -->
<script setup lang="ts">
import { computed, ref } from "vue";
import {
  ArrowRightIcon,
  FileTextIcon,
  FolderIcon,
  HomeIcon,
  LayoutGridIcon,
  ListTodoIcon,
  LockIcon,
  MoreVerticalIcon,
  PenLineIcon,
  PlusIcon,
  Table2Icon,
} from "@lucide/vue";
import { SHEETS_ENABLED } from "@/utils/features";
import PrivacyIllustration from "@/assets/illustrations/privacy-step.svg";
import SecureFolderIllustration from "@/assets/illustrations/secure-folder.svg";

type MockKind = "folder" | "vault" | "doc" | "note" | "todo" | "sheet";
type MockFilter = "all" | "doc" | "note" | "todo" | "sheet";

interface MockItem {
  id: string;
  name: string;
  kind: MockKind;
  folder: string;
}

const folders = ["Projects & Ideas", "Daily Journal", "Personal Archive"] as const;
const activeFolder = ref<string>("Projects & Ideas");
const activeFilter = ref<MockFilter>("all");

const allMockItems: MockItem[] = [
  { id: "f1", name: "Architecture", kind: "folder", folder: "Projects & Ideas" },
  { id: "v1", name: "Secure Vault", kind: "vault", folder: "Projects & Ideas" },
  { id: "d1", name: "Manifesto.md", kind: "doc", folder: "Projects & Ideas" },
  { id: "n1", name: "Design Sketch", kind: "note", folder: "Projects & Ideas" },
  { id: "t1", name: "Launch QA", kind: "todo", folder: "Projects & Ideas" },
  ...(SHEETS_ENABLED
    ? [{ id: "s1", name: "Q4 Budget", kind: "sheet" as const, folder: "Projects & Ideas" }]
    : []),

  { id: "d2", name: "Morning Pages", kind: "doc", folder: "Daily Journal" },
  { id: "n2", name: "Weekend Doodle", kind: "note", folder: "Daily Journal" },
  { id: "t2", name: "Today's Errands", kind: "todo", folder: "Daily Journal" },
  ...(SHEETS_ENABLED
    ? [{ id: "s2", name: "Habit Tracker", kind: "sheet" as const, folder: "Daily Journal" }]
    : []),

  { id: "f2", name: "2025 Notes", kind: "folder", folder: "Personal Archive" },
  { id: "d3", name: "Reading List", kind: "doc", folder: "Personal Archive" },
  { id: "t3", name: "Packing Checklist", kind: "todo", folder: "Personal Archive" },
  ...(SHEETS_ENABLED
    ? [{ id: "s3", name: "Expenses 2025", kind: "sheet" as const, folder: "Personal Archive" }]
    : []),
];

const filterOptions = computed<Array<{ id: MockFilter; label: string }>>(() => [
  { id: "all", label: "All" },
  { id: "doc", label: "Docs" },
  { id: "note", label: "Notes" },
  { id: "todo", label: "Lists" },
  ...(SHEETS_ENABLED ? [{ id: "sheet" as const, label: "Sheets" }] : []),
]);

const visibleItems = computed(() =>
  allMockItems.filter((item) => {
    if (item.folder !== activeFolder.value) return false;
    if (activeFilter.value === "all") return true;
    return item.kind === activeFilter.value;
  }),
);

function iconFor(kind: MockKind) {
  switch (kind) {
    case "folder":
      return FolderIcon;
    case "vault":
      return LockIcon;
    case "doc":
      return FileTextIcon;
    case "note":
      return PenLineIcon;
    case "todo":
      return ListTodoIcon;
    case "sheet":
      return Table2Icon;
  }
}

function colorClassFor(kind: MockKind) {
  switch (kind) {
    case "folder":
    case "vault":
      return "text-rose-primary";
    case "doc":
      return "text-rose-type-doc";
    case "note":
      return "text-rose-type-note";
    case "todo":
      return "text-rose-type-todo";
    case "sheet":
      return "text-rose-type-sheet";
  }
}
</script>

<template>
  <div class="min-h-full bg-rose-bg text-rose-text">
    <!-- Top bar -->
    <header class="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
      <div class="flex items-center gap-2.5">
        <img src="/logo.svg" alt="" class="h-8 w-8" />
        <span class="font-heading text-xl font-semibold tracking-tight text-rose-text">Rose</span>
      </div>

      <router-link
        :to="{ name: 'files-folder' }"
        class="text-sm font-medium text-rose-text-muted transition-colors hover:text-rose-text"
      >
        Browse files
      </router-link>
    </header>

    <main class="mx-auto max-w-6xl px-5 pt-4 pb-16 sm:px-8 sm:pt-8">
      <!-- Centered Editorial Hero -->
      <section class="mx-auto flex max-w-2xl flex-col items-center text-center">
        <span
          class="inline-flex items-center gap-2 rounded-full border border-rose-border bg-rose-surface px-3.5 py-1 text-xs font-medium text-rose-text-muted"
        >
          <span class="h-1.5 w-1.5 rounded-full bg-rose-primary" aria-hidden="true" />
          Rose · Local-First Workspace
        </span>

        <h1
          class="mt-6 font-heading text-4xl font-semibold leading-tight tracking-tight text-rose-text sm:text-5xl lg:text-6xl"
        >
          A calm, private sanctuary for your
          <span class="italic text-rose-primary">thoughts</span>.
        </h1>

        <p class="mt-5 max-w-xl text-sm leading-relaxed text-rose-text-muted sm:text-base">
          Rose brings your documents, handwritten sketches, task lists, and spreadsheets into one
          private file manager. Everything lives directly on your device — offline, encrypted, and
          permanently yours.
        </p>

        <div class="mt-7 flex items-center justify-center">
          <router-link
            :to="{ name: 'home' }"
            class="inline-flex items-center gap-2 rounded-full bg-rose-primary px-6 py-2.5 text-sm font-semibold text-rose-on-primary transition-colors hover:bg-rose-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary"
          >
            Enter Rose
            <ArrowRightIcon class="h-4 w-4" />
          </router-link>
        </div>
      </section>

      <!-- Interactive Workspace Mockup -->
      <section
        aria-label="Interactive Rose workspace preview"
        class="mx-auto mt-12 overflow-hidden rounded-2xl border border-rose-border bg-rose-surface shadow-2xl"
      >
        <!-- Window titlebar -->
        <div
          class="flex items-center justify-between border-b border-rose-border/70 bg-rose-surface-elevated px-4 py-2.5"
        >
          <div class="flex items-center gap-1.5" aria-hidden="true">
            <span class="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
            <span class="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
            <span class="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
          </div>
          <span class="text-xs font-medium text-rose-text-muted">Rose — Local Workspace</span>
          <div class="w-10" aria-hidden="true" />
        </div>

        <div class="flex min-h-[340px] flex-col md:min-h-[440px] md:flex-row">
          <!-- Mock left folders sidebar -->
          <aside
            class="border-b border-rose-border/70 bg-rose-bg/50 p-4 md:w-56 md:shrink-0 md:border-r md:border-b-0"
          >
            <div class="mb-3 flex items-center justify-between">
              <span class="text-sm font-semibold text-rose-text">Folders</span>
              <span class="text-xs font-medium text-rose-primary">+ New folder</span>
            </div>

            <nav class="flex gap-1 overflow-x-auto md:flex-col md:overflow-visible">
              <button
                v-for="folder in folders"
                :key="folder"
                type="button"
                class="flex shrink-0 items-center gap-2 rounded-xl px-2.5 py-2 text-left text-sm font-medium transition-colors"
                :class="
                  activeFolder === folder
                    ? 'bg-rose-primary-container text-rose-on-primary-container'
                    : 'text-rose-text-muted hover:bg-rose-surface-alt hover:text-rose-text'
                "
                @click="activeFolder = folder"
              >
                <FolderIcon class="h-3.5 w-3.5 shrink-0" />
                <span class="truncate">{{ folder }}</span>
              </button>
            </nav>
          </aside>

          <!-- Mock files main pane -->
          <div class="flex-1 p-4 sm:p-6">
            <!-- Header + interactive filter pills -->
            <div class="flex flex-wrap items-center justify-between gap-3">
              <h2 class="font-heading text-xl font-bold text-rose-text">Files</h2>

              <div class="flex flex-wrap items-center gap-2">
                <div class="flex items-center gap-0.5 rounded-full bg-rose-surface-alt p-1">
                  <button
                    v-for="opt in filterOptions"
                    :key="opt.id"
                    type="button"
                    class="rounded-full px-3 py-1 text-xs font-medium transition-colors"
                    :class="
                      activeFilter === opt.id
                        ? 'bg-rose-secondary-container text-rose-on-secondary-container font-semibold'
                        : 'text-rose-text-muted hover:text-rose-text'
                    "
                    @click="activeFilter = opt.id"
                  >
                    {{ opt.label }}
                  </button>
                </div>

                <router-link
                  :to="{ name: 'files-folder' }"
                  class="hidden items-center gap-1 rounded-full bg-rose-primary px-3 py-1.5 text-xs font-medium text-rose-on-primary transition-colors hover:bg-rose-primary-hover sm:inline-flex"
                >
                  <PlusIcon class="h-3 w-3" /> New file
                </router-link>
              </div>
            </div>

            <!-- Breadcrumb bar -->
            <div
              class="mt-4 flex items-center justify-between rounded-xl bg-rose-surface-alt/70 px-3 py-2 text-xs text-rose-text-muted"
            >
              <div class="flex items-center gap-1.5">
                <HomeIcon class="h-3.5 w-3.5" />
                <span>/</span>
                <span class="font-medium text-rose-text">{{ activeFolder }}</span>
              </div>
              <div class="hidden items-center gap-3 text-xs sm:flex">
                <span>Name ↑</span>
                <span>Modified</span>
                <LayoutGridIcon class="h-3.5 w-3.5" />
              </div>
            </div>

            <!-- Interactive mock items grid (clean borderless tiles; only Secure Vault highlighted) -->
            <div
              v-if="visibleItems.length > 0"
              class="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
            >
              <div
                v-for="item in visibleItems"
                :key="item.id"
                class="flex flex-col items-center justify-center rounded-2xl px-3 py-5 text-center transition-colors"
                :class="
                  item.kind === 'vault'
                    ? 'border border-rose-primary/45 bg-rose-primary-container/20'
                    : 'border border-transparent hover:bg-rose-surface-alt/50'
                "
              >
                <component
                  :is="iconFor(item.kind)"
                  class="mb-2.5 h-8 w-8"
                  :class="colorClassFor(item.kind)"
                />
                <span class="w-full text-sm font-medium leading-snug text-rose-text">
                  {{ item.name }}
                </span>
                <MoreVerticalIcon class="mt-2 h-3.5 w-3.5 text-rose-text-muted/50" />
              </div>
            </div>
            <div
              v-else
              class="mt-5 flex h-28 items-center justify-center rounded-2xl border border-dashed border-rose-border text-xs text-rose-text-muted"
            >
              No matching items in {{ activeFolder }}.
            </div>
          </div>
        </div>
      </section>

      <!-- Clean open feature strip with subtle illustrations -->
      <section
        class="mt-14 grid grid-cols-1 gap-8 border-t border-rose-border/50 pt-10 md:grid-cols-2"
      >
        <div class="flex items-center gap-5">
          <img
            :src="PrivacyIllustration"
            alt="Private local-first storage illustration"
            class="h-20 w-20 shrink-0 select-none object-contain"
          />
          <div>
            <h3 class="text-base font-semibold text-rose-text">100% On-Device</h3>
            <p class="mt-1 text-sm leading-relaxed text-rose-text-muted">
              Zero cloud servers or telemetry. Everything lives in your browser's local database and
              works instantly offline.
            </p>
          </div>
        </div>

        <div class="flex items-center gap-5">
          <img
            :src="SecureFolderIllustration"
            alt="Encrypted Secure Vault illustration"
            class="h-20 w-20 shrink-0 select-none object-contain"
          />
          <div>
            <h3 class="text-base font-semibold text-rose-text">Encrypted Vault</h3>
            <p class="mt-1 text-sm leading-relaxed text-rose-text-muted">
              Lock sensitive folders, lists, notes, docs, or sheets behind client-side AES-256
              password protection.
            </p>
          </div>
        </div>
      </section>
    </main>

    <!-- Footer -->
    <footer class="border-t border-rose-border/60">
      <div
        class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-sm text-rose-text-muted sm:px-8"
      >
        <span>Rose — local-first personal workspace</span>
        <div class="flex items-center gap-4">
          <router-link :to="{ name: 'home' }" class="hover:text-rose-text">Dashboard</router-link>
          <router-link :to="{ name: 'files-folder' }" class="hover:text-rose-text"
            >Files</router-link
          >
          <router-link :to="{ name: 'settings' }" class="hover:text-rose-text"
            >Settings</router-link
          >
        </div>
      </div>
    </footer>
  </div>
</template>

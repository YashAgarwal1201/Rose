// src/router/index.ts
import { createRouter, createWebHistory } from "vue-router";
import { SHEETS_ENABLED } from "@/utils/features";
import { SPREADSHEET_POC_ENABLED } from "@/modules/spreadsheet-poc/config";

const LandingView = () => import("@/views/landing/LandingView.vue");
const HomeView = () => import("@/views/home/HomeView.vue");
const SettingsView = () => import("@/views/settings/SettingsView.vue");
const TodoListView = () => import("@/views/todos/TodoListView.vue");
const NoteView = () => import("@/views/notes/NoteView.vue");
const DocView = () => import("@/views/docs/DocView.vue");
const FilesView = () => import("@/views/files/FilesView.vue");
const TrashView = () => import("@/views/trash/TrashView.vue");

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    // Public landing page & workspace dashboard (Guava-style routing, zero onboarding gate)
    {
      component: LandingView,
      meta: { title: "Local-first Workspace" },
      name: "landing",
      path: "/",
    },
    { component: HomeView, meta: { title: "Dashboard" }, name: "home", path: "/dashboard" },
    { path: "/onboarding", redirect: { name: "home" } },

    { component: SettingsView, name: "settings", meta: { title: "Settings" }, path: "/settings" },
    { component: TrashView, name: "trash", meta: { title: "Trash" }, path: "/trash" },

    // Canonical unified Files & item routes
    {
      component: FilesView,
      name: "files-folder",
      meta: { title: "Files" },
      path: "/files/folder/:pathMatch(.*)*",
      props: true,
    },
    {
      component: TodoListView,
      name: "files-list",
      path: "/files/list/:pathMatch(.*)*",
      props: true,
    },
    { component: DocView, name: "files-doc", path: "/files/doc/:pathMatch(.*)*", props: true },
    { component: NoteView, name: "files-note", path: "/files/note/:pathMatch(.*)*", props: true },

    ...(SHEETS_ENABLED
      ? [
          {
            component: () => import("@/views/sheets/SheetView.vue"),
            name: "sheets-sheet",
            meta: { title: "Sheet" },
            path: "/sheets/:id",
          },
          { path: "/sheets", redirect: { name: "files-folder", query: { filter: "sheet" } } },
        ]
      : []),

    // Legacy route redirects so existing bookmarks and linked docs never hit a blank page
    {
      path: "/todos/folder/:pathMatch(.*)*",
      redirect: { name: "files-folder", query: { filter: "todo" } },
    },
    {
      path: "/notes/folder/:pathMatch(.*)*",
      redirect: { name: "files-folder", query: { filter: "note" } },
    },
    {
      path: "/docs/folder/:pathMatch(.*)*",
      redirect: { name: "files-folder", query: { filter: "doc" } },
    },
    { path: "/todos", redirect: { name: "files-folder", query: { filter: "todo" } } },
    { path: "/notes", redirect: { name: "files-folder", query: { filter: "note" } } },
    { path: "/docs", redirect: { name: "files-folder", query: { filter: "doc" } } },
    {
      path: "/todos/:pathMatch(.*)*",
      redirect: (to) => ({ name: "files-list", params: { pathMatch: to.params.pathMatch } }),
    },
    {
      path: "/notes/:pathMatch(.*)*",
      redirect: (to) => ({ name: "files-note", params: { pathMatch: to.params.pathMatch } }),
    },
    {
      path: "/docs/doc/:pathMatch(.*)*",
      redirect: (to) => ({ name: "files-doc", params: { pathMatch: to.params.pathMatch } }),
    },

    ...(SPREADSHEET_POC_ENABLED
      ? [
          {
            component: () => import("@/modules/spreadsheet-poc/SpreadsheetPocView.vue"),
            name: "poc-spreadsheets",
            meta: { title: "Spreadsheet POC" },
            path: "/poc/spreadsheets",
          },
        ]
      : []),

    // Catch-all fallback so unknown URLs never render a blank screen
    { path: "/:pathMatch(.*)*", redirect: { name: "home" } },
  ],
});

router.afterEach((to) => {
  const title = to.meta.title as string | undefined;
  document.title = title ? `${title} · Rose` : "Rose";

  if (import.meta.env.DEV) {
    import("@/utils/devAuditor").then(({ auditCurrentPage }) => {
      auditCurrentPage(to.fullPath);
    });
  }
});

export default router;

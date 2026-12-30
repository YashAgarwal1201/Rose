# Specification Document: Rose Journal

Rose is a private, local-first personal space application designed to manage todo lists, documents, and vector drawings. It prioritizes complete data ownership and privacy by storing all user content on the device and utilizing robust client-side encryption.

---

## 1. Core Architecture

### Frontend Stack

- **Framework**: Vue 3 (Composition API)
- **Styling**: Tailwind CSS & Custom CSS
- **State Management**: Pinia
- **Routing**: Vue Router
- **PWA**: Service Worker caching (`sw.js` and `registerSW.ts`) for complete offline usability.

### Storage & Database

- **IndexedDB**: Governed via Dexie.js for persistent, structured local storage.
- **LocalStorage**: Stores the theme setting (light/dark/system).
- **In-Memory**: Active encryption keys (`CryptoKey` object) are stored in memory and are discarded when the vault locks or the app is closed.

---

## 2. Data Schema (IndexedDB)

The database schema is defined as a Dexie.js instance with the following primary stores:

### 1. `folders`

Organizes notes, documents, and todo lists into a directory hierarchy.

- `id` (string, UUID)
- `name` (string)
- `parentId` (string | null, referencing parent folder)
- `type` (FeatureType | "mixed" - `"todo" | "note" | "doc" | "mixed"`)
- `isVaulted` (boolean)
- `iv` (string | null, initialization vector if folder metadata needs encryption)
- `createdAt` (number)
- `updatedAt` (number)
- `trashedAt` (number | null)
- `trashedByFolderId` (string | null)

### 2. `todoLists`

Contains metadata for task lists.

- `id` (string, UUID)
- `folderId` (string | null)
- `name` (string)
- `isVaulted` (boolean)
- `iv` (string | null)
- `createdAt` (number)
- `updatedAt` (number)
- `lastOpenedAt` (number | null)
- `trashedAt` (number | null)
- `trashedByFolderId` (string | null)

### 3. `todos`

Individual tasks linked to a `todoList`.

- `id` (string, UUID)
- `listId` (string)
- `title` (string - encrypted if `isVaulted` is true)
- `done` (boolean)
- `priority` (`"low" | "medium" | "high" | null`)
- `dueDate` (number | null)
- `isVaulted` (boolean)
- `iv` (string | null)
- `createdAt` (number)
- `updatedAt` (number)

### 4. `docs`

Rich text documents.

- `id` (string, UUID)
- `folderId` (string | null)
- `title` (string)
- `contentJSON` (Record<string, unknown> | null - TipTap content; encrypted if `isVaulted` is true)
- `isVaulted` (boolean)
- `iv` (string | null)
- `createdAt` (number)
- `updatedAt` (number)
- `lastOpenedAt` (number | null)
- `trashedAt` (number | null)
- `trashedByFolderId` (string | null)

### 5. `notes`

Vector drawings and sketch notes.

- `id` (string, UUID)
- `folderId` (string | null)
- `title` (string)
- `canvasJSON` (Record<string, unknown> | null - Fabric.js state; encrypted if `isVaulted` is true)
- `backgroundColor` (string)
- `backgroundPattern` (`"solid" | "dots" | "grid" | "ruled"`)
- `thumbnail` (string | null - base64 preview; encrypted if `isVaulted` is true)
- `isVaulted` (boolean)
- `iv` (string | null)
- `createdAt` (number)
- `updatedAt` (number)
- `lastOpenedAt` (number | null)
- `trashedAt` (number | null)
- `trashedByFolderId` (string | null)

### 6. `settings`

Global configurations (singleton record, `id: 1`).

- `id` (always `1`)
- `username` (string | null)
- `onboardingCompleted` (boolean)
- `onboardingStep` (number)
- `showActivityChart` (boolean)
- `vaultPinSalt` (string | null)
- `vaultPinHash` (string | null)
- `vaultRecoveryHash` (string | null)
- `createdAt` (number)

### 7. `activity`

Chronological activity log that powers the home chart.

- `id` (string, UUID)
- `type` (`"folder_created" | "todo_list_created" | "todo_created" | "todo_toggled" | "todo_updated" | "doc_created" | "doc_updated" | "note_created" | "note_updated"`)
- `entityId` (string)
- `timestamp` (number)

---

## 3. Cryptography & Security Model

Rose employs **Zero-Knowledge Client-Side Encryption** to keep sensitive data safe:

### Key Derivation & Setup

- **PBKDF2**: Derives a 256-bit AES key (`derivedKey`) from the Master PIN and a unique salt (`vaultPinSalt`) using `100_000` iterations of PBKDF2-HMAC-SHA-256.
- **Password Hashing**: Uses SHA-256 to hash the user's PIN (`vaultPinHash`) and a generated recovery key (`vaultRecoveryHash`) for validation.
- **Recovery Key**: Generates a cryptographically strong 16-character string (`XXXX-XXXX-XXXX-XXXX`). If the user forgets their PIN, entering the recovery key allows them to reset it.

### Vault Encryption Mechanics

- **AES-GCM (256-bit)**: Used for all content encryption.
- **Vault Folder**: A special root folder named `"Secure Vault"` (with ID `vault`) is designated as the encrypted space.
- **Inherited State**: Any folders or files created inside `Secure Vault` or moved into it automatically get marked as `isVaulted: true`.
- **Encrypted Fields**:
  - _Docs_: `contentJSON` (body content).
  - _Notes_: `canvasJSON` (vector structure) and `thumbnail` (preview data URL).
  - _Todos_: `title` (text description).
  - _Folders / Lists_: Directory structures are unencrypted to enable browsing when locked, but their children's content remains encrypted.
- **Encryption Transition**: When items are moved inside the vaulted space, they are encrypted in the background. When moved out, they are decrypted and their `iv` is cleared.

### Inactivity Auto-Lock

- To prevent unauthorized access, the vault automatically locks after **5 minutes of inactivity**.
- **Activity Resets**: Register listeners on `mousemove`, `keydown`, and `touchstart` to refresh the timer.
- When locked, the memory reference to `derivedKey` is set to `null`, and pages displaying vaulted items prompt for the PIN via a `VaultAuthView`.

---

## 4. User Interaction & Core Features

### Onboarding Flow

- Guarded by a router middleware to prevent unonboarded navigation.
  - **Welcome**: Explains the local-first nature of the app. Provides a route to **Import data** from a backup file.
  - **Privacy**: Declares data rules (offline storage, no external tracking).
  - **Theme selection**: Light, Dark, or System.
  - **Username setting**: Greeting customization.
  - **Finish**: Transitions `onboardingCompleted` to true and logs entry.

### Home Dashboard

- **Greeting**: Contextual based on the user's name and local time.
- **Global Search**: Instantly searches names, titles, and text contents of unvaulted notes, docs, and todo items.
- **Tiles & Quick Nav**: Display top folders, recently opened logs, and categorised lists of recent documents/notes/todo lists.
- **Activity Heatmap**: A contribution chart visualizing the user's logged entries in the `activity` store over the last year. Can be toggled on/off.
- **Due Soon Tasks Widget**: A dedicated dashboard widget (`HomeDueSoonWidget.vue`) surfacing tasks approaching their due dates with relative badges (e.g., "today", "tomorrow"), priority indicators, and inline completion checkboxes.
- **Stats Widget**: Summary counters.

### File Explorer

- **Directory Grid**: Renders folder hierarchies using breadcrumbs and custom grids. Shows file sizes, item counts, and timestamps.
- **Unified Files View**: Supports mixed item collections (`FilesView.vue`, `MixedExplorerGrid.vue`) where folders can contain todos, notes, and docs concurrently.
- **Folder Tree Sidebar**: An expandable navigation menu, adapting into a slide-out drawer on mobile devices.
- **Folder Creation & Upgrades**: Dynamically supports mixed contents.
- **Fluid Drag & Drop / Picker Moves**: Move files or folders into nested subfolders using `@dnd-kit/vue` or modal pickers.
- **Name Collision Resolution**: If a moved file has a name mismatch, prompts the user to overwrite or automatically suffix (`(1)`).

### Rich Text Documents (Docs)

- Built on the **TipTap** editor.
- **Formats**: Paragraphs, Headings (H1-H4), Bold, Italic, Strikethrough, Code Blocks, blockquotes, horizontal lines, links, and bulleted/ordered lists.
- **Advanced Tables**: Max size `20` rows by `10` columns. Supports column/row insertions before/after, custom cell color picker, border toggle, and table deletion.
- **Image Import**: Drag-and-drop or select images, saving them as local data URLs.
- **CSV Import**: Imports `.csv` data directly into formatted TipTap tables.
- **Autofocus**: Automatically focuses the document canvas at the end of content upon creation or open.
- **Dual Mode UX (Approach B)**:
  - _Edit Mode_: Displays full formatting toolbar (`DocToolbar.vue`) with a dedicated `Read mode` toggle button at the trailing edge.
  - _Read Mode_: Hides the formatting toolbar for a clean, distraction-free reading canvas, providing an `Edit mode` action in the header to return to editing.
- **Exports**: HTML, Markdown (`.md`), Plain Text (`.txt`), and formatted PDF (triggers browser print interface).

### Vector Sketchpads (Notes)

- Powered by a **Fabric.js** canvas wrapper.
- **Drawing Pens**: Pencil, Pen, Marker. Brush color and thickness controls.
- **Canvas Controls**: Undo, Redo, Clear Canvas.
- **Canvas Pan**: Mobile/touch layouts support 2-finger panning so drawing is reserved for a single finger.
- **Vector Shapes**: Inserts Rectangles, Ellipses, Lines, Arrows, Triangles, Stars, and other common structures.
- **Text & Images**: Inline text editing and image imports directly onto the vector board.
- **Grid Settings**: Custom background colors and patterns (solid, dots, grid, ruled).
- **Exports**: PNG, JPEG, SVG.

### Todo Lists (Todos)

- **Multi-list Manager**: Multiple isolated todo boards.
- **Quick Context Controls**: Mouse click or long press (mobile) triggers a context menu for quick priorities (None, Low, Medium, High) and calendar due dates.
- **Task Details Editor**: Slide-out modal containing a text field, priority selector, due date calendar, and fullscreen toggle. Renders progress counts (total vs completed).

### Settings & Administration

- **Username customisation**.
- **Home Activity Chart Toggle**.
- **Onboarding Replay**: Re-trigger welcome flow (retaining current data).
- **Disk storage calculation**: Reads storage estimate using browser quota APIs.
- **Import/Export Backups**:
  - _Export_: Select which stores (Settings, Notes, Docs, Todos, Activity) to export into a consolidated JSON backup file.
  - _Import_: Parse a backup JSON, verifying schema versions. Offers **Merge** (upserts data) or **Replace** (wipes existing databases before restoring) configurations.
- **Cleanups**:
  - _Clear Content_: Wipes folders, todos, notes, and docs; preserves profile.
  - _Reset App_: Prompts user to type "RESET" to wipe database tables and re-trigger onboarding.

### Trash & Recovery Management

- **Dedicated Trash View**: Located at `/trash` (`TrashView.vue`) with full-width responsive layout, cards and list view toggles, sort options (by name or deleted date), and item information popovers.
- **Soft Deletion**: Deleting an item or folder sets `deletedAt: Date.now()` rather than immediately deleting records from IndexedDB.
- **Restore to Files Root**: Restoring any item or folder relocates it to the root files directory (`/files`), eliminating orphan references if original parent folders were purged.
- **Permanent Deletion**: Individual items can be permanently purged, or the user can wipe all trashed data with an "Empty Trash" confirmation modal.
- **View Isolation**: Trashed records are completely filtered out from Home recent items, search indexes, active folder counts, and breadcrumb trails.

### Microfrontend & Module Federation

- **Module Federation**: Rose exposes standalone microfrontend components via `@originjs/vite-plugin-federation` for integration into host applications or external AI orchestrators.
- **Exposed Components**:
  - `SharedTodoUI` (`src/components/external/SharedTodoUI.vue`): Standalone todo list manager.
  - `SharedDocUI` (`src/components/external/SharedDocUI.vue`): Standalone rich-text document viewer and editor.
  - `SharedNoteUI` (`src/components/external/SharedNoteUI.vue`): Standalone handwritten sketching canvas.
- **Data Portability**: Legacy data importer (`src/utils/importData.ts`) provides backward-compatible schema translation for importing data from external orchestrators directly into Rose's Dexie tables.

---

## 5. Security and Operational Rules

1.  **No Server Interaction**: The application must never attempt to transmit any data to a remote server. All data operations (sync, backup, encryption) occur strictly on the user's client device.
2.  **Zero Key Persistence**: The derived AES master key is never persisted in IndexedDB, SessionStorage, or LocalStorage. Locking or closing the window must immediately clear it from memory.
3.  **Graceful Fallbacks for Storage**: Storage estimate checks must fail silently if quota APIs are blocked by privacy-focused browsers (e.g. Brave).
4.  **Limits & Safety Measures**:
    - Tables in documents are strictly capped at 20 rows and 10 columns to prevent browser lag.
    - CSV files exceeding these limits will truncate with a warning toast explaining the limits.

---

## Recent Additions & Schema Updates

### Todo Kanban & Canonical Status (`db.version(11)`)

- **Canonical `status` field**: Replaced `done: boolean` on `Todo` with `status: "todo" | "in_progress" | "done"`. `db.version(11)` migrates existing records (`done: true` → `"done"`, `done: false` → `"todo"`).
- **View switching**: `TodoListView.vue` switches between `List` (default) and `Board` (`TodoKanbanBoard.vue`) via the `?view=board` query parameter.
- **Status cues & lane tokens**: Both views use `RoseDropdown.vue` / column headers with subtle status indicators (`todo` neutral, `in_progress` Rose pink, `done` soft green) and semantic lane surface tokens (`--rose-lane-todo`, `--rose-lane-progress`, `--rose-lane-done`) in light and dark themes.
- **Customizable statuses**: `AppSettings.todoStatuses` stores the 3 status labels and column order (configurable in `SettingsView.vue` with validation and reset to defaults).

### Standardized Modals & UI Primitives

- **`RoseModal.vue`**: Shared dialog wrapper with `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, `useFocusTrap`, `Escape` handling, consistent `text-lg font-semibold` headers, `XIcon` close button, and intent-matched action buttons.
- **Outside-click setting**: `AppSettings.closeModalOnBackdrop` (default `true`, configurable in `SettingsView.vue`) controls whether clicking the backdrop closes dialogs and drawers.
- **`RoseDropdown.vue`**: Reusable, keyboard-accessible dropdown (`role="listbox"` / `role="option"`) following Rose design tokens.
- **Document properties**: `DocHeader.vue` + `DocView.vue` include an `InfoIcon` button opening a `Document properties` modal (name, word/character counts, estimated size, created/modified timestamps).

### Module Federation Remotes

- **`SharedTodoUI.vue`**: Supports both List and Kanban Board views with `@container` (`@sm:`, `@md:`) + `ResizeObserver` container-size responsiveness, keeping `done` and `status` synchronized on `change` emits.
- **`SharedDocUI.vue`**: Supports distraction-free Read mode and Edit mode (`readOnly` prop + header toggle), without document linking or A4 Page View.

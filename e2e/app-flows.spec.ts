import { expect, test, type Page } from "@playwright/test";

async function completeOnboarding(page: Page) {
  await page.goto("/");
  await expect(page.locator("h1")).toContainText("A calm, private sanctuary");

  for (let step = 0; step < 6; step++) {
    if (!page.url().includes("/onboarding")) {
      break;
    }
    const actionBtn = page.getByRole("button", { name: /^(Enter Rose|Continue)$/i }).first();
    if (await actionBtn.isVisible()) {
      await actionBtn.click();
      await page.waitForTimeout(250);
    }
  }

  await expect(page).toHaveURL(/\/$/);
}

async function createInFiles(page: Page, kind: "folder" | "list" | "doc" | "note", name: string) {
  const fabToggle = page.getByRole("button", { name: /Open action menu/i });
  if (await fabToggle.isVisible()) {
    await fabToggle.click();
    await page.getByRole("button", { name: new RegExp(`^New ${kind}$`, "i") }).click();
  } else if (kind === "folder") {
    await page.getByRole("button", { name: /^New folder$/i }).click();
  } else {
    await page.getByRole("button", { name: /^New file$/i }).click();
    await page.getByRole("button", { name: new RegExp(`^New ${kind}$`, "i") }).click();
  }

  const input = page.getByRole("textbox", { name: "New item name" });
  await expect(input).toBeVisible();
  await expect(input).toBeEnabled();
  await input.fill(name);
  await input.press("Enter");
  await expect(page.getByText(name).first()).toBeVisible();
}

test.describe("Rose Core E2E Flows", () => {
  test("completes onboarding and persists across reload", async ({ page }) => {
    await completeOnboarding(page);
    await page.reload();
    await expect(page).toHaveURL(/\/$/);
  });

  test("creates a folder and todo list, adds a todo, and persists across reload", async ({
    page,
  }) => {
    await completeOnboarding(page);
    await page.getByRole("link", { name: /^Files$/i }).click();
    await expect(page).toHaveURL(/\/files\/folder/);

    // Create a folder
    await createInFiles(page, "folder", "Work");
    await expect(page.getByLabel("Open Work")).toBeVisible();

    // Open the folder
    await page.getByLabel("Open Work").click();

    // Create a todo list inside the folder and open it
    await createInFiles(page, "list", "Sprint Tasks");
    await page.getByLabel("Open Sprint Tasks").click();

    // Add a todo item
    const todoInput = page.getByPlaceholder("Add a todo...").first();
    await expect(todoInput).toBeVisible();
    await todoInput.fill("Write E2E tests");
    await todoInput.press("Enter");
    await expect(page.getByText("Write E2E tests")).toBeVisible();

    // Reload and verify IndexedDB persistence
    await page.reload();
    await expect(page.getByText("Write E2E tests")).toBeVisible();
  });

  test("creates a doc, edits TipTap content, and persists across reload", async ({ page }) => {
    await completeOnboarding(page);
    await page.getByRole("link", { name: /^Files$/i }).click();
    await expect(page).toHaveURL(/\/files\/folder/);

    await createInFiles(page, "doc", "Meeting Notes");
    await page.getByLabel("Open Meeting Notes").click();

    const editor = page.locator(".ProseMirror").first();
    await expect(editor).toBeVisible();
    await editor.click();
    await page.keyboard.type("Action items for demo");

    // Wait for debounced IndexedDB save
    await page.waitForTimeout(800);
    await page.reload();

    await expect(page.locator(".ProseMirror").first()).toContainText("Action items for demo");
  });

  test("creates a note and renders the drawing canvas", async ({ page }) => {
    await completeOnboarding(page);
    await page.getByRole("link", { name: /^Files$/i }).click();
    await expect(page).toHaveURL(/\/files\/folder/);

    await createInFiles(page, "note", "Architecture Sketch");
    await page.getByLabel("Open Architecture Sketch").click();
    await expect(page.locator("canvas").first()).toBeVisible();
  });

  test("opens settings and updates username with persistence", async ({ page }) => {
    await completeOnboarding(page);
    await page.goto("/settings");

    const nameInput = page.getByLabel(/Name|Username/i).first();
    if (await nameInput.isVisible()) {
      await nameInput.fill("Yash");
      await nameInput.blur();
      await page.waitForTimeout(400);
      await page.reload();
      await expect(page.getByLabel(/Name|Username/i).first()).toHaveValue("Yash");
    }
  });
});

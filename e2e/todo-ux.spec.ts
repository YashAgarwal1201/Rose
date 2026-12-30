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

async function createTodoList(page: Page, name: string) {
  await page.getByRole("link", { name: /^Files$/i }).click();
  await expect(page).toHaveURL(/\/files\/folder/);

  const isMobileViewport = (page.viewportSize()?.width ?? 1280) < 768;
  if (isMobileViewport) {
    const fabToggle = page.getByRole("button", { name: /Open action menu/i });
    await expect(fabToggle).toBeVisible();
    await fabToggle.click();
    await page.getByRole("button", { name: /^New list$/i }).click();
  } else {
    await page.getByRole("button", { name: /^New file$/i }).click();
    await page.getByRole("button", { name: /^New list$/i }).click();
  }

  const input = page.getByRole("textbox", { name: "New item name" });
  await expect(input).toBeVisible();
  await input.fill(name);
  await input.press("Enter");
  await page.getByLabel(`Open ${name}`).click();
}

test.describe("Todo List & Kanban UX", () => {
  test("mobile 353x667: List & Board layout, status controls, tabs, and no horizontal overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 353, height: 667 });
    await completeOnboarding(page);
    await createTodoList(page, "Mobile UX List");

    const addInput = page.getByPlaceholder("Add a todo...").last();
    await addInput.fill("Very long todo item title that should wrap cleanly on 353px mobile");
    await addInput.press("Enter");

    // 1. No completion checkbox; custom RoseDropdown status control exists
    await expect(page.locator("button[aria-label='Mark as completed']")).toHaveCount(0);
    const statusDropdown = page.getByRole("button", { name: /Status for Very long todo item/i });
    await expect(statusDropdown).toBeVisible();
    await statusDropdown.click();
    await page.getByRole("option", { name: "In progress" }).click();
    await expect(statusDropdown).toContainText("In progress");

    // No horizontal page overflow on mobile List
    const listOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    );
    expect(listOverflow).toBe(true);

    // 2. Switch to Board view (updates ?view=board query param)
    await page.getByRole("button", { name: "Board view" }).click();
    await expect(page).toHaveURL(/view=board/);

    // Tabs show full labels & counts
    const tabs = page.getByRole("tab");
    await expect(tabs).toHaveCount(3);
    await expect(tabs.nth(0)).toContainText("To do (0)");
    await expect(tabs.nth(1)).toContainText("In progress (1)");
    await expect(tabs.nth(2)).toContainText("Done (0)");

    // Select "In progress" tab and verify card has no per-card select, and "Move to…" is in overflow menu
    await tabs.nth(1).click();
    await expect(page.locator("select")).toHaveCount(0);

    await page.locator('button[aria-label="Todo options"]').click();
    await expect(page.getByText("Move to…")).toBeVisible();
    await page.getByRole("radio", { name: "Done" }).click();

    await expect(tabs.nth(2)).toContainText("Done (1)");

    // No horizontal page overflow on mobile Board
    const boardOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    );
    expect(boardOverflow).toBe(true);
  });

  test("desktop 1280x720: Board shows three columns", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await completeOnboarding(page);
    await createTodoList(page, "Desktop Board List");

    const addInput = page.getByPlaceholder("Add a todo...").first();
    await addInput.fill("Desktop Task");
    await addInput.press("Enter");

    await page.getByRole("button", { name: "Board view" }).click();
    await expect(page.getByRole("heading", { name: "To do" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "In progress" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Done" })).toBeVisible();
  });
});

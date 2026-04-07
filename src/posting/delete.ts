import type { Page } from "playwright";
import { getLinkedInPage } from "../core/session.js";
import { AutomationHaltError, captureFailureArtifacts } from "../utils/error-handler.js";
import { sleep, randomInt, moveMouseToLocator } from "../utils/random.js";
import { join } from "node:path";

export interface DeletePostResult {
  status: "deleted" | "not_found";
  postSnippet?: string;
}

export async function deleteLastLinkedInPost(confirmSnippet?: string): Promise<DeletePostResult> {
  let page: Page | undefined;
  try {
    page = await getLinkedInPage();
    const activePage = page;

    console.log("[Delete] Navigating to recent posts...");
    await activePage.goto("https://www.linkedin.com/my-items/posts/", {
      waitUntil: "domcontentloaded",
      timeout: 30_000,
    });

    await sleep(randomInt(2000, 4000));
    await activePage.screenshot({ path: join("logs", "delete-page-loaded.png") });

    // Find the first post card
    const firstPost = activePage.locator(".entity-result__item").first();
    if (!(await firstPost.isVisible())) {
      return { status: "not_found" };
    }

    const postText = await firstPost.innerText();
    if (confirmSnippet && !postText.toLowerCase().includes(confirmSnippet.toLowerCase())) {
      throw new AutomationHaltError(`Safety Check Failed: Last post does not match snippet "${confirmSnippet}". Found: "${postText.substring(0, 50)}..."`, "SAFETY_CHECK");
    }

    console.log("[Delete] Post found. Opening options menu...");
    const controlMenu = firstPost.getByRole("button", { name: /control menu/i }).first();
    await moveMouseToLocator(activePage, controlMenu);
    await controlMenu.click();
    await sleep(randomInt(800, 1500));

    const deleteOption = activePage.getByRole("button", { name: /delete post/i }).first();
    if (!(await deleteOption.isVisible())) {
       // Try alternative text
       const altDelete = activePage.getByText(/delete post/i).first();
       if (!(await altDelete.isVisible())) {
         throw new AutomationHaltError("Could not find 'Delete post' option in menu.", "POST_DELETION");
       }
       await altDelete.click();
    } else {
      await deleteOption.click();
    }

    await sleep(randomInt(1000, 2000));
    const confirmButton = activePage.getByRole("button", { name: /^delete$/i }).first();
    await moveMouseToLocator(activePage, confirmButton);
    await confirmButton.click();

    await sleep(randomInt(3000, 5000));
    console.log("[Delete] Deletion confirmed.");

    return {
      status: "deleted",
      postSnippet: postText.substring(0, 100)
    };

  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    const artifacts = await captureFailureArtifacts(page, "linkedin-delete-failure");
    const suffix = artifacts.screenshotPath ? ` Screenshot: ${artifacts.screenshotPath}` : "";
    if (error instanceof AutomationHaltError) {
      throw new AutomationHaltError(`${message}${suffix}`, error.code);
    }
    throw new AutomationHaltError(`${message}${suffix}`, "DELETION");
  }
}

import type { Locator, Page } from "playwright";
import { mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";

import {
  generateIndustrialImage,
  validatePostContent,
} from "../content/generator.js";
import { clearAllSessions, getLinkedInPage } from "../core/session.js";
import {
  AutomationHaltError,
  captureFailureArtifacts,
} from "../utils/error-handler.js";
import {
  dwellRandomly,
  humanizedType,
  moveMouseToLocator,
  randomInt,
  sleep,
} from "../utils/random.js";

export interface PostToLinkedInInput {
  content: string;
  attachImage?: boolean;
  delayedCommentText?: string;
}

export interface PostToLinkedInResult {
  status: "posted";
  warnings: string[];
  dwellMs: number;
  imagePath?: string;
  delayedCommentPosted: boolean;
}

type SecurityState = "ok" | "login" | "challenge" | "suspicious";

async function safeBodyText(page: Page): Promise<string> {
  try {
    return await page.locator("body").innerText({ timeout: 2_500 });
  } catch {
    return "";
  }
}

async function detectSecurityState(page: Page): Promise<SecurityState> {
  const url = page.url().toLowerCase();
  const body = (await safeBodyText(page)).toLowerCase();
  const title = (await page.title().catch(() => "")).toLowerCase();

  if (
    url.includes("checkpoint") ||
    url.includes("/challenge") ||
    url.includes("/uas/") ||
    /challenge|two-step|verification code|security verification|confirm your identity/.test(
      `${title}\n${body}`,
    )
  ) {
    return "challenge";
  }

  if (
    /suspicious activity|was this you|temporarily restricted|unusual activity/.test(
      body,
    )
  ) {
    return "suspicious";
  }

  const loginPageUrl =
    url.includes("/login") || url.includes("/authwall") || url.includes("/signup");
  const loggedInShellVisible = await page
    .getByRole("button", { name: /start a post/i })
    .first()
    .isVisible()
    .catch(() => false);
  const loginFormVisible = await page
    .locator('input[name="session_key"], input[name="session_password"]')
    .first()
    .isVisible()
    .catch(() => false);

  if (loginPageUrl || loginFormVisible) {
    return "login";
  }

  if (loggedInShellVisible) {
    return "ok";
  }

  return "ok";
}

async function guardSecurityState(page: Page): Promise<void> {
  const state = await detectSecurityState(page);

  if (state === "ok") {
    return;
  }

  if (state === "suspicious") {
    await clearAllSessions();
    throw new AutomationHaltError(
      'LinkedIn showed a "Suspicious Activity" style signal. Sessions were cleared immediately.',
      "SUSPICIOUS_ACTIVITY",
    );
  }

  if (state === "challenge") {
    throw new AutomationHaltError(
      "LinkedIn challenge or 2FA detected. Complete it manually before retrying.",
      "CHALLENGE",
    );
  }

  throw new AutomationHaltError(
    "LinkedIn warm session is not authenticated. Refresh it with 
pm run warm`.",
    "SESSION",
  );
}

async function firstVisible(locators: Locator[]): Promise<Locator | undefined> {
  for (const locator of locators) {
    try {
      const candidate = locator.first();
      await candidate.waitFor({ state: "visible", timeout: 2_000 });
      return candidate;
    } catch {
      // Try the next locator.
    }
  }

  return undefined;
}

async function openComposer(page: Page): Promise<Locator> {
  const trigger = await firstVisible([
    page.getByRole("button", { name: /start a post/i }),
    page.getByRole("button", { name: /create a post/i }),
    page.getByText(/start a post/i),
  ]);

  if (!trigger) {
    throw new AutomationHaltError(
      'Could not find the LinkedIn "Start a post" composer trigger.',
    );
  }

  await moveMouseToLocator(page, trigger);
  await sleep(randomInt(180, 520));
  await trigger.click();

  const composer = await resolveComposer(page);
  return composer;
}

async function resolveComposer(page: Page): Promise<Locator> {
  const dialog = page.getByRole("dialog").last();

  const composer = await firstVisible([
    dialog.getByPlaceholder(/what do you want to talk about/i),
    dialog.getByRole("textbox"),
    page.locator('[contenteditable="true"][role="textbox"]').last(),
  ]);

  if (!composer) {
    throw new AutomationHaltError("LinkedIn composer textbox was not found.");
  }

  return composer;
}

async function attachImage(page: Page, filePath: string): Promise<void> {
  const dialog = page.getByRole("dialog").last();
  const mediaButton = await firstVisible([
    dialog.getByRole("button", { name: /add media/i }),
    dialog.getByRole("button", { name: /photo/i }),
    dialog.getByRole("button", { name: /image/i }),
  ]);

  if (mediaButton) {
    await moveMouseToLocator(page, mediaButton);
    await sleep(randomInt(120, 320));
    await mediaButton.click();
  }

  const fileInput = page.locator('input[type="file"]').last();
  await fileInput.setInputFiles(filePath);
  await sleep(randomInt(2_400, 5_100));
}

async function clickPost(page: Page): Promise<void> {
  const dialog = page.getByRole("dialog").last();
  const postButton = await firstVisible([
    dialog.getByRole("button", { name: /^post$/i }),
    dialog.getByRole("button", { name: /post/i }),
  ]);

  if (!postButton) {
    throw new AutomationHaltError('LinkedIn "Post" button was not found.');
  }

  await moveMouseToLocator(page, postButton);
  await sleep(randomInt(250, 650));
  await postButton.click();
  await sleep(randomInt(3_500, 6_000));
}

async function postDelayedComment(
  page: Page,
  commentText: string,
): Promise<boolean> {
  const commentButton = await firstVisible([
    page.getByRole("button", { name: /^comment$/i }),
    page.getByRole("button", { name: /comment/i }),
  ]);

  if (!commentButton) {
    return false;
  }

  await sleep(randomInt(10_000, 18_000));
  await moveMouseToLocator(page, commentButton);
  await commentButton.click();

  const commentBox = await firstVisible([
    page.getByPlaceholder(/add a comment/i),
    page.getByRole("textbox"),
    page.locator('[contenteditable="true"][role="textbox"]').last(),
  ]);

  if (!commentBox) {
    return false;
  }

  await humanizedType(page, commentBox, commentText);

  const postButton = await firstVisible([
    page.getByRole("button", { name: /^post$/i }),
    page.getByRole("button", { name: /comment/i }),
  ]);

  if (!postButton) {
    return false;
  }

  await sleep(randomInt(500, 1_200));
  await postButton.click();
  return true;
}

export async function postToLinkedIn(
  input: PostToLinkedInInput,
): Promise<PostToLinkedInResult> {
  const warnings = validatePostContent(input.content).warnings;
  let page: Page | undefined;

  try {
    page = await getLinkedInPage();
    const activePage = page;
        let attempts = 0;
    const maxAttempts = 3;
    while (attempts < maxAttempts) {
      try {
        attempts++;
        console.log(`[Posting] Navigating to LinkedIn feed (Attempt ${attempts}/${maxAttempts})...`);
        await activePage.goto("https://www.linkedin.com/feed/", {
          waitUntil: "domcontentloaded",
          timeout: 30_000,
        });
        break;
      } catch (e) {
        if (attempts >= maxAttempts) throw e;
        console.warn(`[Posting] Feed navigation failed, retrying in 5s...`);
        await sleep(5_000);
      }
    }

    await guardSecurityState(activePage);
    const dwellMs = await dwellRandomly(15, 40, async () => {
      await guardSecurityState(activePage);
    });

    const composer = await openComposer(activePage);
    await activePage.screenshot({ path: join("logs", "last-composer-open.png") });
    await humanizedType(activePage, composer, input.content);

    let imagePath: string | undefined;
    if (input.attachImage !== false) {
      const imageResult = await generateIndustrialImage(input.content);
      if (imageResult.filePath) {
        imagePath = imageResult.filePath;
        await attachImage(activePage, imagePath);
        await activePage.screenshot({ path: join("logs", "last-image-attached.png") });
      } else if (imageResult.skippedReason) {
        warnings.push(imageResult.skippedReason);
      }
    }

    await clickPost(activePage);
    await activePage.screenshot({ path: join("logs", "last-post-submitted.png") });
    await guardSecurityState(activePage);

    const delayedCommentPosted = input.delayedCommentText
      ? await postDelayedComment(activePage, input.delayedCommentText)
      : false;

    return {
      status: "posted",
      warnings,
      dwellMs,
      imagePath,
      delayedCommentPosted,
    };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    const artifacts = await captureFailureArtifacts(page, "linkedin-post-failure");
    const suffix = artifacts.screenshotPath
      ? ` Screenshot: ${artifacts.screenshotPath}`
      : "";

    if (error instanceof AutomationHaltError) {
      throw new AutomationHaltError(`${message}${suffix}`, error.code);
    }

    throw new AutomationHaltError(`${message}${suffix}`, "POSTING");
  }
}



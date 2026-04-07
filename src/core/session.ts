import { access, mkdir, readdir, rm } from "node:fs/promises";
import { resolve } from "node:path";

import type { BrowserContext, Page } from "playwright";

import { AutomationHaltError } from "../utils/error-handler.js";
import { getLaunchOptions, getStealthChromium } from "./stealth.js";

const SESSIONS_ROOT = resolve(process.cwd(), ".sessions");
const LINKEDIN_SESSION_DIR = resolve(SESSIONS_ROOT, "linkedin");

let activeContext: BrowserContext | undefined;
let launchPromise: Promise<BrowserContext> | undefined;

async function pathExists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

async function hasWarmSessionArtifacts(): Promise<boolean> {
  console.log("[Session] Checking for artifacts in", LINKEDIN_SESSION_DIR);
  if (!(await pathExists(LINKEDIN_SESSION_DIR))) {
    return false;
  }

  const files = await readdir(LINKEDIN_SESSION_DIR);
  return files.length > 0;
}

async function launchPersistentContext(
  requireExistingSession: boolean,
): Promise<BrowserContext> {
  await mkdir(SESSIONS_ROOT, { recursive: true });

  if (requireExistingSession && !(await hasWarmSessionArtifacts())) {
    throw new AutomationHaltError(
      "No warm LinkedIn session was found in ./.sessions/linkedin. Run 
pm run warm` and sign in manually first.",
      "SESSION",
    );
  }

  await mkdir(LINKEDIN_SESSION_DIR, { recursive: true });
  console.log("[Session] Launching persistent context...");
  const context = await getStealthChromium().launchPersistentContext(
    LINKEDIN_SESSION_DIR,
    getLaunchOptions(),
  );

  context.on("close", () => {
    console.log("[Session] Context closed.");
    activeContext = undefined;
    launchPromise = undefined;
  });

  return context;
}

export async function getLinkedInContext(): Promise<BrowserContext> {
  if (activeContext) {
    return activeContext;
  }

  const pendingContext = launchPromise ?? launchPersistentContext(true);
  launchPromise = pendingContext;
  activeContext = await pendingContext;
  return activeContext;
}

export async function getLinkedInPage(): Promise<Page> {
  const context = await getLinkedInContext();
  const page = context.pages().at(-1) ?? (await context.newPage());
  await page.bringToFront();
  return page;
}

export async function openManualWarmSession(): Promise<Page> {
  if (!activeContext) {
    const pendingContext = launchPromise ?? launchPersistentContext(false);
    launchPromise = pendingContext;
    activeContext = await pendingContext;
  }

  const page = activeContext.pages().at(-1) ?? (await activeContext.newPage());
  await page.goto("https://www.linkedin.com/feed/", {
    waitUntil: "domcontentloaded",
  });
  await page.bringToFront();
  return page;
}

export async function clearAllSessions(): Promise<void> {
  if (activeContext) {
    await activeContext.close().catch(() => undefined);
  }

  activeContext = undefined;
  launchPromise = undefined;

  if (await pathExists(SESSIONS_ROOT)) {
    await rm(SESSIONS_ROOT, { recursive: true, force: true });
  }

  await mkdir(SESSIONS_ROOT, { recursive: true });
}

export async function closeLinkedInContext(): Promise<void> {
  if (activeContext) {
    await activeContext.close().catch(() => undefined);
  }

  activeContext = undefined;
  launchPromise = undefined;
}



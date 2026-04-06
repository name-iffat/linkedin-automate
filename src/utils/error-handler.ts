import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

import type { Page } from "playwright";

const ERROR_DIR = resolve(process.cwd(), "logs", "errors");

function timestampForFile(): string {
  return new Date().toISOString().replace(/[:.]/g, "-");
}

export class AutomationHaltError extends Error {
  readonly code: "SESSION" | "CHALLENGE" | "SUSPICIOUS_ACTIVITY" | "POSTING";

  constructor(
    message: string,
    code: AutomationHaltError["code"] = "POSTING",
  ) {
    super(message);
    this.name = "AutomationHaltError";
    this.code = code;
  }
}

export async function captureFailureArtifacts(
  page: Page | undefined,
  reason: string,
): Promise<{ screenshotPath?: string; metadataPath?: string }> {
  await mkdir(ERROR_DIR, { recursive: true });
  const stamp = timestampForFile();
  const safeReason = reason.replace(/[^a-z0-9-]+/gi, "-").toLowerCase();
  const metadataPath = resolve(ERROR_DIR, `${stamp}-${safeReason}.json`);
  let screenshotPath: string | undefined;

  if (page) {
    screenshotPath = resolve(ERROR_DIR, `${stamp}-${safeReason}.png`);
    try {
      await page.screenshot({ path: screenshotPath, fullPage: true });
    } catch {
      screenshotPath = undefined;
    }
  }

  const metadata = {
    reason,
    capturedAt: new Date().toISOString(),
    url: page?.url(),
  };

  await writeFile(metadataPath, JSON.stringify(metadata, null, 2), "utf8");

  return { screenshotPath, metadataPath };
}


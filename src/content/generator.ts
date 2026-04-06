import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

import { buildIndustrialImagePrompt } from "./image-prompt.js";

export interface PostValidationResult {
  warnings: string[];
  firstSentenceLength: number;
  containsExternalLink: boolean;
}

export interface ImageGenerationResult {
  prompt: string;
  filePath?: string;
  provider: string;
  skippedReason?: string;
}

const GENERATED_DIR = resolve(process.cwd(), "generated");

export function validatePostContent(content: string): PostValidationResult {
  const trimmed = content.trim();
  const firstSentence =
    trimmed.match(/^.*?[.!?](?:\s|$)/)?.[0]?.trim() ??
    trimmed.split(/\n+/)[0]?.trim() ??
    "";
  const containsExternalLink = /https?:\/\/|www\./i.test(content);
  const warnings: string[] = [];

  if (firstSentence.length > 80) {
    warnings.push(
      `Hook is ${firstSentence.length} characters. 360Brew guidance prefers under 80.`,
    );
  }

  if (containsExternalLink) {
    warnings.push(
      "Main post body contains an external link. Prefer moving links to a delayed comment.",
    );
  }

  const paragraphCount = trimmed
    .split(/\n{2,}/)
    .map((entry) => entry.trim())
    .filter(Boolean).length;

  if (paragraphCount !== 3) {
    warnings.push(
      `Detected ${paragraphCount} paragraph blocks. The target structure is 1-2-1 across three blocks.`,
    );
  }

  return {
    warnings,
    firstSentenceLength: firstSentence.length,
    containsExternalLink,
  };
}

function extractBase64Image(payload: unknown): string | undefined {
  if (!payload || typeof payload !== "object") {
    return undefined;
  }

  const record = payload as Record<string, unknown>;

  if (typeof record.b64_json === "string") {
    return record.b64_json;
  }

  if (typeof record.image_base64 === "string") {
    return record.image_base64;
  }

  if (Array.isArray(record.data)) {
    for (const item of record.data) {
      const nested = extractBase64Image(item);
      if (nested) {
        return nested;
      }
    }
  }

  if (Array.isArray(record.output)) {
    for (const item of record.output) {
      const nested = extractBase64Image(item);
      if (nested) {
        return nested;
      }
    }
  }

  return undefined;
}

export async function generateIndustrialImage(
  postText: string,
): Promise<ImageGenerationResult> {
  const prompt = buildIndustrialImagePrompt(postText);
  const endpoint = process.env.LINKEDIN_IMAGE_API_URL;
  const apiKey =
    process.env.LINKEDIN_IMAGE_API_KEY ?? process.env.OPENAI_API_KEY;
  const model = process.env.LINKEDIN_IMAGE_MODEL ?? "nano-banana-2";

  if (!endpoint || !apiKey) {
    return {
      prompt,
      provider: model,
      skippedReason:
        "Image generation skipped because LINKEDIN_IMAGE_API_URL or an API key is not configured.",
    };
  }

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      prompt,
      size: "1200x627",
    }),
  });

  if (!response.ok) {
    throw new Error(
      `Image generation failed with ${response.status} ${response.statusText}.`,
    );
  }

  const payload = (await response.json()) as unknown;
  const imageBase64 = extractBase64Image(payload);

  if (!imageBase64) {
    throw new Error("Image generation response did not include a base64 image.");
  }

  await mkdir(GENERATED_DIR, { recursive: true });
  const filePath = resolve(
    GENERATED_DIR,
    `linkedin-${Date.now().toString()}-industrial-tech.png`,
  );

  await writeFile(filePath, Buffer.from(imageBase64, "base64"));

  return {
    prompt,
    provider: model,
    filePath,
  };
}


import type { Locator, Page } from "playwright";

export function randomInt(min: number, max: number): number {
  const lower = Math.ceil(Math.min(min, max));
  const upper = Math.floor(Math.max(min, max));
  return Math.floor(Math.random() * (upper - lower + 1)) + lower;
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function dwellRandomly(
  minSeconds: number,
  maxSeconds: number,
  checkpoint?: () => Promise<void>,
): Promise<number> {
  const totalMs = randomInt(minSeconds * 1_000, maxSeconds * 1_000);
  let remaining = totalMs;

  while (remaining > 0) {
    const chunk = Math.min(remaining, randomInt(1_200, 3_800));
    await sleep(chunk);
    remaining -= chunk;

    if (checkpoint) {
      await checkpoint();
    }
  }

  return totalMs;
}

export async function moveMouseToLocator(
  page: Page,
  locator: Locator,
): Promise<void> {
  const box = await locator.boundingBox();
  if (!box) {
    return;
  }

  const startX = randomInt(20, 140);
  const startY = randomInt(20, 140);
  const endX = Math.round(box.x + box.width / 2 + randomInt(-6, 6));
  const endY = Math.round(box.y + box.height / 2 + randomInt(-6, 6));
  const steps = randomInt(18, 34);

  await page.mouse.move(startX, startY);

  for (let step = 1; step <= steps; step += 1) {
    const progress = step / steps;
    const curve = Math.sin(progress * Math.PI) * randomInt(-8, 8);
    const nextX = Math.round(startX + (endX - startX) * progress + curve);
    const nextY = Math.round(startY + (endY - startY) * progress - curve / 2);
    await page.mouse.move(nextX, nextY, { steps: 1 });
    await sleep(randomInt(8, 26));
  }
}

function randomTypoFor(char: string): string {
  const alphabet = "abcdefghijklmnopqrstuvwxyz";
  const lower = char.toLowerCase();
  if (!alphabet.includes(lower)) {
    return lower;
  }

  const index = alphabet.indexOf(lower);
  const offset = Math.random() < 0.5 ? -1 : 1;
  const typo = alphabet[(index + offset + alphabet.length) % alphabet.length];
  return char === lower ? typo : typo.toUpperCase();
}

export async function humanizedType(
  page: Page,
  locator: Locator,
  text: string,
): Promise<void> {
  await locator.click();
  await sleep(randomInt(300, 900));

  for (const char of text) {
    const shouldMistype =
      /[a-z]/i.test(char) && Math.random() < 0.018 && char !== "\n";

    if (shouldMistype) {
      await page.keyboard.type(randomTypoFor(char), {
        delay: randomInt(40, 110),
      });
      await sleep(randomInt(80, 190));
      await page.keyboard.press("Backspace");
      await sleep(randomInt(40, 130));
    }

    await page.keyboard.type(char, {
      delay: randomInt(30, 135),
    });

    if (char === "\n") {
      await sleep(randomInt(450, 1_050));
      continue;
    }

    if (/[.!?]/.test(char)) {
      await sleep(randomInt(280, 760));
      continue;
    }

    if (char === ",") {
      await sleep(randomInt(140, 340));
      continue;
    }

    if (char === " ") {
      await sleep(randomInt(15, 85));
    }
  }
}


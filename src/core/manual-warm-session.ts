import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

import { closeLinkedInContext, openManualWarmSession } from "./session.js";

async function main(): Promise<void> {
  const page = await openManualWarmSession();
  console.log(
    "A persistent LinkedIn browser window is open. Sign in manually if needed, then press Enter here to store the warm session.",
  );
  console.log(`Current page: ${page.url()}`);

  const rl = readline.createInterface({ input, output });
  await rl.question("");
  rl.close();

  await closeLinkedInContext();
  console.log("Warm session saved in ./.sessions/linkedin.");
  console.log("Persistent browser context closed. You can start Gemini CLI now.");
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Warm session bootstrap failed: ${message}`);
  process.exitCode = 1;
});

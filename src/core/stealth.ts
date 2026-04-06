import { chromium } from "playwright-extra";
import StealthPlugin from "puppeteer-extra-plugin-stealth";

let stealthReady = false;
type PersistentContextOptions = Parameters<
  typeof chromium.launchPersistentContext
>[1];

export function getStealthChromium() {
  if (!stealthReady) {
    chromium.use(StealthPlugin());
    try {
      chromium.plugins.setDependencyDefaults("stealth/evasions/webgl.vendor", {
        vendor: "Intel Inc.",
        renderer: "Intel Iris OpenGL Engine",
      });
    } catch {
      // Best-effort enhancement only.
    }
    stealthReady = true;
  }

  return chromium;
}

export function getLaunchOptions(): PersistentContextOptions {
  const headless = process.env.LINKEDIN_HEADLESS === "true";

  return {
    headless,
    viewport: {
      width: 1440,
      height: 900,
    },
    locale: process.env.LINKEDIN_LOCALE ?? "en-US",
    timezoneId: process.env.LINKEDIN_TIMEZONE ?? "Asia/Kuala_Lumpur",
    colorScheme: "dark",
    args: ["--disable-blink-features=AutomationControlled"],
  };
}

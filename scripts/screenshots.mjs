import { chromium } from "@playwright/test";
import fs from "node:fs";
fs.mkdirSync("docs/screenshots", { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 1,
});
for (const [name, hash] of [
  ["portfolio", ""],
  ["ekotrack", "#ekotrack"],
  ["webhooklab", "#webhooklab"],
]) {
  await page.goto("http://127.0.0.1:5173/" + hash);
  await page.locator("h1").waitFor();
  await page.screenshot({
    path: "docs/screenshots/" + name + ".png",
    fullPage: true,
    animations: "disabled",
  });
}
await page.setViewportSize({ width: 390, height: 844 });
await page.goto("http://127.0.0.1:5173/#ekotrack");
await page.screenshot({
  path: "docs/screenshots/ekotrack-mobile.png",
  fullPage: true,
  animations: "disabled",
});
await browser.close();

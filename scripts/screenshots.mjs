import { chromium } from "@playwright/test";
import fs from "node:fs";
import { createServer } from "vite";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5180 },
});
await server.listen();
const base = server.resolvedUrls.local[0];
fs.mkdirSync("docs/screenshots", { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 1,
});
await page.clock.setFixedTime(new Date("2026-12-03T12:00:00Z"));
for (const [name, hash] of [
  ["portfolio", ""],
  ["ekotrack", "#ekotrack"],
  ["webhooklab", "#webhooklab"],
  ["metrics", "#metrics"],
]) {
  await page.goto(base + hash);
  await page.locator("h1").waitFor();
  if (hash)
    await page
      .locator(hash === "#metrics" ? ".analytics-grid" : ".overview")
      .waitFor();
  await page.screenshot({
    path: "docs/screenshots/" + name + ".png",
    fullPage: true,
    animations: "disabled",
  });
}
await page.setViewportSize({ width: 390, height: 844 });
await page.goto(base + "#ekotrack");
await page.locator(".overview").waitFor();
await page.screenshot({
  path: "docs/screenshots/ekotrack-mobile.png",
  fullPage: true,
  animations: "disabled",
});
await page.goto(base + "#metrics");
await page.locator(".analytics-grid").waitFor();
await page.screenshot({
  path: "docs/screenshots/metrics-mobile.png",
  fullPage: true,
  animations: "disabled",
});
await page.getByRole("button", { name: "Previsualizar skeleton" }).click();
await page.screenshot({
  path: "docs/screenshots/metrics-skeleton.png",
  fullPage: true,
  animations: "disabled",
});
await page.getByRole("button", { name: "Volver a las métricas" }).click();
await page.getByText("Escenarios guiados", { exact: true }).click();
await page
  .getByRole("button", { name: "Crear evento de prueba", exact: true })
  .click();
await page
  .getByRole("button", { name: "Simular primer intento", exact: true })
  .click();
await page
  .getByRole("button", { name: "Procesar reintento", exact: true })
  .click();
await page.getByText("Descargar reportes", { exact: true }).click();
await page.screenshot({
  path: "docs/screenshots/guided-recovery-mobile.png",
  fullPage: true,
  animations: "disabled",
});
await page.setViewportSize({ width: 1440, height: 1000 });
await page.screenshot({
  path: "docs/screenshots/guided-recovery.png",
  fullPage: true,
  animations: "disabled",
});
await browser.close();
await server.close();

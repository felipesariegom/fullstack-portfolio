import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-03T12:00:00Z"));
});

for (const route of ["ekotrack", "webhooklab", "metrics"]) {
  test(`${route} dashboard`, async ({ page }) => {
    await page.goto(`/#${route}`);
    await expect(
      page.locator(route === "metrics" ? ".analytics-grid" : ".overview"),
    ).toBeVisible();
    await expect(page).toHaveScreenshot(`${route}.png`, { fullPage: true });
  });
}

test("metrics loading preview", async ({ page }) => {
  await page.goto("/#metrics");
  await page.getByRole("button", { name: "Previsualizar skeleton" }).click();
  await expect(
    page.getByRole("status", { name: "Cargando dashboard" }),
  ).toBeVisible();
  await expect(page).toHaveScreenshot("metrics-skeleton.png", {
    fullPage: true,
  });
});

test("guided recovery and report controls", async ({ page }) => {
  test.skip(
    test.info().project.name === "mobile",
    "El escenario guiado es una vista auxiliar; los dashboards principales se comparan en móvil.",
  );
  await page.goto("/#metrics");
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
  await expect(
    page.getByText("Recorrido completado", { exact: true }),
  ).toBeVisible();
  await page.getByText("Descargar reportes", { exact: true }).click();
  await expect(page).toHaveScreenshot("guided-recovery.png", {
    fullPage: true,
  });
});

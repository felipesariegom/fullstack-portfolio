import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("guided event updates metrics, survives navigation and removes only its record", async ({
  page,
  isMobile,
}) => {
  await page.goto("/#metrics");
  await page.getByText("Escenarios guiados", { exact: true }).click();
  await page
    .getByRole("button", { name: "Crear evento de prueba", exact: true })
    .click();
  const total = page
    .getByRole("article", { name: "Eventos del periodo" })
    .locator("strong");
  await expect(total).toHaveText("8");
  await page
    .getByRole("button", { name: "Simular primer intento", exact: true })
    .click();
  await expect(
    page.getByRole("list", { name: "Recorrido del evento" }),
  ).toContainText("HTTP 503");
  await page
    .getByRole("button", { name: "Procesar reintento", exact: true })
    .click();
  await expect(
    page
      .getByRole("article", { name: "Tasa de procesamiento" })
      .locator("strong"),
  ).toHaveText("75%");
  await page.getByRole("link", { name: "Gestionar eventos" }).click();
  await expect(
    page.getByText("guided-recovery", { exact: true }),
  ).toBeVisible();
  if (isMobile)
    await page.getByRole("button", { name: "Abrir menú", exact: true }).click();
  await page
    .locator(".sidebar")
    .getByRole("link", { name: "Métricas", exact: true })
    .click();
  await page.getByText("Escenarios guiados", { exact: true }).click();
  await expect(
    page.getByText("Recorrido completado", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Retirar datos del escenario" })
    .click();
  await expect(total).toHaveText("7");
});

test("guided commitment reaches completion and restores original metrics on removal", async ({
  page,
}) => {
  await page.goto("/#metrics");
  await page.getByText("Escenarios guiados", { exact: true }).click();
  await page.getByRole("button", { name: /Completar un compromiso/ }).click();
  await page
    .getByRole("button", { name: "Crear compromiso de prueba", exact: true })
    .click();
  const overdue = page
    .getByRole("article", { name: "Compromisos vencidos" })
    .locator("strong");
  await expect(overdue).toHaveText("2");
  await page
    .getByRole("button", { name: "Iniciar trabajo", exact: true })
    .click();
  await expect(overdue).toHaveText("2");
  await page
    .getByRole("button", { name: "Completar compromiso", exact: true })
    .click();
  await expect(overdue).toHaveText("1");
  await expect(
    page.getByRole("article", { name: "Cumplimiento de EkoTrack" }),
  ).toContainText("4 de 9 compromisos");
  await page
    .getByRole("button", { name: "Retirar datos del escenario" })
    .click();
  await expect(
    page.getByRole("article", { name: "Cumplimiento de EkoTrack" }),
  ).toContainText("3 de 8 compromisos");
});

test("downloads filtered CSV with accents, scope and demo provenance", async ({
  page,
}) => {
  await page.goto("/#metrics");
  await page.getByLabel("Proyecto de EkoTrack").selectOption("1");
  await page
    .getByLabel("Endpoint de WebhookLab")
    .selectOption("demo-logistics");
  await page.getByLabel("Periodo de eventos").selectOption("30");
  await page.getByText("Descargar reportes", { exact: true }).click();
  const eventDownload = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Eventos filtrados (4)", exact: true })
    .click();
  const download = await eventDownload;
  expect(download.suggestedFilename()).toMatch(
    /^eventos-\d{4}-\d{2}-\d{2}\.csv$/,
  );
  const csv = await readFile((await download.path())!, "utf8");
  expect(csv.charCodeAt(0)).toBe(0xfeff);
  expect(csv).toContain("evt_demo_2048");
  expect(csv).not.toContain("evt_demo_2049");
  expect(csv).toContain("Últimos 30 días");
  expect(csv).toContain("Demo ficticia");
  const commitmentDownload = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Compromisos filtrados (3)", exact: true })
    .click();
  const commitmentCsv = await readFile(
    (await (await commitmentDownload).path())!,
    "utf8",
  );
  expect(commitmentCsv).toContain("Parque solar Los Aromos");
  expect(commitmentCsv).not.toContain("Planta de tratamiento Río Claro");
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <=
        document.documentElement.clientWidth,
    ),
  ).toBe(true);
});

test("authenticated API mode does not expose demo scenario mutations", async ({
  page,
}) => {
  let mutations = 0;
  await page.route("**/api/v1/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (!path.includes("auth") && route.request().method() !== "GET")
      mutations += 1;
    const json = path.includes("csrf")
      ? { csrfToken: "test" }
      : path.includes("login")
        ? { id: 1, name: "Felipe" }
        : path.includes("members")
          ? []
          : { results: [], next: null };
    await route.fulfill({ json });
  });
  await page.goto("/#metrics");
  await page.getByRole("button", { name: "Conectar API" }).click();
  await page.getByLabel("Usuario", { exact: true }).fill("test");
  await page
    .getByLabel("Contraseña", { exact: true })
    .fill("test-only-password");
  await page.getByRole("button", { name: "Conectar", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await page.getByText("Escenarios guiados", { exact: true }).click();
  await expect(
    page.getByText("Estos recorridos funcionan en la demo ficticia.", {
      exact: false,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Crear evento de prueba", exact: true }),
  ).toHaveCount(0);
  expect(mutations).toBe(0);
});

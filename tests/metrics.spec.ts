import { test, expect } from "@playwright/test";

test("animated replay reaches its recorded result without API requests", async ({
  page,
}) => {
  let requests = 0;
  await page.route("**/api/v1/**", async (route) => {
    requests += 1;
    await route.abort();
  });
  await page.goto("/#metrics");
  await page.getByRole("button", { name: "Reproducir recorrido" }).click();
  await expect(
    page.getByRole("button", { name: "Reproduciendo…" }),
  ).toBeDisabled();
  await expect(page.locator(".journey-current")).toContainText("Recibido");
  await expect(page.getByRole("status")).toContainText(
    "Recorrido completo. Estado actual: Procesado.",
  );
  await expect(page.locator(".journey-waiting")).toHaveCount(0);
  expect(requests).toBe(0);
});

test("an empty API dataset shows honest zero and unavailable states", async ({
  page,
}) => {
  await page.route("**/api/v1/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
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
  await expect(
    page
      .getByRole("article", { name: "Tasa de procesamiento" })
      .locator("strong"),
  ).toHaveText("—");
  await expect(
    page
      .getByRole("article", { name: "Eventos del periodo" })
      .locator("strong"),
  ).toHaveText("0");
  await expect(page.getByLabel("Evento para visualizar")).toBeDisabled();
  await expect(
    page.getByText("Sin eventos en este periodo.", { exact: false }),
  ).toBeVisible();
});

test("metrics filters update totals and accessible chart data", async ({
  page,
}) => {
  await page.goto("/#metrics");
  await expect(
    page.getByRole("heading", { name: "El pulso de tus proyectos." }),
  ).toBeVisible();
  const metrics = page.getByRole("region", {
    name: "Dashboard de métricas",
    exact: true,
  });
  await expect(
    metrics.getByRole("article", { name: "Eventos del periodo" }),
  ).toContainText("7");
  await page.getByLabel("Proyecto de EkoTrack").selectOption("1");
  await expect(
    metrics.getByRole("article", { name: "Cumplimiento de EkoTrack" }),
  ).toContainText("1 de 3 compromisos");
  await page
    .getByLabel("Endpoint de WebhookLab")
    .selectOption("demo-logistics");
  await expect(
    metrics.getByRole("article", { name: "Eventos del periodo" }),
  ).toContainText("4");
  await expect(
    metrics.getByRole("article", { name: "Tasa de procesamiento" }),
  ).toContainText("50%");
  await page.getByLabel("Periodo de eventos").selectOption("30");
  await page.getByText("Ver datos de eventos", { exact: true }).click();
  await expect(
    page
      .getByRole("table", { name: "Eventos por fecha de recepción" })
      .locator("tbody tr"),
  ).toHaveCount(30);
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <=
        document.documentElement.clientWidth,
    ),
  ).toBe(true);
});

test("skeleton preview is explicit and keeps the selected filters", async ({
  page,
}) => {
  await page.goto("/#metrics");
  await page.getByLabel("Periodo de eventos").selectOption("30");
  await page.getByRole("button", { name: "Previsualizar skeleton" }).click();
  await expect(
    page.getByText("No hay una consulta en curso.", { exact: false }),
  ).toBeVisible();
  await expect(
    page.getByRole("status", { name: "Cargando dashboard" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Volver a las métricas" }).click();
  await expect(page.getByLabel("Periodo de eventos")).toHaveValue("30");
  await expect(
    page.getByRole("status", { name: "Cargando dashboard" }),
  ).toBeHidden();
});

test("event journey uses recorded attempts and finishes with reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#metrics");
  await page.getByLabel("Evento para visualizar").selectOption("5");
  const journey = page.getByRole("list", { name: "Recorrido del evento" });
  await expect(journey.getByRole("listitem")).toHaveCount(7);
  await expect(journey).toContainText("Intento 5");
  await page.getByRole("button", { name: "Reproducir recorrido" }).click();
  await expect(page.getByRole("status")).toContainText(
    "Recorrido completo. Estado actual: Fallido.",
  );
  expect(
    await journey
      .locator("li")
      .first()
      .evaluate((element) => getComputedStyle(element).transitionDuration),
  ).toBe("0s");
});

test("metrics reflect commitment changes made in the same session", async ({
  page,
  isMobile,
}) => {
  await page.goto("/#ekotrack");
  await page
    .getByRole("button", { name: "Monitoreo de calidad de agua", exact: true })
    .click();
  await page
    .getByRole("combobox", { name: "Estado", exact: true })
    .selectOption("completed");
  await page.getByRole("button", { name: "Cerrar", exact: true }).click();
  if (isMobile)
    await page.getByRole("button", { name: "Abrir menú", exact: true }).click();
  await page
    .locator(".sidebar")
    .getByRole("link", { name: "Métricas", exact: true })
    .click();
  await expect(
    page.getByRole("article", { name: "Cumplimiento de EkoTrack" }),
  ).toContainText("4 de 8 compromisos");
  await expect(
    page
      .getByRole("article", { name: "Compromisos vencidos" })
      .locator("strong"),
  ).toHaveText("0");
});

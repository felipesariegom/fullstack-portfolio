import { test, expect } from "@playwright/test";
test("portfolio opens both applications", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /Del problema/ }),
  ).toBeVisible();
  await page.locator('a.project-feature[href="#ekotrack"]').click();
  await expect(
    page.getByRole("heading", { name: "Cada compromiso cuenta." }),
  ).toBeVisible();
});
test("create commitment, change status and attach evidence", async ({
  page,
}) => {
  await page.goto("/#ekotrack");
  await page
    .getByRole("button", { name: "Nuevo compromiso", exact: true })
    .click();
  await page
    .getByLabel("Título", { exact: true })
    .fill("Validar calidad del agua");
  await page.getByRole("button", { name: "Crear", exact: true }).click();
  await page
    .getByRole("button", { name: "Validar calidad del agua", exact: true })
    .click();
  await page
    .getByRole("combobox", { name: "Estado", exact: true })
    .selectOption("completed");
  await expect(
    page.getByRole("dialog").getByText("Estado actualizado a Completado."),
  ).toBeVisible();
  await page.locator('input[type="file"]').setInputFiles({
    name: "evidence.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Environmental evidence"),
  });
  await expect(page.getByRole("link", { name: "evidence.txt" })).toBeVisible();
});
test("simulate a failure and recover on retry", async ({ page }) => {
  await page.goto("/#webhooklab");
  await page
    .getByRole("button", { name: "Simular evento", exact: true })
    .click();
  await page.getByLabel("Comportamiento").selectOption("1");
  await page
    .getByRole("button", { name: "Enviar evento", exact: true })
    .click();
  await expect(
    page.getByRole("dialog").getByText("Intento 1 · HTTP 503"),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Procesar siguiente intento" })
    .click();
  await expect(
    page.getByRole("dialog").getByText("Intento 2 · HTTP 200"),
  ).toBeVisible();
});
test("search shows an empty state and viewport does not overflow", async ({
  page,
}) => {
  await page.goto("/#ekotrack");
  await page
    .getByRole("textbox", { name: "Buscar compromisos" })
    .fill("no-such-item");
  await expect(
    page.getByText("No hay compromisos que coincidan"),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <=
        document.documentElement.clientWidth,
    ),
  ).toBe(true);
});

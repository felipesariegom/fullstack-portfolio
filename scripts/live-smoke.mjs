import { chromium, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import path from "node:path";
const password = process.env.DEMO_PASSWORD;
if (!password) throw new Error("DEMO_PASSWORD is required.");
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto("http://127.0.0.1:5173/#ekotrack");
  await page.getByRole("button", { name: "Conectar API" }).click();
  await page.getByLabel("Usuario", { exact: true }).fill("felipe");
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Conectar", exact: true }).click();
  await expect(page.getByText("API conectada", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("button", {
      name: "Monitoreo de calidad de agua",
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Nuevo compromiso", exact: true })
    .click();
  const title = "API smoke " + Date.now();
  await page.getByLabel("Título", { exact: true }).fill(title);
  await page.getByRole("button", { name: "Crear", exact: true }).click();
  await page.getByRole("button", { name: title, exact: true }).click();
  await page
    .getByRole("combobox", { name: "Estado", exact: true })
    .selectOption("completed");
  await expect(
    page.getByRole("dialog").locator(".badge.completed"),
  ).toBeVisible();
  await page.locator('input[type="file"]').setInputFiles({
    name: "live-evidence.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Live API evidence"),
  });
  const evidence = page.getByRole("link", {
    name: "live-evidence.txt",
    exact: true,
  });
  await expect(evidence).toBeVisible();
  const href = await evidence.getAttribute("href");
  const response = await page.request.get("http://127.0.0.1:5173" + href);
  expect(response.status()).toBe(200);
  expect(await response.text()).toBe("Live API evidence");
  await page.getByRole("button", { name: "Cerrar", exact: true }).click();
  await page.locator('a[href="#webhooklab"]').first().click();
  await page
    .getByRole("button", { name: "Simular evento", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Enviar evento", exact: true })
    .click();
  await expect(
    page.getByText("Evento recibido.", { exact: false }),
  ).toBeVisible();
  const python =
    process.env.TEST_PYTHON || path.resolve(".venv/Scripts/python.exe");
  execFileSync(
    python,
    [
      "backend/manage.py",
      "shell",
      "-c",
      "from webhooklab.tasks import process_due_events; process_due_events()",
    ],
    {
      env: { ...process.env, DEBUG: "1", CELERY_TASK_ALWAYS_EAGER: "1" },
      stdio: "pipe",
    },
  );
  await page.getByRole("button", { name: "Actualizar", exact: true }).click();
  await expect(
    page.getByRole("cell", { name: "Procesado", exact: true }).first(),
  ).toBeVisible();
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(
    page.getByText("Demo interactiva", { exact: true }),
  ).toBeVisible();
  console.log(
    "PASS: real API login, list, create, status update, evidence upload/download, signed event, worker processing and logout.",
  );
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await browser.close();
}

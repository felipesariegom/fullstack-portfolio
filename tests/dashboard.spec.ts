import { test, expect } from "@playwright/test";
import {
  demoProjects,
  demoCommitments,
  demoEndpoints,
  demoEvents,
} from "../src/demo";

test("navigation switches project themes and returns to the portfolio", async ({
  page,
  isMobile,
}) => {
  await page.goto("/#ekotrack");
  await expect(page.locator(".overview")).toBeVisible();
  if (isMobile) {
    const menu = page.getByRole("button", { name: "Abrir menú", exact: true });
    await menu.click();
    await expect(page.locator(".mobile-menu")).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  }
  await page
    .locator(".sidebar")
    .getByRole("link", { name: "Eventos e integraciones" })
    .click();
  await expect(page.locator("body")).toHaveAttribute(
    "data-dashboard",
    "webhooklab",
  );
  if (isMobile) await expect(page.locator(".sidebar")).toBeHidden();
  await page
    .locator(".workspace-footer")
    .getByRole("link", { name: "Explorar el portafolio" })
    .click();
  await expect(
    page.getByRole("heading", { name: /Del problema/ }),
  ).toBeVisible();
  await expect(page.locator("body")).not.toHaveAttribute("data-dashboard");
});

test("API refresh shows a skeleton, recovers on failure and preserves records", async ({
  page,
}) => {
  let release: () => void = () => {};
  let hold = false;
  let fail = false;
  let gate = Promise.resolve();
  await page.route("**/api/v1/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.includes("auth/csrf"))
      return route.fulfill({ json: { csrfToken: "test-csrf" } });
    if (path.includes("auth/login"))
      return route.fulfill({ json: { id: 1, name: "Felipe" } });
    if (hold) await gate;
    if (fail)
      return route.fulfill({
        status: 503,
        json: { detail: "Servicio temporalmente no disponible." },
      });
    const data = path.includes("projects")
      ? demoProjects
      : path.includes("commitments")
        ? demoCommitments
        : path.includes("endpoints")
          ? demoEndpoints
          : path.includes("events")
            ? demoEvents
            : [{ id: 1, name: "Felipe" }];
    return route.fulfill({
      json: path.includes("members") ? data : { results: data, next: null },
    });
  });
  await page.goto("/#ekotrack");
  await page.getByRole("button", { name: "Conectar API" }).click();
  await page.getByLabel("Usuario", { exact: true }).fill("felipe");
  await page
    .getByLabel("Contraseña", { exact: true })
    .fill("test-only-password");
  await page.getByRole("button", { name: "Conectar", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  hold = true;
  gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.getByRole("button", { name: "Actualizar", exact: true }).click();
  await expect(
    page.getByRole("status", { name: "Cargando dashboard" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Actualizando…" }),
  ).toBeDisabled();
  fail = true;
  hold = false;
  release();
  await expect(page.getByRole("alert")).toContainText(
    "Servicio temporalmente no disponible.",
  );
  await expect(
    page.getByRole("status", { name: "Cargando dashboard" }),
  ).toBeHidden();
  await expect(
    page.getByRole("button", { name: demoCommitments[0].title, exact: true }),
  ).toBeVisible();
  fail = false;
  await page.getByRole("button", { name: "Actualizar", exact: true }).click();
  await expect(page.getByRole("alert")).toBeHidden();
});

test("chart filters records and respects reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#webhooklab");
  await page
    .locator(".chart-legend")
    .getByRole("button", { name: /Fallidos/ })
    .click();
  await expect(page.locator("#records")).toBeFocused();
  await expect(
    page.locator(".tabs").getByRole("button", { name: "Fallidos" }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("tbody tr")).toHaveCount(
    demoEvents.filter((e) => e.status === "failed").length,
  );
  expect(
    await page
      .locator(".dashboard-content")
      .evaluate((el) => getComputedStyle(el).animationName),
  ).toBe("none");
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <=
        document.documentElement.clientWidth,
    ),
  ).toBe(true);
});

test("dialog traps keyboard focus and restores the trigger", async ({
  page,
}) => {
  await page.goto("/#ekotrack");
  const trigger = page.getByRole("button", {
    name: "Nuevo compromiso",
    exact: true,
  });
  await trigger.click();
  const dialog = page.getByRole("dialog");
  await page.keyboard.press("Shift+Tab");
  await expect(
    dialog.getByRole("button", { name: "Crear", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    dialog.getByRole("button", { name: "Cerrar", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

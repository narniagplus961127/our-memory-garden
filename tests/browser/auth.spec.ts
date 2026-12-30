import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";

test("sign-in opens a protected admin document with a fresh script nonce", async ({
  page,
}) => {
  const env = parseEnv(readFileSync(".env.test", "utf8"));
  if (!env.TEST_ADMIN_EMAIL || !env.TEST_ADMIN_PASSWORD)
    throw new Error("Missing local administrator fixtures.");
  const login = await page.goto("/login");
  expect(await login?.headerValue("content-security-policy")).toBeNull();
  await page.getByLabel("Email address").fill(env.TEST_ADMIN_EMAIL);
  await page
    .getByLabel("Password", { exact: true })
    .fill(env.TEST_ADMIN_PASSWORD);
  const adminDocument = page.waitForResponse(
    (response) =>
      response.request().resourceType() === "document" &&
      new URL(response.url()).pathname === "/admin/pages",
  );
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  const policy = await (
    await adminDocument
  ).headerValue("content-security-policy");
  const nonce = policy?.match(/'nonce-([^']+)'/)?.[1];
  expect(nonce).toBeTruthy();
  expect(policy).toContain("'strict-dynamic'");
  expect(
    policy?.split(";").find((rule) => rule.trim().startsWith("script-src ")),
  ).not.toContain("'unsafe-inline'");
  await expect(
    page.getByRole("searchbox", { name: "Search pages" }),
  ).toBeVisible();
  expect(
    await page
      .locator("script[nonce]")
      .first()
      .evaluate((element) => (element as HTMLScriptElement).nonce),
  ).toBe(nonce);
  const refreshedPolicy = await (
    await page.reload()
  )?.headerValue("content-security-policy");
  expect(refreshedPolicy).toContain("'nonce-");
  expect(refreshedPolicy).not.toBe(policy);
});

test("administrators see sign in and password recovery, with no registration entry", async ({
  page,
}) => {
  await page.goto("/login");
  await expect(
    page.getByRole("heading", { name: "Welcome back" }),
  ).toBeVisible();
  await expect(page.getByLabel("Email address")).toBeVisible();
  await expect(page.getByLabel("Password", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("link", { name: /register|sign up/i }),
  ).toHaveCount(0);
  await page.getByRole("link", { name: "Forgot your password?" }).click();
  await expect(
    page.getByRole("heading", { name: "Reset your password" }),
  ).toBeVisible();
});

test("website navigation keeps custom links and returns with Back and Escape", async ({
  page,
  browser,
}, testInfo) => {
  test.setTimeout(90000);
  const env = parseEnv(readFileSync(".env.test", "utf8"));
  if (!env.NEXT_PUBLIC_APP_URL) throw Error("Missing local app URL");
  const admin = await browser.newContext();
  const headers = { Origin: env.NEXT_PUBLIC_APP_URL };
  await admin.request.post(
    env.NEXT_PUBLIC_APP_URL + "/api/auth/sign-in/email",
    {
      headers,
      data: { email: env.TEST_ADMIN_EMAIL, password: env.TEST_ADMIN_PASSWORD },
    },
  );
  const original = await (
    await admin.request.get(env.NEXT_PUBLIC_APP_URL + "/api/navigation")
  ).json();
  async function setItems(items: unknown[]) {
    const current = await (
      await admin.request.get(env.NEXT_PUBLIC_APP_URL + "/api/navigation")
    ).json();
    expect(
      (
        await admin.request.put(env.NEXT_PUBLIC_APP_URL + "/api/navigation", {
          headers,
          data: { items, version: current.version },
        })
      ).ok(),
    ).toBeTruthy();
  }
  try {
    const events = crypto.randomUUID(),
      anniversaries = crypto.randomUUID();
    await setItems([
      {
        id: crypto.randomUUID(),
        label: "Our adventures",
        parentId: null,
        destination: {
          kind: "external",
          url: "https://example.com/adventures",
        },
      },
      {
        id: events,
        label: "Events",
        parentId: null,
        destination: { kind: "external", url: "https://example.com/events" },
      },
      {
        id: anniversaries,
        label: "Our anniversaries",
        parentId: events,
        destination: {
          kind: "external",
          url: "https://example.com/anniversaries",
        },
      },
      {
        id: crypto.randomUUID(),
        label: "All our memories",
        parentId: anniversaries,
        destination: { kind: "system", page: "garden" },
      },
      {
        id: crypto.randomUUID(),
        label: "Open garden separately",
        parentId: null,
        destination: { kind: "system", page: "garden" },
        openInNewTab: true,
      },
    ]);
    await page.goto("/forgot-password");
    await page.goto("/login");
    await expect(
      page.getByRole("link", { name: "Our garden", exact: true }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "Our Memory Garden", exact: true }),
    ).toHaveAttribute("href", "/");
    const opener = page.getByRole("button", { name: "Open website menu" });
    await opener.click();
    const menu = page.getByRole("dialog", {
      name: "Explore the garden",
      exact: true,
    });
    await expect(
      menu.getByRole("link", { name: "Our adventures", exact: true }),
    ).toHaveAttribute("href", "https://example.com/adventures");
    await page.screenshot({
      path: testInfo.outputPath("website-menu.png"),
      fullPage: true,
    });
    await page.goBack();
    await expect(menu).not.toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
    await expect(opener).toBeFocused();
    await page.goForward();
    await expect(menu).toBeVisible();
    await menu.getByRole("button", { name: "Close menu", exact: true }).click();
    await expect(menu).not.toBeVisible();
    await expect(opener).toBeFocused();
    await expect(page).toHaveURL(/\/login$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/forgot-password$/);
    await page.goForward();
    await expect(page).toHaveURL(/\/login$/);
    await expect(menu).not.toBeVisible();
    await opener.click();
    await page.keyboard.press("Escape");
    await expect(menu).not.toBeVisible();
    await expect(opener).toBeFocused();
    await opener.click();
    const popup = page.waitForEvent("popup");
    await menu
      .getByRole("link", { name: "Open garden separately", exact: true })
      .click();
    const separateGarden = await popup;
    await expect(separateGarden).toHaveURL(/\/garden$/);
    await separateGarden.close();
    await expect(menu).not.toBeVisible();
    await expect(page).toHaveURL(/\/login$/);

    await page.goto("/login?menu-history");
    await opener.click();
    await menu
      .getByRole("button", { name: "Submenu for Events", exact: true })
      .click();
    await menu
      .getByRole("button", {
        name: "Submenu for Our anniversaries",
        exact: true,
      })
      .click();
    await menu
      .getByRole("link", { name: "All our memories", exact: true })
      .click();
    await expect(page).toHaveURL(/\/garden$/);
    await expect(menu).not.toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/\/login\?menu-history$/);
    await expect(menu).not.toBeVisible();

    await page.goto("/garden");
    await opener.click();
    await expect(
      menu.getByRole("button", { name: "Submenu for Events", exact: true }),
    ).toHaveAttribute("aria-expanded", "true");
    await expect(
      menu.getByRole("button", {
        name: "Submenu for Our anniversaries",
        exact: true,
      }),
    ).toHaveAttribute("aria-expanded", "true");
    const current = menu.getByRole("link", {
      name: "All our memories",
      exact: true,
    });
    await expect(current).toHaveAttribute("aria-current", "page");
    await expect(current).toBeInViewport();
    const hydrationWarnings: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error" && /hydrat/i.test(message.text()))
        hydrationWarnings.push(message.text().split("\n")[0]);
    });
    await page.reload();
    await expect(menu).toBeVisible();
    await expect(current).toBeInViewport();
    await page.goBack();
    await expect(page).toHaveURL(/\/garden$/);
    await expect(menu).not.toBeVisible();
    await page.goForward();
    await expect(menu).toBeVisible();
    await menu
      .getByRole("button", { name: "Submenu for Events", exact: true })
      .click();
    await expect(current).not.toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/\/garden$/);
    await expect(menu).not.toBeVisible();
    await opener.click();
    await expect(current).toBeVisible();
    await expect(current).toBeInViewport();
    await menu.getByRole("button", { name: "Close menu", exact: true }).click();
    await expect(menu).not.toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Our Sweet Memories", exact: true }),
    ).toBeVisible();
    expect(hydrationWarnings).toEqual([]);
    await setItems([]);
    await page.reload();
    await opener.click();
    const navigation = menu.getByRole("navigation", {
      name: "Main navigation",
    });
    await expect(navigation.getByRole("link")).toHaveCount(1);
    await expect(
      navigation.getByRole("link", { name: "Admin Sign In" }),
    ).toHaveAttribute("href", "/login");
  } finally {
    await setItems(original.items);
    await admin.close();
  }
});

test("authentication forms stay inactive without JavaScript and have a private native submission", async ({
  browser,
  isMobile,
  baseURL,
}) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: isMobile
      ? { width: 390, height: 844 }
      : { width: 1280, height: 800 },
  });
  const page = await context.newPage();
  try {
    for (const [path, field, endpoint] of [
      ["/login", "Password", "sign-in/email"],
      ["/forgot-password", "Email address", "request-password-reset"],
      ["/reset-password?token=dummy-check", "New password", "reset-password"],
    ]) {
      await page.goto(baseURL + path);
      await expect(page.getByLabel(field, { exact: true })).toBeDisabled();
      await expect(page.locator(".auth-main form")).toHaveAttribute(
        "method",
        "post",
      );
      await expect(page.locator(".auth-main form")).toHaveAttribute(
        "action",
        "/api/auth/" + endpoint,
      );
      await expect(
        page.getByText("Enable JavaScript to use this form.", { exact: true }),
      ).toBeVisible();
    }
  } finally {
    await context.close();
  }
});

test("authentication waits for client initialization before accepting credentials", async ({
  page,
}) => {
  let releaseScripts = () => {};
  const scriptsReady = new Promise<void>((resolve) => {
    releaseScripts = resolve;
  });
  await page.route("**/_next/static/chunks/**", async (route) => {
    await scriptsReady;
    await route.continue();
  });
  try {
    await page.goto("/login", { waitUntil: "commit" });
    await expect(page.getByLabel("Email address")).toBeDisabled();
    await expect(page.getByLabel("Password", { exact: true })).toBeDisabled();
    await expect(
      page.getByRole("button", { name: "Sign in", exact: true }),
    ).toBeDisabled();
  } finally {
    releaseScripts();
    await page.unrouteAll({ behavior: "wait" });
  }
  await expect(page.getByLabel("Email address")).toBeEnabled();
  await page.route("**/api/auth/sign-in/email", (route) =>
    route.fulfill({
      status: 401,
      json: { message: "This test sign-in was denied." },
    }),
  );
  await page
    .getByLabel("Email address")
    .fill("readiness-check@example.invalid");
  await page
    .getByLabel("Password", { exact: true })
    .fill("dummy-readiness-check-only");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.locator(".auth-main [role=alert]")).toHaveText(
    "This test sign-in was denied.",
  );
  await expect(page).toHaveURL(/\/login$/);
});

test("signed-in gardeners return from the public website to their dashboard", async ({
  page,
}) => {
  const {
    NEXT_PUBLIC_APP_URL: origin,
    TEST_ADMIN_EMAIL: email,
    TEST_ADMIN_PASSWORD: password,
  } = parseEnv(readFileSync(".env.test", "utf8"));
  if (!origin || !email || !password)
    throw new Error("Configure the local auth fixture first.");
  const signedIn = await page.request.post("/api/auth/sign-in/email", {
    headers: { Origin: origin },
    data: { email, password },
  });
  expect(signedIn.status()).toBe(200);
  await page.goto("/admin");
  const openedWebsite = page.waitForEvent("popup");
  await page
    .getByRole("link", {
      name: "Our Memory Garden (opens in a new tab)",
      exact: true,
    })
    .click();
  const website = await openedWebsite;
  await expect(website).toHaveURL("/");
  await website
    .getByRole("button", { name: "Garden tools", exact: true })
    .click();
  const openedDashboard = website.waitForEvent("popup");
  await website
    .getByRole("link", { name: "Garden dashboard", exact: true })
    .click();
  const dashboard = await openedDashboard;
  await expect(website).toHaveURL("/");
  await website.close();
  await expect(dashboard).toHaveURL(/\/admin$/);
  await expect(page).toHaveURL(/\/admin$/);
  await expect(
    dashboard.getByRole("heading", { name: "Hello, gardeners", exact: true }),
  ).toBeVisible();
  await dashboard.close();
  await page.goto("/login");
  await expect(page).toHaveURL(/\/admin$/);
  await expect(
    page.getByRole("heading", { name: "Hello, gardeners", exact: true }),
  ).toBeVisible();
});

test("anonymous visitors have no garden tools and admin navigation asks for sign in", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "Garden tools", exact: true }),
  ).toHaveCount(0);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login$/);
  await expect(
    page.getByRole("heading", { name: "Welcome back", exact: true }),
  ).toBeVisible();
});

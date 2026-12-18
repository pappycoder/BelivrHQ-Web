import { expect, type Page } from "@playwright/test";

/** Exercise the same keyboard-accessible glass dropdown customers use. */
export async function selectSubscriptionOption(
  page: Page,
  label: string,
  value: string,
) {
  await page.bringToFront();
  await page.getByRole("combobox", { name: label, exact: true }).click();
  const name =
    value === "annual"
      ? "Yearly · save 5%"
      : value === "monthly"
        ? "Monthly"
        : value;
  const option = page.getByRole("option", { name, exact: true });
  await expect(option).toBeVisible();
  const box = await option.boundingBox();
  expect(box).not.toBeNull();
  const point = { x: box!.x + box!.width / 2, y: box!.y + box!.height / 2 };
  const isWebKit = await page.evaluate(
    () => /AppleWebKit/.test(navigator.userAgent) && !/Chrom(e|ium)\//.test(navigator.userAgent),
  );
  if (isWebKit) {
    // Send a real pointer event without WebKit's stalled RAF wait over the
    // blurred glass popper. The combobox text assertion confirms selection.
    await page.mouse.click(point.x, point.y);
  } else {
    await option.click();
  }
  await expect(
    page.getByRole("combobox", { name: label, exact: true }),
  ).toHaveText(name);
}

export async function expectSubscriptionOptions(
  page: Page,
  label: string,
  values: string[],
) {
  await page.bringToFront();
  await page.getByRole("combobox", { name: label, exact: true }).click();
  await expect(page.getByRole("option")).toHaveText(values);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("listbox")).toHaveCount(0);
}

/** Follow the visible plan and billing steps before exercising payment actions. */
export async function openSubscriptionReview(page: Page) {
  const ready = page.locator('#plan-comparison, [data-registration-checkout], [aria-label="Current subscription"], [role="alert"]:has(h3)')
    .or(page.getByRole("heading", { name: "Contact your administrator", exact: true }))
    .or(page.getByText("Access denied", { exact: true })).first();
  await Promise.race([ready.waitFor({ state: "visible" }), page.waitForURL(url => url.pathname !== "/subscription")]);
  if (new URL(page.url()).pathname !== "/subscription") return;
  const flow = page.locator("#plan-comparison");
  if (!(await flow.count())) return;
  const review = flow.getByRole("button", {
    name: "Review and pay",
    exact: true,
  });
  if ((await review.getAttribute("aria-expanded")) === "true") return;
  if (await review.isDisabled()) {
    const plans = flow.getByRole("button", {
      name: "Choose a plan",
      exact: true,
    });
    if ((await plans.getAttribute("aria-expanded")) !== "true")
      await plans.click();
    await flow
      .getByRole("button", { name: /^Choose [A-Z]/ })
      .first()
      .click();
    await flow
      .getByRole("button", { name: "Review payment", exact: true })
      .click();
  } else await review.click();
}

/** Edit billing through its section and return to the payment review. */
export async function editSubscriptionBilling(
  page: Page,
  label: string,
  value: string,
) {
  const section = page.getByRole("button", {
    name: "Billing options",
    exact: true,
  });
  await section.waitFor({ state: "visible" });
  if (await section.count()) {
    if (await section.isDisabled()) await openSubscriptionReview(page);
    if ((await section.getAttribute("aria-expanded")) !== "true")
      await section.click();
  }
  await selectSubscriptionOption(page, label, value);
  const review = page.getByRole("button", {
    name: "Review payment",
    exact: true,
  });
  if (await review.isVisible()) await review.click();
}

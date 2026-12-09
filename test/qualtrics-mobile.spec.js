const fs = require("fs");
const path = require("path");
const { test, expect } = require("@playwright/test");

const ROOT = path.resolve(__dirname, "..");
const ORIGIN = "https://kelvinlim.github.io/Symmetry-Span/";
const ARTIFACTS = "/opt/cursor/artifacts";

async function serveAssets(page) {
  await page.route(ORIGIN + "**", async (route) => {
    const url = route.request().url().split("?")[0];
    const rel = decodeURIComponent(url.slice(ORIGIN.length));
    const file = path.normalize(path.join(ROOT, rel));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      await route.abort();
      return;
    }
    await route.fulfill({ path: file });
  });
}

function watchErrors(page) {
  const errors = [];
  page.on("pageerror", (err) => errors.push(String(err && err.stack ? err.stack : err)));
  return errors;
}

async function shot(page, name) {
  fs.mkdirSync(ARTIFACTS, { recursive: true });
  await page.screenshot({ path: path.join(ARTIFACTS, name), fullPage: false });
}

async function pastFullscreen(page, readyText) {
  const button = page.locator("#jspsych-fullscreen-btn");
  try {
    await button.waitFor({ state: "visible", timeout: 4000 });
    await button.tap();
  } catch (err) {
    // iPhone skips fullscreen. The trial still waits out delay_after.
  }
  await expect(page.getByText(readyText).first()).toBeVisible({ timeout: 15000 });
}

async function tapInstruction(page, times) {
  for (let i = 0; i < times; i++) {
    const button = page.locator("#jspsych-instructions-next");
    await button.waitFor({ state: "visible" });
    // A double-tap onto a control that just replaced the previous one is ignored.
    await page.waitForTimeout(450);
    await button.tap();
  }
}

async function tapCell(page, label) {
  const cells = page.locator(".jspsych-btn-grid");
  const count = await cells.count();
  for (let i = 0; i < count; i++) {
    const text = (await cells.nth(i).innerText()).trim();
    if (text === label) {
      await cells.nth(i).tap();
      return;
    }
  }
  throw new Error("No grid cell with text " + JSON.stringify(label));
}

test("grid trails loads, responds on pointerdown, and saves decoder JSON", async ({ page }, testInfo) => {
  const errors = watchErrors(page);
  await serveAssets(page);
  await page.goto("/test/mock-qualtrics.html?task=trails");
  await pastFullscreen(page, "Grid Trails");
  await tapInstruction(page, 4);
  await expect(page.getByText("GO!")).toBeVisible();
  await shot(page, "trails-grid-" + testInfo.project.name + ".png");

  const probe = await page.evaluate(() => {
    const cells = Array.from(document.querySelectorAll(".jspsych-btn-grid"));
    const cell = cells.find((node) => node.textContent.trim() === "1");
    if (!cell) return { missing: true };
    const touchAction = getComputedStyle(cell).touchAction;
    const before = cell.className;
    const tClick = performance.now();
    const pointer = (type, x, y, id) => new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      pointerId: id || 1,
      pointerType: "touch",
      isPrimary: true,
      button: 0,
      clientX: x,
      clientY: y
    });
    cell.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, clientX: 40, clientY: 40 }));
    const afterClick = cell.className;
    const clickMs = performance.now() - tClick;
    const other = cells.find((node) => node !== cell);
    other.dispatchEvent(pointer("pointerdown", 80, 80, 2));
    other.dispatchEvent(pointer("pointermove", 140, 80, 2));
    other.dispatchEvent(pointer("pointerup", 140, 80, 2));
    const afterSlide = other.className;
    const message = document.getElementById("message-box").textContent;
    const tPointer = performance.now();
    cell.dispatchEvent(pointer("pointerdown", 40, 40, 1));
    const afterDown = cell.className;
    cell.dispatchEvent(pointer("pointerup", 42, 41, 1));
    const afterPointer = cell.className;
    return {
      touchAction: touchAction,
      before: before,
      afterClick: afterClick,
      afterSlide: afterSlide,
      message: message,
      afterDown: afterDown,
      afterPointer: afterPointer,
      clickMs: clickMs,
      pointerMs: performance.now() - tPointer
    };
  });

  expect(probe.missing).toBeFalsy();
  expect(probe.touchAction).toBe("none");
  expect(probe.afterClick).not.toContain("responded");
  expect(probe.afterSlide).not.toContain("responded");
  expect(probe.message).toBe("");
  expect(probe.afterDown).not.toContain("responded");
  expect(probe.afterPointer).toContain("responded");
  expect(probe.pointerMs).toBeLessThan(50);

  const viewport = await page.evaluate(() => {
    const meta = document.querySelector('meta[name="viewport"]');
    return meta ? meta.getAttribute("content") : "";
  });
  expect(viewport).toContain("width=device-width");
  expect(viewport).toContain("viewport-fit=cover");

  const ajax = await page.evaluate(() => window.__ajaxCalls);
  expect(ajax.length).toBeGreaterThan(0);
  expect(ajax[0].cache).toBe(true);
  expect(ajax[0].dataType).toBe("script");
  expect(ajax[0].url).not.toContain("_=");
  expect(ajax[0].url).toContain("dist/grid-trails.bundle.js");

  for (let n = 2; n <= 16; n++) await tapCell(page, String(n));
  await expect(page.getByText("You took")).toBeVisible();
  await page.waitForTimeout(450);
  await page.locator("#jspsych-instructions-next").tap();

  await tapInstruction(page, 4);
  await expect(page.getByText("GO!")).toBeVisible();
  const orderB = [];
  for (let i = 0; i < 8; i++) {
    orderB.push(String(i + 1), String.fromCharCode(65 + i));
  }
  for (const label of orderB) await tapCell(page, label);
  await expect(page.getByText("You took")).toBeVisible();
  await page.waitForTimeout(450);
  await page.locator("#jspsych-instructions-next").tap();

  await page.waitForFunction(() => window.__nextClicked === true, null, { timeout: 15000 });
  const embedded = await page.evaluate(() => window.__embedded);
  expect(embedded.task_save_error).toBeUndefined();
  expect(embedded.TrailsAB_overflow).toBe("0");
  expect(Number(embedded.TrailsAB_bytes)).toBeLessThanOrEqual(20000);
  const trials = JSON.parse(embedded.TrailsAB);
  expect(trials.map((trial) => trial.trial_type)).toEqual(["trails", "trails"]);
  expect(trials.map((trial) => trial.trailsType)).toEqual(["A", "B"]);
  expect(typeof trials[0].time_elapsed).toBe("number");
  expect(typeof trials[1].time_elapsed).toBe("number");
  expect(trials[0].rt_event).toBe("pointerdown");
  expect(trials[0].rt_clock).toBe("performance.now");
  expect(trials[0].timeRT.length).toBe(16);
  expect(trials[1].timeRT.length).toBe(16);
  expect(embedded.GridA_secs).toBe(String(trials[0].time_elapsed / 1000));
  expect(embedded.GridB_secs).toBe(String(trials[1].time_elapsed / 1000));
  expect(JSON.parse(embedded.rt).length).toBe(2);
  expect(embedded.rt_semantics).toContain("pointerdown");
  expect(embedded.rt_semantics).toContain("time_elapsed");
  expect(errors, errors.join("\n")).toEqual([]);
});

test("spatial span short run saves recall trials the decoder can read", async ({ page }, testInfo) => {
  const errors = watchErrors(page);
  await serveAssets(page);
  await page.goto("/test/mock-qualtrics.html?task=spatial&short=1");
  await pastFullscreen(page, "skip instructions");
  await page.getByText("skip instructions").tap();
  await expect(page.getByText("main trials")).toBeVisible();
  await page.waitForTimeout(450);
  await page.locator("#jspsych-instructions-next").tap();

  const sequence = [];
  for (let i = 0; i < 3; i++) {
    const red = page.locator(".redBox");
    await red.waitFor({ state: "visible", timeout: 8000 });
    const index = await red.evaluate((el) => {
      const parent = el.parentElement;
      const row = Math.round(parseFloat(parent.style.top) / 67);
      const col = Math.round(parseFloat(parent.style.left) / 67);
      return row * 4 + col;
    });
    sequence.push(index);
    await red.waitFor({ state: "detached", timeout: 8000 });
  }

  await expect(page.getByText("RECALL")).toBeVisible({ timeout: 8000 });
  await shot(page, "spatial-recall-" + testInfo.project.name + ".png");
  for (const index of sequence) {
    await page.locator('.jspsych-btn-grid[data-choice="' + index + '"]').tap();
  }
  await page.locator("#jspsych-html-button-response-button").tap();
  await expect(page.getByText("out of")).toBeVisible();
  await page.waitForTimeout(450);
  await page.locator("#jspsych-instructions-next").tap();
  await page.waitForFunction(() => window.__nextClicked === true, null, { timeout: 15000 });

  const embedded = await page.evaluate(() => window.__embedded);
  expect(embedded.task_save_error).toBeUndefined();
  expect(embedded.SpatialSpan_overflow).toBe("0");
  expect(Number(embedded.SpatialSpan_bytes)).toBeLessThanOrEqual(20000);
  const trials = JSON.parse(embedded.SpatialSpan);
  expect(trials.length).toBe(1);
  expect(trials[0].trial_type).toBe("spatial-span-recall");
  expect(trials[0].set_size).toBe(3);
  expect(trials[0].accuracy).toBe(3);
  expect(trials[0].rt_event).toBe("pointerdown");
  expect(trials[0].rt_clock).toBe("performance.now");
  expect(embedded.data).toBe(embedded.SpatialSpan);
  expect(embedded.SpatialSpan3_perc_accuracy).toBe("1");
  expect(embedded.SpatialSpan4_perc_accuracy).toBe("");
  expect(embedded.SpatialSpan5_perc_accuracy).toBe("");
  expect(embedded.rt_semantics).toContain("performance.now");
  const ajax = await page.evaluate(() => window.__ajaxCalls);
  expect(ajax[0].url).toContain("dist/symmetry-span.bundle.js");
  expect(ajax[0].cache).toBe(true);
  expect(ajax[0].url).not.toContain("_=");
  expect(errors, errors.join("\n")).toEqual([]);
});

test("a failed script load shows the fallback and restores Next", async ({ page }, testInfo) => {
  const errors = watchErrors(page);
  await serveAssets(page);
  await page.route(ORIGIN + "dist/**", async () => {
    await new Promise(() => {});
  });
  await page.goto("/test/mock-qualtrics.html?task=trails&timeout=1500");
  const fallback = page.locator("#task-load-fallback");
  await expect(fallback).toBeVisible({ timeout: 8000 });
  await expect(fallback).toContainText("could not be loaded");
  await expect(fallback).toContainText("Next");
  await expect(page.locator("#NextButton")).toBeVisible();
  await expect(page.locator("#display_stage")).toHaveCount(0);
  const hidden = await page.evaluate(() => window.__nextHidden);
  expect(hidden).toBe(false);
  await shot(page, "load-fallback-" + testInfo.project.name + ".png");
  expect(errors, errors.join("\n")).toEqual([]);
});

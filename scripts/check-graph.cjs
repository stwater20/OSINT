// Run with Playwright and Chromium available. All tests use a temporary browser context.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const path = require("node:path");

async function check(browser) {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 930 },
  });
  const base = pathToFileURL(path.resolve(__dirname, "../index.html")).href;
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(5000);
  await page.goto(base + "?private=1#q=ICANN&tool=ref15");
  const count = () => page.locator(".visit:not(.proposed)").count();
  const add = async (name) => {
    await page.click("#addTool");
    await page.fill("#lookupTool", name);
    await page.locator(".matchTool").first().click();
  };
  await page.locator(".proposed").first().click();
  assert.equal(await page.innerText("#detail h2"), "ICANN Lookup");
  await add("Google Lens");
  await page.click("#library");
  await page.fill("#saveWalk input", "Private title");
  await page.click("#saveWalk button");
  await page.click("#closeDialog");
  await page.click("#shareWalk");
  const link = new URL(await page.inputValue("#shareURL"));
  assert.equal(link.search, "");
  assert.deepEqual(
    [...new URLSearchParams(link.hash.slice(1)).keys()],
    ["tool", "walk", "at"],
  );
  const download = page.waitForEvent("download");
  await page.click("#reportWalk");
  const notes = await require("node:fs/promises").readFile(
    await (await download).path(),
    "utf8",
  );
  assert(notes.includes("自行加入") && notes.includes(link.href));
  await page.click("#closeDialog");
  await page.goto(link.href);
  assert.equal(await count(), 3);
  assert.match(await page.innerText(".current"), /自行加入/);
  await page.click("#expand");
  await page.locator(".visit").first().click();
  await add("TWNIC Whois");
  await page.click("#suggest");
  assert.equal(await page.locator(".proposed").count(), 0);
  await page.click("#fit");
  await page.keyboard.press("Escape");
  await page.waitForSelector("#canvasDialog", { state: "hidden" });
  await page.reload();
  assert.equal(await count(), 4);
  for (const width of [320, 390, 520, 768, 965, 1024, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await page.waitForTimeout(200);
    const ok = await page.evaluate(() => {
      const area = document.querySelector("#viewport").getBoundingClientRect();
      const cards = [...document.querySelectorAll(".visit")].map((el) =>
        el.getBoundingClientRect(),
      );
      const current = document
        .querySelector(".visit.current")
        .getBoundingClientRect();
      return (
        document.documentElement.scrollWidth <= innerWidth &&
        current.left >= area.left - 1 &&
        current.right <= area.right + 1 &&
        cards.every((a, i) =>
          cards
            .slice(i + 1)
            .every(
              (b) =>
                a.bottom <= b.top ||
                b.bottom <= a.top ||
                a.left >= b.right ||
                b.left >= a.right,
            ),
        )
      );
    });
    assert(ok, "graph layout " + width);
  }
  await page.locator(".visit").nth(1).click();
  await page.click("#prune");
  await page.click("#applyPrune");
  assert.equal(await count(), 2);
  await page.reload();
  assert.equal(await count(), 2);
  await page.click("#library");
  await page.click("#savedWalks a");
  await page.waitForURL(link.href);
  assert.equal(await page.innerText("#detail h2"), "Google Lens");
  assert.equal(await count(), 3);
  assert.deepEqual(errors, []);
  console.log("Graph navigation, layout, pruning, storage and export passed");
}
(async () => {
  const browser = await chromium.launch();
  try {
    await check(browser);
  } finally {
    await browser.close();
  }
})();

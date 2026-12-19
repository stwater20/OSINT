// Run with Playwright. Set SITE to check the published version.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { resolve } = require("node:path");

async function test(browser) {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const base =
    process.env.SITE || pathToFileURL(resolve(__dirname, "..") + "/").href;
  const tw = base + "taiwan.html";
  const errors = [];
  const google = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(8000);
  await p.context().route("https://www.google.com/**", async (r) => {
    google.push(new URL(r.request().url()).searchParams.get("q"));
    await r.fulfill({ body: "test" });
  });
  await p.goto(tw + "#tutorials");
  const fit = async () =>
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      p.url(),
    );
  await fit();
  const lessons = await p
    .locator("#tutorials .lesson")
    .evaluateAll((items) => items.map((a) => a.href));
  assert.equal(new Set(lessons).size, 14);
  assert.equal(await p.locator("#tutorials .questionLinks a").count(), 32);
  const visible = p.locator("#list article:not([hidden])");
  assert.equal(await visible.count(), 125);
  if (process.env.SCREENSHOTS) {
    await p.screenshot({ path: "/tmp/twlessons-mobile.png" });
    await p.setViewportSize({ width: 1190, height: 800 });
    await p.locator("#tutorials").scrollIntoViewIfNeeded();
    await p.evaluate(() =>
      document.querySelector("#tutorials").scrollIntoView(),
    );
    await p.waitForTimeout(400);
    await p.screenshot({ path: "/tmp/twlessons.png" });
  }
  for (const [query, id, guide] of [
    ["立委怎麼投票", "lyvote", 9],
    ["公報", "gazette"],
    ["政府公報", "historicalgaz"],
    ["立法院公報", "bill"],
    ["選舉公報", "manifesto", 14],
    ["質詢影片", "ivod", 10],
    ["預算凍結", "lybudget", 11],
    ["法案三讀", "lyproposal", 12],
    ["政府花了多少錢", "finaltw", 13],
    ["查以前的政見", "manifesto", 14],
    ["新聞稿改過嗎", "wa", 15],
    ["統計圖表來源", "statportal", 16],
    ["政府補助團體", "grant", 17],
    ["附近的開發案", "eia", 18],
    ["平均薪資", "occupation", 19],
    ["政治獻金", "donations", 20],
  ]) {
    await p.fill("#query", query);
    assert.equal(await visible.first().getAttribute("data-id"), id, query);
    if (guide)
      assert.equal(
        await p.getAttribute("#searchHelp a", "href"),
        "guides/" + guide + ".html",
        query,
      );
  }
  await p.setViewportSize({ width: 390, height: 844 });
  for (const url of lessons) {
    await p.goto(url);
    const checks = p.locator("[data-progress]");
    const count = await checks.count();
    assert(count >= 2);
    await fit();
    if (url.endsWith("/9.html")) {
      await checks.first().check();
      await p.reload();
      assert(await checks.first().isChecked());
      assert.match(await p.innerText("#stepCount"), /1 \//);
    }
    await p.click(".lessonBar a");
    await p.waitForSelector(".visit:not(.proposed)");
    assert.equal(await p.locator(".visit:not(.proposed)").count(), count, url);
    await fit();
  }
  for (const [i, name] of ["index", "taiwan"].entries()) {
    await p.goto(base + name + ".html");
    for (const width of [393, 430, 600, 760, 1024]) {
      await p.setViewportSize({ width, height: 844 });
      // Crossing the compact breakpoint replaces the nodes on a media-query change.
      // Read live nodes together after layout, not handles from the preceding frame.
      const glyphs = await p.evaluate(async () => {
        await new Promise((done) =>
          requestAnimationFrame(() => requestAnimationFrame(done)),
        );
        return Array.from(document.querySelectorAll("#world .mapIcon")).filter(
          (n) =>
            n.offsetWidth &&
            n.querySelector("svg")?.getBoundingClientRect().width > 0,
        ).length;
      });
      assert.equal(glyphs, 6, name + " glyphs at " + width);
    }
    const query = "sectools.tw";
    await p.goto(base + name + ".html#q=" + query);
    const buttons = p.locator("#empty button");
    assert.equal(await buttons.count(), i + 1);
    assert.equal(google.length, i);
    const popup = p.waitForEvent("popup");
    await buttons.nth(i).click();
    await (await popup).close();
    assert.equal(google.at(-1), (i ? "site:gov.tw " : "") + query);
    await p.fill("#query", "衛星");
    assert.equal(await buttons.count(), 0);
  }
  assert.deepEqual(errors, []);
  console.log(
    "Taiwan catalog, 16 questions, 14 guide paths, progress and Google opt-in passed",
  );
}
(async () => {
  const browser = await chromium.launch();
  try {
    await test(browser);
  } finally {
    await browser.close();
  }
})();

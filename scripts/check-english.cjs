const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url"),
  path = require("node:path");
const base =
  process.env.SITE || pathToFileURL(path.resolve(__dirname, "..") + "/").href;
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage();
    p.setDefaultTimeout(6000);
    const errors = [];
    p.on("pageerror", (e) => {
      console.log(e.stack);
      errors.push(e.message);
    });
    p.on("requestfailed", (r) => {
      if (!r.failure().errorText.includes("ABORTED")) errors.push(r.url());
    });
    const go = (name) => p.goto(base + "en/" + name + ".html");
    const shot = async (name) => {
      if (process.env.SCREENSHOTS)
        await p.screenshot({ path: "/tmp/en" + name + ".png" });
    };
    for (const name of [
      "index",
      "taiwan",
      "charts",
      "learn",
      "ai",
      "desk",
      "cases",
      "license",
      "contribute",
      "framework",
      "guides/9",
      "topics/save-sources",
      "tools/judgment",
    ]) {
      await go(name);
      for (const w of [320, 390, 768, 851, 960, 1024, 1210, 1440]) {
        await p.setViewportSize({ width: w, height: 876 });
        const ok = await p.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth + 1 &&
            document.querySelector("header .end").getBoundingClientRect()
              .right <=
              innerWidth + 1,
        );
        if (!ok) errors.push(name + " " + w);
        if (
          ["index", "charts", "tools/judgment", "ai"].includes(name) &&
          [390, 1210].includes(w)
        )
          await shot(name.replace("/", "") + w);
      }
    }
    console.log("Layout", errors);
    await go("index");
    if (!process.env.SITE) {
      const checked = await p.evaluate(() => {
        for (const r of sources) {
          selected = null;
          show(r);
          if (
            detail.querySelector("h2").textContent !== r.name ||
            /undefined/.test(detail.innerText)
          )
            throw Error(r.id);
        }
        return sources.length;
      });
      console.log(checked, "tool panels opened");
      await go("index");
      await p.reload();
    }
    assert.equal(await p.locator("article:not([hidden])").count(), 745);
    for (const [query, id] of [
      ["reverse image search", "lens"],
      ["taiwan court", "judgment"],
      ["pdf to excel", "tabula"],
      ["hearing video", "ivod"],
      ["roll call", "lyvote"],
      ["old website", "wayback"],
    ]) {
      await p.fill("#query", query);
      assert.equal(
        await p
          .locator("article:not([hidden])")
          .first()
          .getAttribute("data-id"),
        id,
        query,
      );
    }
    await p.locator("article:not([hidden]) .info").first().click();
    await p.locator(".proposed").first().click();
    await p.click("#language");
    assert.equal(await p.locator(".visit:not(.proposed)").count(), 2);
    await go("guides/9");
    await p.click(".lessonBar a");
    assert.equal(await p.locator(".visit:not(.proposed)").count(), 4);
    await go("taiwan");
    assert.equal(await p.locator("article:not([hidden])").count(), 125);
    await go("charts");
    await p.selectOption("#until", "2025");
    await p.selectOption("#region", "Taiwan");
    await p.click("[data-unit=count]");
    assert.match(await p.innerText("#takeaway"), /23,299,132/);
    await go("ai");
    await p.click("#sample");
    assert.match(await p.inputValue("#promptText"), /library/i);
    await go("cases");
    await p.locator(".puzzle:visible button").first().click();
    await go("desk");
    await p.fill("#note [name=title]", "English test");
    await p.fill("#note [name=url]", "https://example.com/");
    await p.fill("#note [name=body]", "A note");
    await p.click("#submitNote");
    assert.match(await p.innerText("#timeline"), /English test/);
    await p.click("#language");
    assert.match(await p.innerText("#timeline"), /English test/);
    assert.deepEqual(errors, []);
    console.log(
      "English navigation, search, graph, notes, charts and prompts passed",
    );
  } finally {
    await browser.close();
  }
})();

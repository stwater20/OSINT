const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url"),
  path = require("node:path");
const base =
  process.env.SITE || pathToFileURL(path.resolve(__dirname, "..") + "/").href;
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({ viewport: { width: 1250, height: 920 } });
    p.setDefaultTimeout(6000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    async function screen(name) {
      if (process.env.SCREENSHOTS)
        await p.screenshot({ path: "/tmp/" + name + ".png" });
    }
    await p.goto(base + "charts.html");
    await p.waitForSelector("#trend polyline");
    await p.selectOption("#until", "2025");
    await screen("newchart");
    await p.click("[data-unit=change]");
    assert.match(await p.innerText("#takeaway"), /243,750/);
    await p.selectOption("#region", "全台");
    await p.selectOption("#against", "不比較");
    await p.click("[data-unit=count]");
    assert.match(await p.innerText("#takeaway"), /23,299,132/);
    await p.focus("#trend");
    await p.keyboard.press("ArrowLeft");
    assert.match(await p.innerText("#readout"), /23,400,220/);
    await p.selectOption("#since", "2023");
    await p.selectOption("#until", "2021");
    assert.equal(await p.inputValue("#since"), "2020");
    await p.click("#moreRanks");
    assert.equal(await p.locator("#ranks button:visible").count(), 22);
    await p.click('[data-city="嘉義市"]');
    assert.equal(await p.inputValue("#region"), "嘉義市");
    const dl = p.waitForEvent("download");
    await p.click("#saveStats");
    const csv = await require("node:fs/promises").readFile(
      await (await dl).path(),
      "utf8",
    );
    assert.equal(csv.split("\r\n").length, 24);
    assert(csv.includes("全台,23561236,23375314"));
    await p.goto(base + "index.html");
    await screen("newindex");
    await p.locator("article:visible .howLink").first().click();
    assert(await p.isVisible("#detail .primary"));
    await screen("newdetail");
    for (const name of [
      "charts",
      "index",
      "taiwan",
      "ai",
      "desk",
      "learn",
      "framework",
      "cases",
      "tools/judgment",
    ]) {
      await p.goto(base + name + ".html");
      assert.equal(await p.innerText(".coffee"), "小額贊助");
      for (const w of [320, 390, 768, 851, 960, 1024, 1200]) {
        await p.setViewportSize({ width: w, height: 870 });
        const ok = await p.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth + 1 &&
            document.querySelector("header .end").getBoundingClientRect()
              .right <=
              innerWidth + 1,
        );
        if (!ok) errors.push([name, w]);
        if (w === 390 && ["charts", "index", "taiwan"].includes(name))
          await screen("mob" + name);
      }
    }
    console.log("Issues", errors);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();

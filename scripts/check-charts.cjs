const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url"),
  path = require("node:path"),
  fs = require("node:fs/promises");
const base =
  process.env.SITE || pathToFileURL(path.resolve(__dirname, "..") + "/").href;
const { months } = require("../population.json");
const dates = Object.keys(months),
  latest = dates.at(-1),
  row = months[latest];
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage(),
      errors = [];
    p.on("pageerror", (e) => errors.push(e.stack));
    p.setDefaultTimeout(8000);
    for (const prefix of ["", "en/"]) {
      await p.goto(base + prefix + "charts.html");
      await p.waitForSelector("#pulsePlot polyline");
      const count = async (sel) => p.locator(sel).count();
      const snap = async (name) => {
        if (process.env.SCREENSHOTS)
          await p.screenshot({
            path: "/tmp/graphs" + (prefix ? "en" : "zh") + name + ".png",
          });
      };
      for (const width of [320, 375, 390, 551, 720, 768, 981, 1024, 1380]) {
        await p.setViewportSize({ width, height: 920 });
        await p.evaluate(
          () =>
            new Promise((r) =>
              requestAnimationFrame(() => requestAnimationFrame(r)),
            ),
        );
        assert(
          await p.evaluate(() =>
            [...document.querySelectorAll(".statCards strong")].every(
              (el) =>
                el.getBoundingClientRect().height <=
                  parseFloat(getComputedStyle(el).lineHeight) + 1 &&
                el.scrollWidth <= el.clientWidth + 1,
            ),
          ),
          prefix + " card widths " + width,
        );
        if (width === 390 || width === 320) await snap(width);
        assert.equal(
          await p.evaluate(() => document.documentElement.scrollWidth),
          width,
          prefix + " " + width,
        );
      }
      assert.equal(await count("[data-stat]"), 6);
      for (const key of [
        "births",
        "change",
        "marriage",
        "size",
        "total",
        "age",
      ]) {
        await p.click('[data-stat="' + key + '"]');
        assert.equal(
          await count("#pulsePlot polyline"),
          ["size", "total"].includes(key) ? 1 : 2,
        );
        assert.equal(await p.inputValue("#monthPick"), latest);
        assert.doesNotMatch(
          await p.innerText("#detailPlot"),
          /NaN|undefined|Infinity/,
        );
      }
      assert.equal(await count(".ageBar i"), 3);
      await p.click('[data-range="12"]');
      assert.equal(await count("#monthPick option"), 12);
      await p.focus("#pulsePlot");
      await p.keyboard.press("ArrowLeft");
      assert.equal(await p.inputValue("#monthPick"), dates.at(-2));
      await p.click('[data-range="0"]');
      assert.equal(await count("#monthPick option"), dates.length);
      await p.selectOption("#monthPick", "2020-12");
      assert.match(await p.innerText("#pulseKeys"), /2020-12/);
      await p.locator("#detailPlot").scrollIntoViewIfNeeded();
      await snap("age");
      const event = p.waitForEvent("download");
      await p.click("#saveMonthly");
      const content = await fs.readFile(await (await event).path(), "utf8");
      const rows = content.split("\r\n");
      assert.equal(rows.length, dates.length + 1);
      assert.deepEqual(rows.at(-1).split(",").slice(0, 4), [
        latest,
        ...[row.population[0], row.births, row.deaths].map(String),
      ]);
      await p.selectOption("#interval", "month");
      await p.selectOption("#region", prefix ? "Taiwan" : "全台");
      await p.click("[data-unit=count]");
      assert.equal(await p.inputValue("#until"), latest);
      assert.equal(await p.inputValue("#since"), dates.at(-13));
      assert(
        (await p.innerText("#takeaway")).includes(
          row.population[0].toLocaleString("en-US"),
        ),
      );
      await p.selectOption("#until", "2018-01");
      assert.equal(await p.inputValue("#since"), "2017-12");
      await p.click("#moreRanks");
      assert.equal(await count("#ranks button:visible"), 22);
      await p.selectOption("#interval", "year");
      assert.equal(await p.inputValue("#since"), "2017");
    }
    assert.deepEqual(errors, []);
    console.log(
      "Both languages passed all six charts, time ranges, monthly CSV, regional comparisons and layout checks",
    );
  } finally {
    await browser.close();
  }
})();

const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch();
  try {
    for (const lang of ["", "en/"]) {
      const p = await b.newPage(),
        errors = [];
      p.on("pageerror", (e) => {
        console.error(e.message.slice(0, 150));
        errors.push(e.message);
      });
      p.setDefaultTimeout(10000);
      const loc = (s) => p.locator(s),
        click = (s) => loc(s).first().click(),
        base = (process.env.SITE || "http://127.0.0.1:8951/") + lang;
      async function layout(name) {
        console.log(lang + name);
        for (const width of [320, 390, 768, 1280]) {
          await p.setViewportSize({ width, height: 940 });
          await p.evaluate(
            () =>
              new Promise((r) =>
                requestAnimationFrame(() => requestAnimationFrame(r)),
              ),
          );
          const overflow = await p.evaluate(
            () => document.documentElement.scrollWidth - innerWidth,
          );
          if (overflow > 1) errors.push([name, width, overflow]);
          if (process.env.SCREENSHOTS && [390, 1280].includes(width) && !lang) {
            await p.evaluate(() =>
              scrollTo(
                0,
                Math.max(
                  0,
                  (document
                    .querySelector(
                      ".studioPanel,.launchGrid,.storyGrid,.regionalProfile,#placeCompare",
                    )
                    ?.getBoundingClientRect().top || 0) +
                    scrollY -
                    84,
                ),
              ),
            );
            await p.screenshot({
              path: "/tmp/atlas-" + name.replaceAll("/", "_") + width + ".png",
            });
          }
        }
      }
      const go = async (s, wait) => {
        await p.goto(base + s + ".html");
        if (wait) await p.waitForSelector(wait);
        await layout(s);
      };
      await go("charts", "#allData");
      await p.fill("#findSeries", lang ? "hospital" : "醫院");
      assert((await loc(".seriesGrid a:visible").count()) > 0);
      await go("stories");
      await go("stories/spending");
      await go("places", "#matches tbody tr");
      await click("[data-scope=global]");
      await p.waitForFunction(() =>
        document.querySelector('#matches a[href*="jpn"]'),
      );
      await p.selectOption("#regionA", "GBR");
      await go("places/tw-2");
      await click("[data-cat=health]");
      assert((await loc("tbody tr:visible").count()) > 1);
      await go("places/jpn");
      await go("visuals", "[data-geo]");
      for (const m of [
        "race",
        "flow",
        "tree",
        "box",
        "bubble",
        "heat",
        "events",
        "world",
      ]) {
        await click("[data-v=" + m + "]");
        await p.waitForFunction(
          () => document.querySelector("#readViz")?.textContent.length > 0,
        );
        await layout(m);
        if (m === "race") {
          const date = await p.inputValue("#periodViz");
          await click("#anim");
          assert.notEqual(await p.inputValue("#periodViz"), date);
          await click("#anim");
        }
      }
      await go("network", "#treePlot button");
      await click("#routeNode");
      assert((await loc("#routeHint button").count()) > 1);
      await click("#pinNode");
      assert((await loc("#pinTray button").count()) > 0);
      await click("#treePlot button:not(.on)");
      await click("#backNode");
      await go("dashboard", ".widget h3");
      await click("#append");
      await p.waitForSelector("#remove4");
      await click("#up4");
      await click("#resize3");
      await p.reload();
      await p.waitForSelector("#remove4");
      assert.equal(await loc(".span2").count(), 1);
      await p.goto(base + "dashboard.html#items=tw-cpi,tw-wage");
      await p.waitForSelector("#adopt");
      await p.waitForSelector("#remove1");
      assert.equal(await loc(".widget").count(), 2);
      await go("audit", "#auditCard h2");
      assert(await loc("#adjustedValue").isVisible());
      await click("#fullSpan");
      await p.selectOption("#auditKey", "tw-crime");
      await p.waitForFunction(() => location.hash.includes("key=tw-crime"));
      await p.waitForSelector("#adjustedValue:not([hidden])");
      await p.fill("#numbers", "1 2 3 100");
      assert((await loc("#distribution").innerText()).includes("2.5"));
      const dl = p.waitForEvent("download");
      await click("#pngCard");
      assert((await dl).suggestedFilename().endsWith(".png"));
      await go("data/global/gdp", "#plotLab svg");
      await p.selectOption("#soloPlace", "JPN");
      await click("#saveMetric");
      await p.waitForSelector("#where0");
      assert.equal(await p.inputValue("#where0"), "JPN");
      await go("updates");
      await click(".quality summary");
      assert((await loc(".quality tr").count()) > 10);
      console.log(errors);
      assert.deepEqual(errors, []);
      await p.close();
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e.stack.slice(0, 580));
  process.exitCode = 1;
});

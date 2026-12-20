// Serve the repository over HTTP for the local PDF.js worker.
const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const base = process.env.SITE || "http://127.0.0.1:8951/";
(async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage(),
      errors = [];
    p.on("pageerror", (e) => errors.push(e.message.slice(0, 140)));
    p.setDefaultTimeout(8500);
    await p.setContent(
      '<table><tr><td style="width:160px">Year</td><td>Value</td></tr><tr><td>2025</td><td>480</td></tr></table>',
    );
    const pdf = await p.pdf();
    const raw = await p.screenshot({ type: "jpeg" });
    const exif = Buffer.from(
      "45786966000049492a000800000001000f010200080000001a0000000000000043616d6572615800",
      "hex",
    );
    const jpeg = Buffer.concat([
      raw.subarray(0, 2),
      Buffer.from([255, 225, 0, exif.length + 2]),
      exif,
      raw.subarray(2),
    ]);
    const download = async (selector, ext) => {
      const task = p.waitForEvent("download");
      await p.click(selector);
      const d = await task;
      assert(d.suggestedFilename().endsWith(ext));
      assert(
        (await require("node:fs/promises").stat(await d.path())).size > 20,
      );
    };
    const $ = (s) => p.locator(s);
    for (const lang of ["", "en/"]) {
      const page = async (name) => {
        await p.goto(base + lang + name + ".html");
        for (const width of [320, 390, 768, 980, 1280]) {
          await p.setViewportSize({ width, height: 910 });
          await p.evaluate(
            () =>
              new Promise((r) =>
                requestAnimationFrame(() => requestAnimationFrame(r)),
              ),
          );
          const overflow = await p.evaluate(
            () => document.documentElement.scrollWidth - innerWidth,
          );
          assert(overflow < 2, [name, lang, width, overflow].join(" "));
          if (process.env.SCREENSHOTS && width === 390) {
            await p.screenshot({
              path:
                "/tmp/mob" +
                (lang ? "en" : "zh") +
                name.split("/").pop() +
                ".png",
            });
          }
        }
        console.log(lang + name, errors);
      };
      await page("charts");
      await p.click("#allData");
      assert.equal(await $(".seriesGrid a:visible").count(), 82);
      await p.fill("#findSeries", lang ? "fraud" : "詐騙");
      assert((await $(".seriesGrid a:visible").count()) >= 2);
      await page("compare");
      await p.waitForSelector("#plotLab svg");
      for (const button of await $("[data-pair]").all()) {
        const keys = (await button.getAttribute("data-pair")).split(",");
        await button.click();
        await p.waitForFunction(
          ([a, b]) =>
            location.hash.includes("A=" + a + "&") &&
            location.hash.includes("B=" + b + "&"),
          keys,
        );
        assert((await $("#gridLab tbody tr").count()) > 2, keys.join(" "));
      }
      for (const mode of ["dual", "scatter", "base"]) {
        await p.click("[data-mode=" + mode + "]");
        assert(p.url().includes("mode=" + mode));
        assert((await $("#interpret").innerText()).includes(" r "));
      }
      await download("#csvLab", ".csv");
      await page("data/global/gdp");
      await p.waitForSelector("#plotLab svg");
      await p.selectOption("#soloPlace", "JPN");
      await p.waitForFunction(() => location.hash.includes("APlace=JPN"));
      assert((await $("#language").getAttribute("href")).includes("JPN"));
      assert(
        (await p.innerText("#placeHeadline")).includes(lang ? "Japan" : "日本"),
      );
      assert(
        (await p.innerText("#recentPlace")).includes(lang ? "Japan" : "日本"),
      );
      await page("data/taiwan/mortgage");
      await p.waitForSelector("#plotLab svg");
      await page("map");
      assert.equal(await $("#island path").count(), 22);
      await p.click('#rankingLab [data-loc="4"]');
      assert.equal(await p.inputValue("#locationLab"), "4");
      await $("#island path").first().press("Enter");
      assert.equal(await p.inputValue("#locationLab"), "1");
      await $("#mapChoices button").last().click();
      await p.click("#playLab");
      await p.waitForFunction(
        () => document.querySelector("#whenLab").selectedIndex === 1,
      );
      await p.click("#playLab");
      assert.equal(await $("#pyramidLab>div").count(), 22);
      await page("monitor");
      assert((await $("#waterLab .feedRow").count()) >= 9);
      await page("verify");
      await p.fill("#baseN", "100");
      await p.fill("#rateN", "13");
      assert((await $("#afterN").innerText()).includes("113"));
      assert(!(await $("#adjustN").innerText()).includes("NaN"));
      await page("workbench");
      await p.click("#demoDiff");
      assert.equal(await $("#differences ins").count(), 2);
      await p.setInputFiles("#photoLab", {
        name: "sample.jpg",
        mimeType: "image/jpeg",
        buffer: jpeg,
      });
      await p.waitForFunction(() =>
        document.querySelector("#photoInfo").textContent.includes("CameraX"),
      );
      await p.setInputFiles("#pdfLab", {
        name: "table.pdf",
        mimeType: "application/pdf",
        buffer: pdf,
      });
      await p.click("#extractLab");
      await p.waitForSelector("#pdfTable td");
      assert.equal(await $("#pdfTable td").count(), 4);
      await download("#exportLab", ".csv");
      await page("updates");
      await p.goto(base + lang + "index.html#tool=ref15");
      await $(".proposed").first().click();
      await p.click("#shareWalk");
      await download("#svgLab", ".svg");
      await download("#pngLab", ".png");
      assert.deepEqual(errors, []);
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e.message.slice(0, 300), e.stack?.split("\n").slice(-2));
  process.exitCode = 1;
});

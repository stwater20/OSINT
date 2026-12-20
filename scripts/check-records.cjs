const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch();
  try {
    for (const lang of ["", "en/"]) {
      const page = await browser.newPage(),
        base = (process.env.SITE || "http://127.0.0.1:8951/") + lang,
        errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const layout = async (id) => {
        for (const width of [320, 390, 768, 1280]) {
          await page.setViewportSize({ width, height: 930 });
          assert(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth + 1,
            ),
            id + " " + width,
          );
          if (width === 390 && !lang && process.env.SCREENSHOTS) {
            await page.evaluate(() =>
              scrollTo(
                0,
                (
                  document.querySelector(".records") ||
                  document.querySelector(".lab")
                ).getBoundingClientRect().top +
                  scrollY -
                  85,
              ),
            );
            await page.screenshot({ path: "/tmp/records-" + id + ".png" });
          }
        }
      };
      await page.goto(base + "stories/transactions.html");
      await page.waitForSelector("#saleFigures strong");
      assert.equal(await page.locator("#saleCity option").count(), 23);
      await layout("transactions");
      await page.selectOption("#saleCity", "2");
      await page.selectOption("#salePeriod", "1");
      assert.equal(await page.locator("#saleFigures strong").count(), 3);
      await page.goto(base + "stories/procurement.html");
      assert((await page.locator("#awardYear option").count()) >= 14);
      await page.selectOption("#awardYear", { label: "2025" });
      assert.match(
        await page.innerText("[data-report]:visible"),
        /2,608,031,975,932/,
      );
      await layout("procurement");
      if (process.env.LIVE) {
        await page.fill("#noticeText", "學校");
        await page.click("#noticeFind button");
        await page.waitForFunction(
          () =>
            !document.getElementById("noticeStatus").innerText.includes("…"),
        );
        console.log(await page.innerText("#noticeStatus"));
        assert(
          await page
            .locator('#noticeResults a[href^="https://web.pcc.gov.tw/"]')
            .count(),
        );
        await page.click("#noticePages button");
        await layout("notices");
      }
      await page.route("https://pcc-api.openfun.app/**", (route) =>
        route.fulfill({ status: 503, body: "" }),
      );
      await page.fill("#noticeText", "測試");
      await page.click("#noticeFind button");
      await page.waitForFunction(() =>
        /讀不到|unavailable/.test(
          document.getElementById("noticeStatus").innerText,
        ),
      );
      for (const slug of ["awards-all-value", "deeds-sale-ping"]) {
        await page.goto(base + "data/taiwan/" + slug + ".html");
        await page.waitForSelector("#plotLab svg");
        await layout(slug);
      }
      if (process.env.LIVE) {
        for (const slug of ["crashes", "road-deaths", "injuries"]) {
          await page.goto(base + "data/taiwan/" + slug + ".html");
          await page.waitForSelector("#plotLab svg");
          if (await page.isEnabled("#transportCheck"))
            await page.click("#transportCheck");
          await page.waitForFunction(
            () => !document.getElementById("transportCheck").disabled,
          );
          const note = await page.innerText("#transportState");
          console.log(slug, note);
          assert.match(note, /已核對|Checked through/);
          await layout(slug);
        }
      }
      assert.deepEqual(errors, []);
      console.log(base + " OK");
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e.stack);
  process.exitCode = 1;
});

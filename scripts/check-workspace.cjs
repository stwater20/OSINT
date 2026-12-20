const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const base = require("node:url").pathToFileURL(process.cwd() + "/").href;
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 1350, height: 950 },
    });
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on("pageerror", (e) => {
      console.error(e.message);
      errors.push(e);
    });
    const shot = async (name) => {
      if (process.env.SCREENSHOTS)
        await page.screenshot({ path: "/tmp/" + name + ".png" });
    };
    await page.goto(base + "index.html#tool=ref15");
    await page.locator(".proposed").first().click();
    await page.click("#recordNode");
    await page.click("#newRecordProject");
    await page.fill("#quickProject input", "調查網頁歷史");
    await page.click("#quickProject button");
    await shot("nodeform");
    await page.fill("#nodeForm [name=title]", "查核登記時間");
    await page.fill("#nodeForm [name=url]", "https://example.org/test");
    await page.fill("#nodeForm [name=body]", "公開登記紀錄");
    await page.fill("#nodeForm [name=reason]", "核對更新日");
    await page.selectOption("#nodeForm [name=confidence]", "中");
    await page.click("#nodeForm button");
    await page.waitForSelector(".current .evidenceBadge");
    await page.reload();
    await page.click("#shareWalk");
    assert(
      !/project|example.org|調查網頁/.test(await page.inputValue("#shareURL")),
    );
    await page.click("#closeDialog");
    await page.click(".current");
    await page.click("#openDesk");
    assert.equal(await page.locator(".entry").count(), 1);
    await page.click("#eventsLab");
    assert((await page.innerText("#eventsList")).includes("查核登記時間"));
    await page.evaluate(
      () =>
        (window.print = () =>
          (window.report = document.getElementById("printReport").textContent)),
    );
    await page.click("#printLab");
    assert((await page.evaluate(() => window.report)).includes("公開登記紀錄"));
    await shot("deskproject");
    await page.click(".entry .rowActions button");
    await page.fill("#note [name=title]", "修改後");
    await page.click("#submitNote");
    assert.match(await page.innerText("#timeline"), /修改後/);
    await page.click(".toolReturn");
    await page.waitForSelector(".current .evidenceBadge");
    for (const width of [320, 390, 760, 980, 1210, 1450]) {
      await page.setViewportSize({ width, height: 844 });
      await page.waitForTimeout(200);
      await page.click("#recordNode");
      assert(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth &&
            document.querySelector("#graphDialog").scrollWidth <=
              document.querySelector("#graphDialog").clientWidth + 1 &&
            document.querySelector("#graphActions").scrollWidth <=
              document.querySelector("#graphActions").clientWidth + 1,
        ),
        "layout " + width,
      );
      await page.click("#closeDialog");
    }
    await page.goto(base + "index.html");
    for (const [q, id] of [
      ["這張照片到底是在哪一個城市拍的", "lens"],
      ["照片是什麼時候拍的", "exif"],
      ["這個網站三年前的內容還查得到嗎？以前的版本", "wayback"],
      ["網址看起來很可疑，能點嗎？", "ref13"],
      ["這家公司的老闆會不會違反勞基法", "labor"],
      ["這房子我想買附近的成交價是多少", "price"],
    ]) {
      await page.fill("#query", q);
      assert.equal(
        await page.locator("article:visible").first().getAttribute("data-id"),
        id,
        q,
      );
    }
    await page.fill("#query", "照片是什麼時候拍的");
    await page.click("#searchHelp button:first-of-type");
    await page.click(".compareTool");
    await shot("comparison");
    assert.equal(await page.locator("#comparison section").count(), 2);
    await page.click("#comparison button");
    await page.click("#graphTrail button:first-child");
    await page.selectOption("#access", "free");
    assert((await page.locator("article:visible").count()) > 0);
    await page.goto(base + "tools/lens.html");
    await page.click('a[href*="contribute.html"]');
    assert.equal(await page.inputValue("[name=name]"), "Google Lens");
    assert((await page.innerText("#duplicate")).includes("已收錄"));
    await page.fill("[name=detail]", "範例資料，不送出");
    await page.click("#recommend button");
    assert(
      (await page.getAttribute("#proposal a", "href")).startsWith(
        "https://github.com/stwater20/OSINT/issues/new?",
      ),
    );
    await page.fill("[name=url]", "https://example.com/?token=secret");
    assert(!(await page.isVisible("#proposal")));
    await page.goto(base + "cases.html#practice");
    await page.locator(".lab:visible").scrollIntoViewIfNeeded();
    await shot("practice");
    for (let i = 0; i < 4; i++) {
      await page.locator("#labTabs button").nth(i).click();
      for (let j = 0; j < 3; j++) {
        const s = page.locator(".labStep:visible");
        const right = Number(await s.getAttribute("data-key"));
        await s
          .locator(".answers button")
          .nth(1 - right)
          .click();
        assert(!(await s.locator(".advance").isVisible()));
        await s.locator(".answers button").nth(right).click();
        await s.locator(".advance").click();
      }
      assert(await page.isVisible(".lab:visible .labFinish"));
    }
    await page.reload();
    assert.equal(await page.innerText("#practiceScore"), "4 / 4 案");
    for (const width of [320, 390, 765, 980]) {
      await page.setViewportSize({ width, height: 850 });
      for (const name of [
        "desk",
        "cases",
        "contribute",
        "index",
        "tools/lens",
        "index.html#tool=ref15&compare=1",
      ]) {
        await page.goto(base + name + (name.includes("#") ? "" : ".html"));
        assert(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          name + " " + width,
        );
        if (name.includes("#")) {
          assert(
            await page.evaluate(
              () =>
                document.querySelector("dialog[open]").scrollWidth <=
                document.querySelector("dialog[open]").clientWidth + 1,
            ),
            "comparison " + width,
          );
          await page.click("#closeDialog");
        }
      }
    }

    assert.deepEqual(errors, []);
    console.log(
      "Graph evidence, project editing, local storage, privacy and responsive layout passed",
    );
  } finally {
    await browser.close();
  }
})();

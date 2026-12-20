(() => {
  const en = document.documentElement.lang.startsWith("en"),
    t = (z, e) => (en ? e : z);
  const get = (id) => document.getElementById(id),
    fmt = (n) => (Number.isFinite(n) ? n.toLocaleString("en-US") : "—");
  function append(target, tag, text) {
    const x = document.createElement(tag);
    x.textContent = text;
    target.append(x);
    return x;
  }
  if (get("deedData")) {
    const data = JSON.parse(get("deedData").textContent),
      city = get("saleCity"),
      date = get("salePeriod");
    function draw() {
      const base = get("saleFigures");
      base.replaceChildren();
      for (const [kind, periods] of data) {
        const [range, areas] = periods[date.value],
          [n, total, ping] = areas[city.value];
        const item = append(base, "div", "");
        append(item, "b", kind);
        append(item, "small", range);
        append(
          item,
          "strong",
          total === null ? "—" : "NT$ " + fmt(ping ?? total),
        );
        append(
          item,
          "small",
          areas.some((row) => row[2] != null)
            ? t("每坪中位數", "Median per ping")
            : t("租賃總額中位數", "Median reported rent"),
        );
        if (areas.some((row) => row[2] != null))
          append(
            item,
            "p",
            t("總價中位數", "Median total") +
              " · " +
              (total === null ? "—" : "NT$ " + fmt(total)),
          );
        append(item, "small", t("樣本數", "Sample size") + " · " + fmt(n));
      }
    }
    city.onchange = date.onchange = draw;
    draw();
    return;
  }
  const year = get("awardYear");
  year.onchange = () =>
    document
      .querySelectorAll("[data-report]")
      .forEach((r) => (r.hidden = r.dataset.report !== year.value));
  year.onchange();
  const form = get("noticeFind"),
    results = get("noticeResults"),
    pages = get("noticePages"),
    status = get("noticeStatus");
  let active;
  async function search(type, term, page) {
    active?.abort();
    const controller = (active = new AbortController()),
      timer = setTimeout(() => controller.abort(), 18000);
    results.replaceChildren();
    pages.replaceChildren();
    status.textContent = t("查詢中…", "Searching…");
    try {
      const url = new URL(
        "https://pcc-api.openfun.app/api/searchby" +
          (type === "title" ? "title" : "companyname"),
      );
      url.search = new URLSearchParams({ query: term, page });
      const resp = await fetch(url, {
        credentials: "omit",
        referrerPolicy: "no-referrer",
        signal: controller.signal,
      });
      if (!resp.ok) throw Error("status");
      const data = await resp.json();
      if (controller !== active) return;
      if (!Array.isArray(data.records)) throw Error("records");
      const items = data.records;
      let start = 0;
      function render() {
        pages.replaceChildren();
        results.replaceChildren();
        const end = Math.min(items.length, start + 8);
        status.textContent = items.length
          ? t(
              `「${term}」第 ${page} 頁，顯示本頁第 ${start + 1} 至 ${end} 筆公告`,
              `“${term}” · page ${page} · notices ${start + 1}–${end} on this page`,
            )
          : t(
              "查無公告。試試較短的關鍵字，或改查官方網站。",
              "No notices. Try a shorter Chinese keyword or the official portal.",
            );
        for (const record of items.slice(start, end)) {
          const item = append(results, "article", ""),
            d = String(record.date);
          append(
            item,
            "small",
            [
              d.slice(0, 4) + "-" + d.slice(4, 6) + "-" + d.slice(6),
              record.brief?.type,
              record.unit_name,
              record.job_number,
            ]
              .filter(Boolean)
              .join(" · "),
          );
          append(item, "b", record.brief?.title || record.job_number);
          const money = (n) => (Number.isFinite(n) ? "NT$ " + fmt(n) : "—");
          append(
            item,
            "p",
            t("預算", "Budget") +
              " " +
              money(record.budget_amount) +
              " · " +
              t("決標", "Award") +
              " " +
              money(record.award_amount),
          );
          if (
            typeof record.source_url === "string" &&
            record.source_url.startsWith("https://web.pcc.gov.tw/")
          ) {
            const link = append(item, "a", t("查官方公告", "Official notice"));
            link.href = record.source_url;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
          }
        }
        function button(text, fn) {
          append(pages, "button", text).onclick = () => {
            fn();
            status.scrollIntoView({ block: "center" });
          };
        }
        if (start || page > 1)
          button(t("上一批", "Previous"), () => {
            if (!start) return search(type, term, page - 1);
            start -= 8;
            render();
          });
        if (end < items.length || page < data.total_pages)
          button(t("下一批", "More"), () => {
            if (end >= items.length) return search(type, term, page + 1);
            start = end;
            render();
          });
      }
      render();
    } catch {
      if (active === controller)
        status.textContent = t(
          "目前讀不到公告，請稍後再試或使用政府電子採購網。歷年決標統計仍可查閱。",
          "Notices unavailable. Retry or use the official portal. Annual totals are still available below.",
        );
    } finally {
      clearTimeout(timer);
    }
  }
  form.onsubmit = (e) => {
    e.preventDefault();
    const term = get("noticeText").value.trim();
    if (term) search(get("noticeType").value, term, 1);
  };
})();

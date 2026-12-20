import population from "./population.json" with { type: "json" };
const { regions, months } = population;
const dates = Object.keys(months);
const latest = dates.at(-1);
const years = dates
  .filter((d) => d.endsWith("-12"))
  .map((d) => Number(d.slice(0, 4)));
const counts = Object.fromEntries(
  regions.map((city, i) => [
    city,
    years.map((y) => months[y + "-12"].population[i]),
  ]),
);
const options = (values, current) =>
  values
    .map(
      (v) => `<option ` + (v === current ? "selected" : "") + `>${v}</option>`,
    )
    .join("");
const fmt = (n) => n.toLocaleString("en-US");
const stats = [
  ["births", "出生人數", "Births", (r) => r.births, "#007ca6"],
  [
    "change",
    "人口增減",
    "Net change",
    (r) => r.births - r.deaths + r.social,
    "#0b8978",
  ],
  [
    "age",
    "65 歲以上占比",
    "Ages 65+",
    (r) => (100 * r.age[2]) / r.population[0],
    "#ac6340",
  ],
  ["marriage", "結婚對數", "Marriages", (r) => r.marriages, "#bd536e"],
  [
    "size",
    "平均每戶人數",
    "People per household",
    (r) => r.population[0] / r.households,
    "#416bae",
  ],
  ["total", "全台人口", "Population", (r) => r.population[0], "#177c94"],
];
function spark(data) {
  const lo = Math.min(...data),
    range = Math.max(...data) - lo || 1;
  const path = data
    .map(
      (v, i) =>
        `${((84 * i) / (data.length - 1)).toFixed(1)},${(29 - (25 * (v - lo)) / range).toFixed(1)}`,
    )
    .join(" ");
  return `<svg viewBox="-2 0 90 34" preserveAspectRatio="none" aria-hidden="true"><polygon points="0,34 ${path} 84,34" fill="currentColor" opacity=".09"/><polyline points="${path}" vector-effect="non-scaling-stroke" stroke-width="2" fill="none" stroke="currentColor" stroke-linejoin="round"/><circle cx="84" cy="${path.split(",").at(-1)}" r="2.7" fill="currentColor"/></svg>`;
}
export function charts(en) {
  const t = (zh, english) => (en ? english : zh);
  const cards = stats
    .map(([key, zh, label, get, color], i) => {
      const data = Object.values(months).slice(-24).map(get);
      const v = data.at(-1),
        delta = v - data.at(-13);
      const display = (x) =>
        key === "age" || key === "size" ? x.toFixed(2) : fmt(x);
      const suffix = key === "age" ? "%" : "";
      const change =
        (delta > 0 ? "+" : "") +
        display(delta) +
        (key === "age" ? t(" 個百分點", " pp") : "");
      return `<button data-stat="${key}" aria-pressed="${!i}" aria-controls="detailPlot" style="--series:${color}"><span>${t(zh, label)}</span><strong>${key === "change" && v > 0 ? "+" : ""}${display(v)}${suffix}</strong>${spark(data)}<small>${t("比去年同月", "Year over year")} ${change}</small></button>`;
    })
    .join("");
  const source = (n, zh, label) =>
    `<a href="https://statis.moi.gov.tw/micst/report/3210${n}0.xlsx">1.${n} ${t(zh, label)}</a>`;
  return `<section id="pulse">
 <div class="chartHead"><div><small class="stamp">${t("內政部戶籍統計", "Household registration")} · ${latest}</small>
 <h2>${t("台灣人口月報", "Taiwan at a glance")}</h2></div>
 <a href="#population" class="jumpRegions">${t("比較 22 縣市", "Compare 22 regions")} ↓</a></div>
 <p class="chartNote">${t("點一張卡片看趨勢。小折線顯示近兩年變化。", "Choose a card to explore. Each mini chart covers two years.")}</p>
 <div class="statCards">${cards}</div>
 <section id="detailPlot">
 <div class="chartHead"><h3 id="pulseTitle"></h3><div class="metric" role="group" aria-label="${t("顯示期間", "Time range")}">
 <button data-range="12" aria-pressed="false">${t("近一年", "1 year")}</button><button data-range="36" aria-pressed="true">${t("近三年", "3 years")}</button><button data-range="0" aria-pressed="false">${t("全部", "All")}</button></div></div>
 <div id="pulseKeys" aria-live="polite"></div>
 <div id="pulsePlot" role="group" tabindex="0" aria-label="${t("用左右鍵選擇月份", "Use the arrow keys to select a month")}"></div>
 <div id="breakdown"></div><p class="chartNote" id="pulseHelp"></p>
 <div class="chartHead"><label>${t("查看月份", "Month")} <select id="monthPick"></select></label><button id="saveMonthly">${t("下載月報 CSV", "Monthly CSV")}</button></div>
 <details class="box"><summary>${t("查看每月數字", "View monthly data")}</summary><div class="scrollData" tabindex="0"><table id="monthTable"></table></div></details>
 </section></section>
 <section id="population">
 <div class="chartHead"><div><small>${t("戶籍人口", "Registered population")} · ${dates[0]} – ${latest}</small><h2>各縣市人口變化</h2></div>
 <div class="metric" role="group" aria-label="折線圖與排名的單位"><button data-unit="rate" aria-pressed="true">增減率</button><button data-unit="change" aria-pressed="false">增減人數</button><button data-unit="count" aria-pressed="false">總人數</button></div></div>
 <div class="chartFilters"><label><i></i>地區<select id="region">${options(regions, "臺北市")}</select></label><label><i></i>比較<select id="against">${options([...regions, "不比較"], "桃園市")}</select></label>
 <label>${t("頻率", "Interval")}<select id="interval"><option value="year">${t("每年底", "Year-end")}</option><option value="month">${t("每月底", "Monthly")}</option></select></label>
 <label>從<select id="since"></select></label><label>到<select id="until"></select></label></div>
 <p id="takeaway" role="status"></p>
 <div id="trend" tabindex="0" role="group" aria-label="${t("用左右鍵選擇時間，完整數字在下方表格", "Use arrow keys to select a date. Full table below.")}"></div>
 <div id="readout" aria-live="polite"></div><p class="chartNote" id="readHelp"></p>
 <div class="chartHead"><h2 id="rankTitle">22 縣市排名</h2><button id="saveStats">下載表格 CSV</button></div>
 <p class="chartNote">點縣市名稱，把它放進上方折線圖。長條越長，數值離零越遠。</p>
 <div id="ranks"></div><button id="moreRanks" aria-expanded="false">看全部 22 個縣市</button>
 <details class="box" id="chartTable"><summary>${t("查看各地原始人數", "View regional counts")}</summary><div tabindex="0"><table></table></div></details>
 <section class="chartSource" id="sources"><h3>這些數字怎麼來的？</h3>
 <p>${t("資料來自", "Source · ")}<a href="https://statis.moi.gov.tw/micst/webMain.aspx?k=menum" target="_blank" rel="noopener noreferrer">內政統計月報</a>${t("。每天自動檢查，四張表都公布且加總一致才更新。若缺漏或官網暫時無法連線，會保留上次通過檢查的資料。", ". We check daily and update when all four tables are published and the totals match. Missing or incomplete data leaves the previous version in place.")}</p>
 <div class="workbooks">${source(1, "戶數與人口", "Households")}${source(2, "出生、死亡與婚姻", "Vital events")}${source(5, "年齡結構", "Age groups")}${source(9, "縣市各月人口", "Regional totals")}</div>
 <p>這裡算的是戶籍登記在當地的人。有人在外地工作，戶籍仍留在家鄉。光看這張圖，無法知道實際住在當地的人有多少，也無法判斷人口變化的原因。</p>
 <a href="taiwan.html#tool=population">自己查鄉鎮人口</a>　<a href="guides/16.html">練習看懂百分比</a></section></section>
 <script id="series" type="application/json">${JSON.stringify({ years, counts, months })}</script><script src="charts.js?v=17" defer></script>`;
}

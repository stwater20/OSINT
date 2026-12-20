import {
  readFileSync as read,
  writeFileSync as write,
  mkdirSync,
} from "node:fs";
const json = (name) => JSON.parse(read("datasets/" + name + ".json", "utf8"));
const lines = (file) =>
  read("scripts/" + file + ".txt", "utf8")
    .trim()
    .split("\n")
    .map((x) => x.split("|"));
const countries = json("countries"),
  regions = JSON.parse(read("population.json")).regions;
const districts = [
  "Taiwan",
  "New Taipei",
  "Taipei",
  "Taoyuan",
  "Taichung",
  "Tainan",
  "Kaohsiung",
  "Yilan County",
  "Hsinchu County",
  "Miaoli County",
  "Changhua County",
  "Nantou County",
  "Yunlin County",
  "Chiayi County",
  "Pingtung County",
  "Taitung County",
  "Hualien County",
  "Penghu County",
  "Keelung",
  "Hsinchu City",
  "Chiayi City",
  "Kinmen",
  "Lienchiang",
];
const stationNames = {
  Keelung: "基隆",
  Tamsui: "淡水",
  Taipei: "臺北",
  Hsinchu: "新竹",
  Yilan: "宜蘭",
  Taichung: "臺中",
  Hualien: "花蓮",
  "Sun Moon Lake": "日月潭",
  Alishan: "阿里山",
  Kaohsiung: "高雄",
  Hengchun: "恆春",
};
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const fmt = (n) => n.toLocaleString("en-US", { maximumFractionDigits: 4 });
const units = {
  people: "人/people",
  years: "年/years",
  births: "人／婦女/births per woman",
  passengers: "人次/passengers",
  per100k: "每十萬人/per 100,000",
  cases: "件/cases",
  million: "百萬元/NT$ million",
  index: "指數/index",
  "USD/t": "美元／公噸/USD per tonne",
};
const topics = {
  health: ["醫療", "Health"],
  population: ["人口", "Population"],
  housing: ["住宅", "Housing"],
  economy: ["經濟", "Economy"],
  finance: ["政府財政", "Finance"],
  energy: ["能源", "Energy"],
  safety: ["治安", "Safety"],
  traffic: ["交通", "Transport"],
  environment: ["環境", "Environment"],
  education: ["教育", "Education"],
};
const providers = {
  "plvr.land.moi.gov.tw": ["內政部實價登錄", "MOI actual transaction data"],
  "www.pcc.gov.tw": ["公共工程委員會", "Public Construction Commission"],
  "www.mol.gov.tw": ["勞動部", "Ministry of Labor"],
  "statis.moi.gov.tw": ["內政部統計月報", "MOI monthly statistics"],
  "www.stat.gov.tw": ["主計總處", "DGBAS"],
  "ws.dgbas.gov.tw": ["主計總處", "DGBAS"],
  "eng.stat.gov.tw": ["中華民國統計年鑑", "Statistical Yearbook of the ROC"],
  "pip.moi.gov.tw": ["內政部不動產資訊平台", "MOI housing statistics"],
  "data.gov.tw": ["政府資料開放平臺", "Taiwan Open Data"],
  "data.worldbank.org": ["世界銀行", "World Bank"],
  "www.worldbank.org": ["世界銀行大宗商品月報", "World Bank Pink Sheet"],
  "github.com": ["Our World in Data 能源資料庫", "Our World in Data Energy"],
  "stats.moe.gov.tw": ["教育部統計處", "Ministry of Education"],
  "statis.motc.gov.tw": ["交通部統計查詢網", "Ministry of Transportation"],
  "165dashboard.tw": ["警政署 165 打詐儀錶板", "NPA 165 dashboard"],
};
const menus = [
  ["charts", "數據總覽", "Overview"],
  ["stories", "生活議題", "Questions"],
  ["visuals", "圖表探索", "Explore"],
  ["dashboard", "儀表板", "Dashboard"],
  ["compare", "交叉分析", "Compare"],
  ["map", "縣市地圖", "Map"],
  ["monitor", "電力與水庫", "Power & water"],
  ["verify", "數字查證", "Check figures"],
  ["workbench", "檔案與網頁", "Files & web"],
  ["updates", "更新紀錄", "Updates"],
];
export function lab(en) {
  const t = (z, e) => (en ? e : z),
    ix = +en;
  const root = en ? "../" : "";
  const display = new Intl.DisplayNames(en ? "en" : "zh-Hant", {
    type: "region",
  });
  const names = { TWN: t("全台", "Taiwan"), WLD: t("全球", "World") };
  for (const [k, [c, n]] of Object.entries(countries))
    if (k !== "WLD") names[k] = /^[A-Z]{2}$/.test(c) ? display.of(c) || n : n;
  regions.forEach((city, i) => (names[city] = en ? districts[i] : city));
  for (const [k, v] of Object.entries(stationNames)) names[k] = en ? k : v;
  const synonyms = {
    "house-price": ["房價 房市 買房", "home prices property real estate"],
    wage: ["薪水 工資 平均月薪", "wage salary salaries"],
    "real-wage": ["薪水 實質工資", "salary wages real earnings"],
    "electricity-price": ["電價 電費", "power prices"],
    air: ["空品 空污 AQI", "air pollution AQI"],
    crashes: ["車禍", "car accident"],
    rent: ["租金 租屋", "rents"],
    crime: ["犯罪 治安", "crime"],
    "crime-rate": ["犯罪率 犯罪", "crime rate"],
    migration: ["遷入 遷出 移民", "migration"],
    elderly: ["老人 老化", "ageing elderly"],
    inflation: ["通膨 通貨膨脹", "inflation"],
    "central-balance": ["赤字 賸餘", "deficit surplus"],
    temperature: ["天氣 溫度", "weather"],
    loss: ["詐欺 被騙", "scam"],
    fraud: ["詐欺 被騙", "scam"],
    renewables: ["綠電", "green energy"],
    mortgage: ["房貸", "home loan"],
  };
  const series = {},
    store = {};
  mkdirSync("datasets/js", { recursive: true });
  function add(global, slug, topic, zh, label, unit, roll = "avg", tip, tipEn) {
    const key = (global ? "global-" : "tw-") + slug;
    const { values, url, date } = json(key);
    const places = Object.keys(values),
      def = places.includes("WLD")
        ? "WLD"
        : slug === "temperature"
          ? "Taipei"
          : places[0];
    const times = Object.keys(values[def]).sort(),
      to = times.at(-1),
      from = times[0];
    const freq = to.includes("Q") ? 4 : to.length === 4 ? 1 : 12;
    const area = global ? t("全球", "Global") : t("台灣", "Taiwan");
    const u = units[unit] || unit;
    const note = global
      ? t(
          "比較不同地區前，請確認統計年度與定義。空白表示該年未提供數字，全球數值採世界銀行公布的彙總。",
          "Compare definitions and reporting years across economies. Gaps indicate missing observations. World totals, where available, come from the World Bank.",
        )
      : t(tip, tipEn);
    const title = t(zh, label);
    const href =
      "data/" + (global ? "global" : "taiwan") + "/" + slug + ".html";
    const source =
      providers[new URL(url).hostname]?.[ix] || new URL(url).hostname;
    const data = {
      key,
      title,
      area,
      keywords: slug.startsWith("awards-") ? t("政府採購 標案 招標 決標 工程會 得標", "procurement contracts government tenders bids") : slug.startsWith("deeds-") ? t("房價 租屋 買房 房市 實價登錄 每坪", "real estate housing prices rentals transactions") : synonyms[slug]?.[ix] || "",
      topic,
      href,
      unit: u.includes("/") && u !== "µg/m³" ? u.split("/")[ix] : u,
      roll,
      source,
      url,
      date,
      from,
      to,
      def,
      freq,
      note,
      latest: values[def][to],
      size: places.length,
    };
    series[key] = data;
    store[key] = values;
    if (!en)
      write(
        "datasets/js/" + key + ".js",
        "window.observations[" +
          JSON.stringify(key) +
          "]=" +
          JSON.stringify(values) +
          ";\n",
      );
  }
  for (const row of lines("taiwan")) add(false, ...row);
  for (const [code, ...row] of lines("world")) add(true, ...row);
  const nav = (active, prefix = "") =>
    `<div role="navigation" class="labnav" aria-label="${t("資料工具", "Data tools")}">${menus.map(([id, z, e]) => `<a ${active === id ? 'aria-current="page"' : ""} href="${prefix + id}.html">${t(z, e)}</a>`).join("")}</div>`;
  const script = (data, js = "lab", prefix = "") =>
    `<script type="application/json" id="labdata">${JSON.stringify({ base: prefix + root, ...data }).replaceAll("<", "\\u003c")}</script><script src="${prefix + root + js}.js?v=${data.transport ? 5 : 4}" defer></script>`;
  const cards = Object.values(series);
  const catalog = `${nav("charts")}<div id="indexLab" class="lab"><div class="labhead"><div><small>OSINT LAB　/　DATA</small><h2>${t("你想了解什麼？", "What would you like to explore?")}</h2></div><a class="pill" href="#pulse">${t("台灣人口月報", "Population trends")} ↓</a></div>
 <div class="labhead"><input id="findSeries" type="search" placeholder="${t("搜尋房價、薪資、詐騙、空品…", "Find wages, housing, fraud, air quality…")}" aria-label="${t("搜尋指標", "Find indicators")}"><select id="scope" aria-label="${t("範圍", "Scope")}"><option value="">${t("全部地區", "All areas")}</option><option value="tw-">${t("台灣", "Taiwan")}</option><option value="global-">${t("全球", "Global")}</option></select></div>
 <div class="choices" id="topicsLab">${Object.entries({
   all: ["全部", "All"],
   ...topics,
 })
   .map(
     ([id, name]) =>
       `<button data-filter="${id}" aria-pressed="${id === "all"}">${name[ix]}</button>`,
   )
   .join("")}</div>
 <div class="labhead"><small id="resultCount" role="status"></small><a href="compare.html">${t("選兩個指標一起看", "Plot two indicators together")} →</a></div>
 <div class="seriesGrid">${[
   ...new Set([
     "tw-deeds-sale-ping",
     "tw-awards-all-value",
     "tw-house-price",
     "tw-real-wage",
     "tw-fraud",
     "tw-road-deaths",
     "tw-spending",
     "global-gdp",
     ...Object.keys(series),
   ]),
 ]
   .map((k) => {
     const r = series[k],
       v = Object.values(store[k][r.def]).slice(-28),
       lo = Math.min(...v),
       diff = Math.max(...v) - lo || 1;
     return `<a href="${r.href}" data-key="${k}" data-topic="${r.topic}" data-terms="${r.keywords} ${r.title} ${r.area} ${topics[r.topic][ix]} ${k} ${r.source}"><small>${names[r.def] || r.area} · ${topics[r.topic][ix]}　${r.to}</small><strong>${r.title}</strong><span title="${fmt(r.latest)}">${Math.abs(r.latest) >= 1e8 ? new Intl.NumberFormat(en ? "en" : "zh-TW", { notation: "compact", maximumFractionDigits: 2 }).format(r.latest) : fmt(r.latest)} <small>${r.unit}</small></span>${v.length > 1 ? `<svg viewBox="0 0 88 28" aria-hidden="true"><polyline points="${v.map((n, i) => `${((i * 88) / (v.length - 1)).toFixed(1)},${(25 - (22 * (n - lo)) / diff).toFixed(1)}`).join(" ")}" fill="none" stroke="currentColor" stroke-width="2"/></svg>` : ""}<small>${r.def === "Taipei" ? names[r.def] : r.source}</small></a>`;
   })
   .join(
     "",
   )}</div><button id="allData" class="pill"></button></div>${script({ page: "catalog" })}`;
  const pages = [];
  const status = json("status");
  const addPage = (id, title, desc, body, more = {}) =>
    pages.push({ id, title, desc, body, ...more });
  const selects = (slot, hide = false) =>
    `<div class="pair" ${hide ? "hidden" : ""}><label>${t("指標", "Indicator")} ${slot}<select id="series${slot}"></select></label><label>${t("地區", "Location")} ${slot}<select id="place${slot}"></select></label></div>`;
  const plot = (single) => `<section class="lab" id="analysis">
 ${selects("A", single)}${single ? `<label>${t("選擇地區", "Choose a location")}<select id="soloPlace"></select></label>` : selects("B")}
 <div class="labhead"><div class="choices" id="displayMode">${(single
   ? [
       ["line", "原始值", "Values"],
       ["base", "起點設為 100", "Start at 100"],
     ]
   : [
       ["base", "起點設為 100", "Start at 100"],
       ["dual", "雙軸圖", "Dual axes"],
       ["scatter", "散佈圖", "Scatter"],
     ]
 )
   .map(
     ([id, z, e], i) =>
       `<button data-mode="${id}" aria-pressed="${!i}">${t(z, e)}</button>`,
   )
   .join("")}</div>
 <div class="dates"><label>${t("從", "From")}<select id="startLab"></select></label><label>${t("到", "To")}<select id="endLab"></select></label></div></div>
 <label class="zero"><input id="zeroLab" type="checkbox">${t("讓座標軸包含零，檢查視覺差異", "Include zero to check the scale")}</label>
 <p id="noticeLab" role="status"></p><div id="legendLab"></div><div id="plotLab" tabindex="0" role="group" aria-label="${t("用左右鍵切換觀測值", "Use left and right arrows to read observations")}"></div><div id="cursorLab" aria-live="polite"></div><div class="readingLab" id="interpret"></div>
 <div id="methodsLab"></div><div class="choices"><button id="csvLab">CSV ↓</button><button id="shareLab">${t("複製圖表連結", "Copy chart link")}</button><button id="citeLab">${t("複製引用", "Copy citation")}</button>${single ? `<a href="../../compare.html" id="addLab">${t("加入交叉分析", "Compare with another indicator")} →</a>` : ""}</div><p id="copied" role="status"></p>
 <details><summary>${t("展開資料表", "Show observations")}</summary><div class="labscroll"><table id="gridLab"></table></div></details>
 </section>`;
  for (const r of cards) {
    const title = r.area + " · " + r.title;
    const desc =
      t(
        `${r.area} · ${r.title}（${r.unit}），資料涵蓋 ${r.from} 至 ${r.to}。`,
        `${r.area} · ${r.title} (${r.unit}), ${r.from} to ${r.to}. `,
      ) + r.note;
    const ref = `<a href="${esc(r.url)}" target="_blank" rel="noopener">${r.source}</a>`;
    const neighbors = cards
      .filter((x) => x.key !== r.key && x.topic === r.topic)
      .slice(0, 10);
    const transport = ["tw-crashes","tw-injuries","tw-road-deaths"].includes(r.key);
    const detail = `${nav("charts", "../../")}<div class="lab"><div class="labhead"><small>${topics[r.topic][ix]}　/　${{ 1: t("年", "Annual"), 4: t("季", "Quarterly"), 12: t("月", "Monthly") }[r.freq]}</small><a href="../../updates.html">${t("資料更新", "Updated")} ${r.date}</a></div>
 <h2 id="placeHeadline">${names[r.def] || r.def} · ${r.to}　${fmt(r.latest)} ${r.unit}</h2>
 ${status.failed.includes(r.key) ? `<p class="readingLab">${status.date} · ${t("這次排程未取得來源，圖表保留上次成功的資料。", "The scheduled check could not reach this source. Showing the last successful import.")}</p>` : ""}
 ${transport ? `<div class="choices"><button id="transportCheck" data-retry="${status.failed.includes(r.key)}">${t("向交通部核對最新月份","Check the latest MOTC release")}</button></div><small id="transportState" role="status">${t("全台合計包含國道與其他地區。","National totals include freeways and other areas.")}</small>` : ""}<p>${t("資料來源", "Source")}　${ref} · <a href="../../${root}datasets/${r.key}.json" download>${t("下載完整資料", "Download all data")} (JSON)</a></p></div>${plot(true)}
 <div class="lab"><p>${r.note}</p>${r.key.startsWith('tw-deeds-') ? `<a class="more" href="../../stories/transactions.html">${t("查各期涵蓋日期與縣市房價", "Release dates and regional prices")}</a>` : r.key.startsWith('tw-awards-') ? `<a class="more" href="../../stories/procurement.html">${t("搜尋個別標案與查閱歷年附表", "Find tenders and annual reports")}</a>` : ""}<h3 id="recentPlace">${t("近期數據", "Recent observations")} · ${names[r.def]}</h3><div class="chipsLab">${Object.entries(
   store[r.key][r.def],
 )
   .slice(-5)
   .map(([d, v]) => `<span>${d}<b>${fmt(v)}</b></span>`)
   .join(
     "",
   )}</div><h3>${t("相關指標", "Related indicators")}</h3><div class="choices">${neighbors.map((x) => `<a href="../../${x.href}">${x.area} · ${x.title}</a>`).join("")}</div></div>
 ${script({ page: "single", transport: transport || undefined, series: { [r.key]: r }, names, key: r.key }, "lab", "../../")}`;
    addPage(r.href.slice(0, -5), title, desc, detail, {
      dataset: r,
      heading: title.length > 56 ? title.split(" (")[0] : title,
      short:
        topics[r.topic][ix] + " · " + r.from + " – " + r.to + " · " + r.source,
    });
  }
  addPage(
    "compare",
    t(
      "交叉分析｜雙軸圖、散佈圖與相關係數",
      "Compare indicators · Dual axes, scatter and correlation",
    ),
    t(
      "選兩組資料，看看它們怎麼一起變化。",
      "Compare two series over their shared dates.",
    ),
    nav("compare") +
      `<div class="lab"><div class="choices" id="presets">${[
        ["deeds-sale-ping", "deeds-presale-ping", "住家買賣與預售單價", "Sales & pre-sale prices"],
        ["awards-all-value", "awards-all", "決標金額與件數", "Award value & count"],
        ["house-price", "wage", "房價與薪資", "Home prices & pay"],
        ["birth-rate", "house-price", "出生率與房價", "Births & housing"],
        ["electricity-price", "coal", "電價與燃煤", "Electricity & coal"],
        ["spending", "gdp", "歲出與 GDP", "Spending & GDP"],
        ["fraud", "loss", "詐騙與財損", "Fraud & losses"],
        ["population", "completions", "人口與新屋", "Population & homes"],
      ]
        .map(
          ([a, b, z, e]) =>
            `<button data-pair="tw-${a},tw-${b}">${t(z, e)}</button>`,
        )
        .join("")}</div></div>` +
      plot(false) +
      script({ page: "compare", series, names }),
  );
  const retrievals = json("retrievals");
  const retrievalStatus = `<section class="readingLab"><h3>${t("房市、交通與採購來源","Property, transport and procurement feeds")}</h3>
 <p>${t("下表分開列出雲端排程和另行補查的結果。每列最後的日期表示該來源全部指標通過核對的最近一天，資料涵蓋期間請見各指標。","Scheduled and supplemental checks are shown separately. Verified dates refer to the last complete check for that source. See each indicator for reporting periods.")}</p>
 <div class="labscroll"><table><thead><tr><th>${t("來源","Source")}</th><th>${t("雲端排程","Cloud")}</th><th>${t("另行補查","Supplemental")}</th><th>${t("完整核對","Verified")}</th></tr></thead>
 <tbody>${Object.entries(retrievals).map(([host,stats])=>{
 const entry=v=>v ? `${v.day} · ${v.ok}/${v.total}` : "—";
 return `<tr><td>${providers[host][ix]}</td><td>${entry(stats.cloud)}</td><td>${entry(stats.direct)}</td><td>${stats.verified || "—"}</td></tr>`
 }).join("")}</tbody></table></div></section>`;

  const changes = json("changes").slice().reverse();
  addPage(
    "updates",
    t("資料更新與修訂紀錄", "Data updates and revisions"),
    t(
      "看每次匯入新增了哪些月份、哪些數字有修正。",
      "Check new observations and corrections by release.",
    ),
    nav("updates") +
      `<div class="lab"><h2>${t("最近一次檢查", "Latest check")} · ${status.date}</h2>
<p>${t(`共 ${cards.length} 個指標，${cards.length - status.failed.length} 個當日已通過核對（含補查）。`, `${cards.length - status.failed.length} of ${cards.length} indicators verified that day, including supplemental checks.`)}</p>
${status.failed.length ? `<p>${t("以下指標未取得新資料，保留上次成功的版本。", "These sources were unavailable. Previous releases remain in place.")}</p><div class="choices">${status.failed.map((key) => `<a href="${series[key].href}">${series[key].area} · ${series[key].title}</a>`).join("")}</div>` : ""}
${retrievalStatus}
<p>${t("每天檢查來源。更新日是本站納入新數字的日期，統計期請看各指標頁。", "Feeds are checked daily. Dates below reflect changes on this site. Each indicator lists its reporting period.")} <a href="https://github.com/stwater20/OSINT/actions/workflows/population.yml">GitHub Actions</a> · <a href="https://github.com/stwater20/OSINT/actions/workflows/link-health.yml">${t("每週連結檢查", "Weekly link checks")}</a></p><div class="labscroll history"><table><thead><tr>${[t("更新日", "Date"), t("指標", "Series"), t("新增", "Added"), t("修訂", "Revised"), t("歷史", "History")].map((n) => `<th>${n}</th>`).join("")}</tr></thead><tbody>${changes.map(([d, k, n, c]) => `<tr><td>${d}</td><td><a href="${series[k].href}">${series[k].area} · ${series[k].title}</a></td><td>${n}</td><td>${c}</td><td><a href="https://github.com/stwater20/OSINT/commits/main/datasets/${k}.json">${t("版本", "Versions")}</a></td></tr>`).join("")}</tbody></table></div></div>`,
  );
  return {
    names,
    topics,
    pages,
    catalog,
    nav,
    t,
    root,
    regions: en ? districts : regions,
    script,
    series,
    addPage,
    store,
  };
}

import {explorer} from "./records.mjs";
import { readFileSync as read, writeFileSync as write } from "node:fs";
import { stories } from "./stories.mjs";
const get = (f) => JSON.parse(read("datasets/" + f + ".json"));
const esc = (v) =>
  String(v)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const fmt = (v) => v.toLocaleString("en-US", { maximumFractionDigits: 3 });
const spend =
  "administration defense science development welfare community retirement obligations other"
    .split(" ")
    .map((k) => "tw-" + k);
export function studio(a, en, site) {
  const { series: S, store: D, nav, t, addPage, root, names, topics } = a,
    list = Object.values(S),
    l = +en;
  const taiwan = JSON.parse(read("population.json")).regions.slice(1),
    codes = Object.keys(get("countries")).filter((c) => c !== "WLD"),
    areas = [...taiwan, ...codes];
  const route = (id) =>
    taiwan.includes(id)
      ? "places/tw-" + (taiwan.indexOf(id) + 1) + ".html"
      : "places/" + id.toLowerCase() + ".html";
  const placeLinks = Object.fromEntries(areas.map((id) => [id, route(id)]));
  const groups = stories.map(([slug, z, e, keys]) => ({
    slug,
    name: t(z, e),
    keys: keys.split(" ").map((k) => "tw-" + k),
  }));
  const rootPath = en ? "en/" : "";
  const pack = {
    series: Object.fromEntries(
      list.map(
        ({
          key,
          title,
          area,
          unit,
          topic,
          def: place,
          href,
          source,
          url,
          date,
          freq,
        }) => [
          key,
          {
            key,
            title,
            area,
            unit,
            topic,
            place,
            href,
            source,
            url,
            date,
            freq,
          },
        ],
      ),
    ),
    names,
    placeLinks,
    groups,
    spend,
    topics: Object.fromEntries(
      Object.entries(topics).map(([k, v]) => [k, v[l]]),
    ),
  };
  write(
    rootPath + "library.js",
    "window.catalogData=" +
      JSON.stringify(pack).replaceAll("<", "\\u003c") +
      ";\n",
  );
  const scripts = (mode, prefix = "") =>
    `<script src="${prefix}library.js?v=3" defer></script>${mode === "visuals" ? `<script src="${prefix + root}datasets/outline.js" defer></script>` : ""}<script data-root="${prefix + root}" src="${prefix + root}studio.js?v=${prefix ? 3 : 4}" defer></script>${mode ? `<script src="${prefix + root + mode}.js?v=4" defer></script>` : ""}`;
  const hero = [
    [
      "stories",
      "生活議題",
      "Everyday questions",
      "從問題開始查",
      "Start with a question",
    ],
    [
      "visuals",
      "圖表探索",
      "Visual explorer",
      "地圖、排名、資金流向",
      "Maps, ranks and flows",
    ],
    [
      "places",
      "地區比較",
      "Place profiles",
      "從台灣縣市到世界各地",
      "Regions and economies",
    ],
    [
      "network",
      "數據知識圖譜",
      "Indicator graph",
      "從一個指標追到下一個",
      "Follow related indicators",
    ],
    [
      "audit",
      "檢查數據說法",
      "Check a claim",
      "換基準、算通膨、做圖卡",
      "Check baselines and prices",
    ],
    [
      "dashboard",
      "我的儀表板",
      "My dashboard",
      "收藏、排列、分享",
      "Save, arrange and share",
    ],
  ];
  const tiles = `<div class="launchGrid">${hero.map(([id, z, e, sz, se], i) => `<a href="${id}.html"><i>0${i + 1}</i><span><b>${t(z, e)}</b><small>${t(sz, se)}</small></span></a>`).join("")}</div>`;
  a.catalog = a.catalog.replace(
    '<div id="indexLab"',
    tiles + '<div id="indexLab"',
  );
  const extra = (prefix) =>
    `<div class="studioNav">${hero
      .filter(([id]) => !["visuals", "stories", "dashboard"].includes(id))
      .map(([id, z, e]) => `<a href="${prefix + id}.html">${t(z, e)}</a>`)
      .join("")}</div>`;
  for (const page of a.pages) {
    if (page.dataset) {
      const d = page.dataset;
      page.body = page.body.replace(
        '<section class="lab" id="analysis">',
        `<div class="choices"><a href="../../network.html#focus=${d.key}">${t("追蹤相關指標", "Explore connections")}</a><a href="../../dashboard.html#add=${d.key}" id="saveMetric">${t("加入儀表板", "Add to dashboard")}</a><a href="../../audit.html#key=${d.key}" id="auditMetric">${t("檢查起點與變化", "Check the baseline")}</a>${d.key.startsWith("global-") ? `<a href="../../visuals.html#v=world&key=${d.key}">${t("在世界地圖查看", "Show on world map")}</a>` : ""}</div><section class="lab" id="analysis">`,
      );
    } else if (page.id === "verify")
      page.body = page.body.replace(
        '<section class="lab',
        `<a class="more" href="audit.html">${t("換個起始年份，看結論會不會變", "Change the start year to check a claim")}</a><section class="lab`,
      );
  }
  function mini(data) {
    const arr = Object.values(data).slice(-18),
      lo = Math.min(...arr),
      range = Math.max(...arr) - lo || 1;
    if (arr.length < 2) return "";
    return `<svg viewBox="0 0 144 32" aria-hidden="true"><polyline points="${arr.map((n, i) => [(i * 144) / (arr.length - 1), 29 - (26 * (n - lo)) / range].map((v) => v.toFixed(1)).join(",")).join(" ")}"/></svg>`;
  }
  const metric = (key, place = S[key].def, prefix = "../") => {
    const r = S[key],
      data = D[key][place],
      stamp = Object.keys(data).at(-1);
    return `<a class="measure" href="${prefix + r.href}#APlace=${encodeURIComponent(place)}"><small>${topics[r.topic][l]} · ${stamp}</small><strong>${esc(r.title)}</strong><b>${fmt(data[stamp])} <small>${r.unit}</small></b>${mini(data)}<small>${esc(names[place])} · ${esc(r.source)}</small></a>`;
  };
  const topicMenu = (records) =>
    `<div class="choices topicTabs"><button aria-pressed="true" data-cat="">${t("全部", "All")}</button>${[...new Set(records.map((k) => S[k].topic))].map((k) => `<button data-cat="${k}">${topics[k][l]}</button>`).join("")}</div>`;
  const storyGrid = `<div class="storyGrid">${stories.map(([slug, z, e, ks, sz, se], i) => `<a href="stories/${slug}.html"><small>${String(i + 1).padStart(2,"0")} ／ ${topics[S[groups[i].keys[0]].topic][l]}</small><strong>${t(z, e)}</strong><p>${t(sz, se)}</p>${mini(D[groups[i].keys[0]][S[groups[i].keys[0]].def])}</a>`).join("")}</div>`;
  const intro = (id) => nav(id) + extra("");
  addPage(
    "stories",
    t("從日常問題找數據", "Everyday questions in data"),
    t(
      "先選想釐清的問題，再核對數字怎麼算。",
      "Start with a question, then check how the figures are measured.",
    ),
    intro("stories") + storyGrid,
  );
  for (const [
    i,
    [slug, z, e, ks, sz, se, how, howEn, limit, limitEn, tool, toolZ, toolE],
  ] of stories.entries()) {
    const { keys, name } = groups[i],
      k = keys[0],
      r = S[k],
      v = D[k][r.def],
      date = Object.keys(v).at(-1),
      prev = String(+date.slice(0, 4) - 1) + date.slice(4),
      vs = v[prev];
    const change =
      vs === undefined
        ? ""
        : `<p>${prev}　${fmt(vs)} → ${date}　${fmt(v[date])} ${r.unit}　·　${t("差額", "Change")} ${fmt(v[date] - vs)} ${r.unit === "%" ? t("個百分點", "percentage points") : r.unit}</p>`;
    const link =
      tool === "monitor" || tool === "verify" ? tool : "tools/" + tool;
    addPage(
      "stories/" + slug,
      name,
      t(sz, se),
      nav("stories", "../") +
        explorer(slug,a) +
        `<section class="lab"><a href="../stories.html">← ${t("生活議題", "Everyday questions")}</a><h2>${r.title} · ${date}</h2>
 <strong class="bigFigure">${fmt(v[date])} <small>${r.unit}</small></strong>${change}
 <p>${t(how, howEn)}</p><div class="readingLab">${t(limit, limitEn)}</div>
 <div class="choices">${slug === "living" ? `<a href="../tools/renttw.html">${t("查租金分布", "Look up local rents")}</a>` : ""}${slug === "spending" ? `<a href="../tools/finaltw.html">${t("查決算原文", "Review the public accounts")}</a>` : ""}<a href="../compare.html#A=${k}&B=${keys[1]}">${t("一起比較", "Compare both")}</a><a href="../audit.html#key=${k}">${t("檢查時間範圍", "Check the dates")}</a><a href="../network.html#focus=${k}">${t("開啟知識圖譜", "Explore relationships")}</a><a href="../${link}.html">${t(toolZ, toolE)}</a>
 <a href="../${slug === "living" ? "places.html" : slug === "spending" ? "visuals.html#v=flow" : "dashboard.html#items=" + keys.join(",")}">${slug === "living" ? t("比較縣市", "Compare regions") : slug === "spending" ? t("看支出流向", "Explore spending flows") : t("打開整組圖表", "View dashboard")}</a></div></section>
 <div class="measureGrid">${keys.map((k) => metric(k)).join("")}</div><section class="lab"><h2>${t("核對原始來源", "Check original sources")}</h2>${[...new Map(keys.map((k) => [S[k].url, S[k]])).values()].map((r) => `<a class="more" href="${esc(r.url)}">${esc(r.source)} · ${esc(r.title)}</a>`).join("")}</section>`,
      { article: true },
    );
  }
  const directory = (ids) =>
    ids
      .map(
        (c) =>
          `<a href="${route(c)}" data-place="${esc(names[c])} ${c}">${esc(names[c])}</a>`,
      )
      .join("");
  const select = (id, label) =>
    `<label>${label}<select id="${id}"></select></label>`;
  addPage(
    "places",
    t("縣市和各國統計", "Regional and country profiles"),
    t(
      "選兩個地區，核對同一指標、同一時期的數字。",
      "Compare places using the same indicator and the same year.",
    ),
    intro("places") +
      `<section class="lab" id="placeCompare"><div class="choices"><button data-scope="tw">${t("台灣縣市", "Taiwan regions")}</button><button data-scope="global">${t("各國與經濟體", "Economies")}</button></div><div class="pair">${select("regionA", t("地區 A", "Place A"))}${select("regionB", t("地區 B", "Place B"))}</div><div id="matches"></div></section><section class="lab"><input type="search" id="placeSearch" placeholder="${t("搜尋地區或三碼代號", "Find a region or ISO code")}" aria-label="${t("搜尋地區", "Find a place")}"><h2>${t("台灣縣市", "Taiwan regions")}</h2><div class="placesList">${directory(taiwan)}</div><h2>${t("各國與經濟體", "Countries and economies")}</h2><div class="placesList">${directory(codes.sort((x, y) => names[x].localeCompare(names[y], en ? "en" : "zh-Hant")))}</div></section>` +
      scripts(),
  );
  for (const c of areas) {
    const local = taiwan.includes(c),
      n = names[c],
      active = list.filter((r) => D[r.key][c]).map((r) => r.key);
    const k = local ? "tw-density" : "global-population",
      v = D[k][c] || D[active[0]][c],
      date = Object.keys(v).at(-1);
    const title = t(n + "統計資料", n + " in numbers");
    const sub = t(
      `${n}有 ${active.length} 項統計，點選數字查看年份和來源。`,
      `Explore ${active.length} indicators for ${n}, with reporting dates and source links.`,
    );
    const preferred = local
      ? [
          "tw-density",
          "tw-annual-rate",
          "tw-bed-rate",
          "tw-primary-students",
          "tw-mortgage",
          "tw-physicians",
        ]
      : [
          "global-population",
          "global-gdp",
          "global-gdp-per-capita",
          "global-life",
          "global-internet",
          "global-growth",
        ];
    const order = [
      ...new Set([...preferred.filter((k) => active.includes(k)), ...active]),
    ];
    addPage(
      route(c).slice(0, -5),
      title,
      sub,
      nav("places", "../") +
        `<section class="lab regionalProfile"><div class="choices"><a href="../places.html#left=${encodeURIComponent(c)}">${t("與其他地區比較", "Compare with a place")}</a><a href="../${local ? "map.html#region=" + (taiwan.indexOf(c) + 1) : "visuals.html#v=world&area=" + c}">${t("地圖", "Map")}</a></div>
 <h2>${t("近期數據", "Recent figures")} · ${esc(n)}</h2><div class="measureGrid">${order
   .slice(0, 6)
   .map((k) => metric(k, c))
   .join("")}</div>
 <h2>${t("全部指標", "All indicators")}</h2>${topicMenu(order)}<div class="labscroll"><table><thead><tr><th>${t("指標", "Indicator")}</th><th>${t("統計期", "Period")}</th><th>${t("數值", "Value")}</th></tr></thead><tbody>${order
   .map((k) => {
     const s = S[k],
       d = D[k][c],
       stamp = Object.keys(d).at(-1);
     return `<tr data-row="${s.topic}"><td><a href="../${s.href}#APlace=${encodeURIComponent(c)}">${esc(s.title)}</a></td><td>${stamp}</td><td>${fmt(d[stamp])} ${s.unit}</td></tr>`;
   })
   .join("")}</tbody></table></div></section>` +
        scripts(null, "../"),
      { article: true },
    );
  }
  for (const [id, z, e, sz, se] of hero
    .slice(1)
    .filter((r) => r[0] !== "places")) {
    const legend = {
      visuals: t(
        "選一種圖，查看資料的分布或變化。",
        "Choose a chart to explore changes or distributions.",
      ),
      network: t(
        "點節點展開分支，保留探索路徑。",
        "Expand branches without losing your path.",
      ),
      audit: t(
        "改變時間起點，檢查同一組數字能說明什麼。",
        "Test how the starting date changes a claim.",
      ),
      dashboard: t(
        "把常看的指標放在一起。儲存在這台裝置。",
        "Keep frequently used charts together on this device.",
      ),
    };
    addPage(
      id,
      t(z, e),
      legend[id],
      intro(id) +
        `<section id="${id}" class="lab studioPanel"><h2>${t(sz, se)}</h2></section>` +
        scripts(id === "visuals" ? id : "research"),
    );
  }
  const checks = get("checks"),
    log = Object.values(checks),
    last = log.at(-1),
    history = get("changes");
  const health = `<details class="quality"><summary>${t("來源檢查紀錄與異常變化", "Source checks and unusual changes")}</summary><p>${t("最近", "Last")} ${log.length} ${t("個檢查日，按通過的指標次數計算成功率。修訂與可疑變動都需要回看原表。", "check days. Rates count successful indicator checks. Review revisions and unusual changes against the source.")}</p>
<div class="labscroll"><table><tbody>${Object.keys(last.sources)
    .map((host) => {
      const arr = log.map((r) => r.sources[host]).filter(Boolean),
        pct =
          (100 * arr.reduce((s, v) => s + v[0], 0)) /
          arr.reduce((s, v) => s + v[1], 0);
      return `<tr><td>${host}</td><td>${last.sources[host].join(" / ")}</td><td>${pct.toFixed(1)}%</td><td>${arr.map(([n, total]) => (n === total ? "●" : "△")).join("")}</td></tr>`;
    })
    .join("")}</tbody></table></div>
<p>${t("最近一期增減偏離過去最多十二次變動的中位數超過六倍中位絕對偏差。只提示複查，不能據此判定資料錯誤。", "Latest change is more than six median absolute deviations from the median of up to twelve preceding changes. This is a review cue, not proof of error.")}</p>
${Object.entries(last.flags)
  .map(
    ([k, [c, d, v, w]]) =>
      `<a class="more" href="${S[k].href}">${esc(S[k].title)} · ${names[c]} · ${d}　${fmt(v)} → ${fmt(w)} ${S[k].unit}</a>`,
  )
  .join("")}</details>
<div class="choices"><a href="feed.xml">RSS</a><a href="${root}datasets/checks.json">JSON</a><a href="${root}datasets/changes.csv">CSV</a></div>`;
  const updates = a.pages.find((p) => p.id === "updates");
  updates.body = updates.body.replace(
    '<div class="labscroll history">',
    health + '<div class="labscroll history">',
  );
  if (!en)
    write(
      "datasets/changes.csv",
      "date,indicator,added,revised\n" +
        history.map((r) => r.join(",")).join("\n") +
        "\n",
    );
  write(
    rootPath + "feed.xml",
    `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>OSINT Lab · ${t("指標更新", "Data updates")}</title><link>${site + rootPath}updates.html</link><description>${t("新發布與修訂", "Releases and revisions")}</description>${[
      ...new Set(history.map((r) => r[0])),
    ]
      .reverse()
      .slice(0, 30)
      .map(
        (d) =>
          `<item><guid isPermaLink="false">osint-${rootPath + d}</guid><title>${d} · ${t("資料異動", "Indicator updates")}</title><link>${site + rootPath}updates.html</link><description>${history
            .filter((r) => r[0] === d)
            .map(([, k, n, c]) => esc(S[k].title) + " (+" + n + ", Δ" + c + ")")
            .join(" · ")}</description></item>`,
      )
      .join("")}</channel></rss>`,
  );
}

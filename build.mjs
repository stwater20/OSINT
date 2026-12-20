import { mkdirSync, readFileSync, writeFileSync as writeFile } from "node:fs";
import { sections } from "./sections.mjs";
import { groups, sources, links, chapters, framework } from "./catalog.mjs";
import { guides } from "./guides.mjs";
import {
  questions,
  intents,
  directIntents,
  everyday,
  queryLanguage,
} from "./questions.mjs";
import { lab } from "./lab.mjs";
import { extras } from "./extras.mjs";
import { charts } from "./charts.mjs";
import howTo from "./reading.js";
import icon from "./icons.js";
import { execFileSync } from "node:child_process";
import { prepare, translate, scripts } from "./i18n/english.mjs";
const en = process.argv.includes("--english");
if (en) prepare();
const output = en ? "en/" : "";
const site = "https://" + readFileSync("CNAME", "utf8").trim() + "/";
const base = site + output;
const analytics = lab(en);
import { studio } from "./studio.mjs";
extras(analytics);
studio(analytics, en, site);
function write(file, html, custom = "") {
  if (en) {
    html = translate(html)
      .replaceAll("｜", " · ")
      .replaceAll("。", ". ")
      .replaceAll("？", "?")
      .replaceAll("「", "“")
      .replaceAll("」", "”")
      .replaceAll("（", " (")
      .replaceAll("）", ")")
      .replaceAll("，", ", ");
    html = html.replace(
      /(src|href|xlink:href)="((?:\.\.\/)*)(assets\/tide.webp|mark.svg|FRAMEWORK-LICENSE.txt|icons.js|reading.js|style.css)/g,
      '$1="../$2$3',
    );
  }
  html = html.replace("<!--LAB-->", () => custom);
  writeFile(output + file, html.replace(/[ \t]+$/gm, ""));
}
const nav = {
  index: "找工具",
  framework: "分類總覽",
  charts: "數據圖表",
  learn: "查詢教學",
  cases: "每日挑戰",
  desk: "查證筆記",
  ai: "問 AI",
};
const urls = [];
const esc = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
const button = (id, img, title) =>
  `<button type="button" id="${id}" aria-label="${title}" title="${title}">${icon(img)}</button>`;
const art = readFileSync("sky.svg", "utf8");
const stars =
  '<div class="stars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>';
for (const [, , steps] of guides)
  for (const [id] of steps)
    if (!sources.some((r) => r.id === id)) throw Error("Guide source " + id);
// Guide numbers are permanent URLs. Both views use the same display order.
const taiwanGuides = guides
  .map(([, , steps], i) =>
    sources.find((r) => r.id === steps[0][0]).group >= 6 ? i + 1 : null,
  )
  .filter(Boolean);
const guideOrder = {
  global: guides
    .map((_, i) => i + 1)
    .filter((n) => !taiwanGuides.includes(n) || [7, 8].includes(n)),
  taiwan: [
    ...taiwanGuides.filter((n) => n > 8),
    ...taiwanGuides.filter((n) => n <= 8),
  ],
};
for (const intent of everyday)
  if (intent.guide && !guides[intent.guide - 1])
    throw Error("Unknown guide " + intent.guide);
const hints = [
  ["以圖搜圖", "衛星", "公司登記", "網頁時光機"],
  ["立委投票", "質詢影片", "預算凍結", "房價"],
];
function page(id, title, desc, inner = "", question = null, labPage = null) {
  const root = "../".repeat(id.split("/").length - 1),
    custom =
      labPage?.body ||
      (id === "charts"
        ? analytics.catalog
        : id === "desk"
          ? analytics.nav("none")
          : ""),
    section = question
      ? question.original
        ? "分類總覽"
        : question.group >= 6
          ? "台灣資料"
          : "全球資料"
      : "";
  const directory = !inner,
    tw = id === "taiwan" || question?.group >= 6,
    current = labPage
      ? "charts"
      : question?.original
        ? "framework"
        : directory || question
          ? "index"
          : id;
  const url = base + (id === "index" ? "" : id + ".html");
  urls.push(url);
  const route = id === "index" ? "" : id + ".html";
  const other = root + (en ? "../" : "en/") + route;
  const full = (question ? question.topic + "｜" : "") + title + "｜OSINT Lab";
  const json = {
    "@context": "https://schema.org",
    "@type": directory ? "CollectionPage" : "WebPage",
    name: full,
    url,
    description: desc,
    inLanguage: en ? "en" : "zh-Hant",
  };
  if (labPage?.article) json["@type"] = "CollectionPage";
  if (labPage?.dataset) {
    const d = labPage.dataset;
    Object.assign(json, {
      "@type": "Dataset",
      dateModified: d.date,
      creator: { "@type": "Organization", name: d.source, url: d.url },
      isBasedOn: d.url,
      variableMeasured: d.title,
      distribution: {
        "@type": "DataDownload",
        contentUrl: site + "datasets/" + d.key + ".json",
        encodingFormat: "application/json",
      },
      measurementTechnique: d.note,
      temporalCoverage:
        d.from.replace(/-Q./, "") + "/" + d.to.replace(/-Q./, ""),
    });
  }
  if (question)
    json.breadcrumb = {
      "@type": "BreadcrumbList",
      itemListElement: [
        ["OSINT Lab", base],
        [
          section,
          base +
            (question.original
              ? "framework.html"
              : tw
                ? "taiwan.html"
                : "#topics"),
        ],
        [title, url],
      ].map(([name, item], i) => ({
        "@type": "ListItem",
        position: i + 1,
        name,
        item,
      })),
    };
  if (question?.resource) {
    const r = question.resource;
    json.mainEntity = {
      "@type": "WebSite",
      name: r.name,
      url: r.url,
      description: r.task,
    };
    json.breadcrumb.itemListElement.splice(2, 0, {
      "@type": "ListItem",
      position: 3,
      name: r.topic,
      item: base + "topics/" + question.slug + ".html",
    });
    json.breadcrumb.itemListElement[3].position = 4;
  } else if (question?.steps) {
    json.mainEntity = {
      "@type": "ItemList",
      itemListElement: question.steps.map(([id, note], index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: sourceById.get(id).name,
        description: note,
        url: base + toolHref(sourceById.get(id)),
      })),
    };
  } else if (directory || question)
    json.mainEntity = {
      "@type": "ItemList",
      itemListElement: (question?.original
        ? chapterSources(question).all
        : sources.filter((r) =>
            question ? r.topic === question.topic : r.group >= 6 === tw,
          )
      ).map((r, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: r.name,
        url: base + toolHref(r),
      })),
    };
  write(
    id + ".html",
    `<!doctype html>
<html lang="${en ? "en" : "zh-Hant"}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(full)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${url}"><link rel="alternate" hreflang="en" href="${site}en/${route}"><link rel="alternate" hreflang="zh-Hant" href="${site}${route}">
<meta property="og:type" content="website"><meta property="og:title" content="${esc(full)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${base}${tw ? "taiwan-" : ""}share.png?v=16"><meta property="og:locale" content="${en ? "en_US" : "zh_TW"}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${root}mark.svg?v=16"><link rel="preload" href="${root}assets/tide.webp" as="image"><link rel="stylesheet" href="${root}style.css?v=${id === "charts" ? 18 : 16}">${custom || directory ? `<link rel="stylesheet" href="${root}${en ? "../" : ""}lab.css?v=3">` : ""}
${custom ? `<link rel="stylesheet" href="${root}${en ? "../" : ""}studio.css?v=${root ? 3 : 4}"><link rel="alternate" type="application/rss+xml" title="OSINT Lab" href="${root}feed.xml">` : ""}<script type="application/ld+json">${JSON.stringify(json).replaceAll("<", "\\u003c")}</script><script defer src="${root}icons.js?v=16"></script><script defer src="${root}app.js?v=16"></script>${directory || id === "desk" ? '<script defer src="projects.js?v=20"></script>' : ""}${directory ? '<script defer src="reading.js?v=16"></script><script defer src="explore.js?v=20"></script>' : ""}</head>
<body class="${labPage ? "labPage" : question ? "question" : id} ${directory ? "directory" : "inside"}">
<header><div class="wrap"><a class="brand" href="${root || "./"}"><img src="${root}mark.svg?v=16" width="35" alt="">OSINT Lab</a>
<nav id="nav">${Object.entries(nav)
      .map(
        ([k, n]) =>
          `<a href="${root}${k === "index" ? "./" : k + ".html"}" ${k === current ? 'aria-current="page"' : ""}>${n}</a>`,
      )
      .join("")}</nav>
<div class="end"><a id="language" href="${other}" hreflang="${en ? "zh-Hant" : "en"}" lang="${en ? "zh-Hant" : "en"}" aria-label="${en ? "Traditional Chinese" : "English"}">${en ? "&#32321;&#20013;" : "EN"}</a>${button("motion", "pause", "暫停動態")}<a class="coffee" title="透過 SecTools.tw 支持網站維護與資料整理" href="${en ? "https://sectools.tw/en/support" : "https://sectools.tw/support"}" target="_blank" rel="noopener sponsored">${icon("coffee")}小額贊助</a><button id="menu" aria-expanded="false" aria-controls="nav" aria-label="選單">${icon("menu")}</button></div></div></header>
<main><section class="sky"><div class="art" aria-hidden="true">${art.replace("assets/tide.webp", root + "assets/tide.webp")}</div>${stars}<div class="light"></div><div class="wrap"><div class="intro">
${question ? `<div class="topicLabel">${question.topic}</div>` : `<h1>${directory ? (tw ? "台灣公開資料" : "開源情報探索") : id === "contribute" ? "推薦工具與回報問題" : labPage?.heading || (labPage ? title.split(/[｜·]/)[0].trim() : nav[id] || "資料來源與授權")}</h1>`}
${
  directory
    ? `<p class="searchTip">${tw ? "查政府紀錄，跟著步驟做。" : "找網站，也教你怎麼查。"}</p><form id="search" role="search">${icon("search")}<input id="query" type="search" autocomplete="off" aria-label="搜尋全部 ${sources.length} 筆資源" placeholder="${tw ? "公司有違反勞基法嗎？" : "這張照片最早在哪裡出現？"}"><button>搜尋</button></form>
<div class="quick">熱門搜尋${hints[+tw].map((s) => "<button>" + s + "</button>").join("")}</div>`
    : `<p>${question ? question.original?.name || groups[question.group][0] + " · 查詢指南" : labPage?.short || desc}</p>`
}
</div></div></section>
${directory ? catalog(tw) + questionList(tw) : '<section class="wrap content"><!--LAB-->' + inner + "</section>"}
</main>
<footer class="wrap"><a href="https://sectools.tw/">© SecTools.tw</a><span>${tw ? "民間整理，資料以各機關公告為準。" : "僅使用公開來源，分享前請移除個資。"}</span><a href="${root}license.html">資料來源與授權</a><a href="https://github.com/stwater20/OSINT">GitHub</a><a href="${root}contribute.html">推薦工具與回報</a></footer></body></html>`,
    custom,
  );
}
function catalog(tw) {
  const position = new Map(),
    counts = new Map();
  for (const r of sources) {
    const rank = counts.get(r.group) || 0;
    position.set(r, rank);
    counts.set(r.group, rank + 1);
  }
  const ordered = [...sources].sort(
    (a, b) => position.get(a) - position.get(b),
  );
  return `<div class="wrap workspace" id="workspace">
<aside class="panel" id="shelf">
<div class="tabs"><a href="./" ${!tw ? 'aria-current="page"' : ""}>全球資料</a><a href="taiwan.html" ${tw ? 'aria-current="page"' : ""}>台灣資料</a><button id="favs" aria-pressed="false">${icon("bookmark")}收藏</button></div>
<div class="bar"><h2 id="result" aria-live="polite">資源目錄</h2><button id="reset" hidden>重設</button><select id="access" aria-label="篩選來源或使用方式"><option value="">使用方式</option><optgroup label="篩選條件"><option value="simple">入門工具</option><option value="free">標示免費</option><option value="account">需帳號</option></optgroup><optgroup label="來源"><option value="framework">原站收錄</option><option value="local">本站補充</option></optgroup><optgroup label="使用方式"><option value="api">提供 API</option>${[...new Set(sources.map((r) => r.access))].map((a) => `<option>${a}</option>`).join("")}</optgroup></select></div>
<div id="searchHelp" hidden></div><a id="match" hidden></a><div class="scroll" id="list">
${ordered
  .map(
    (
      r,
    ) => `<article data-id="${r.id}" class="${groups[r.group][2]}" ${r.group >= 6 !== tw ? "hidden" : ""}>
<span class="tile">${icon(r.icon)}</span>
<div><button class="info" aria-label="怎麼用 ${esc(r.name)}"><b>${esc(r.name)}</b><span>${esc(r.task)}</span></button>
<small class="meta"><button class="howLink">怎麼查</button><a class="direct" href="${esc(r.url)}" aria-label="開啟 ${esc(r.name)}" target="_blank" rel="noopener noreferrer">開網站</a><a class="sourceType" href="${toolHref(r)}">${r.fallback ? r.check : r.access === "網頁" ? r.topic : r.access}</a></small></div>
<button class="star" aria-label="收藏${esc(r.name)}" aria-pressed="false">${icon("bookmark")}</button></article>`,
  )
  .join("\n")}
<div id="empty" hidden></div><a id="suggestResource" href="contribute.html">找不到合適的來源？推薦工具</a></div></aside>
<section id="map" class="panel" aria-label="知識圖譜">
<div class="bar"><div class="modes" role="group" aria-label="探索方式"><button data-mode="graph" aria-pressed="true">${icon("network")}知識圖譜</button><button data-mode="tree" aria-pressed="false">${icon("list")}看分類</button><button data-mode="guide" aria-pressed="false">${icon("book")}跟著查</button></div><button id="back" hidden>${icon("back")}返回</button><div class="controls">${button("minus", "minus", "縮小")}<button id="scaleLabel" title="還原為 100%" aria-label="還原為百分之百">100%</button>${button("plus", "plus", "放大")}${button("fit", "fit", "顯示全圖")}<span></span>${button("expand", "expand", "放大畫布")}</div></div>
<div id="graphTrail" role="group" aria-label="圖譜探索路徑" hidden></div>
<div id="taxonomy" hidden role="group" aria-label="分類依據"><button data-mode="tree">本站分類</button><button data-mode="framework">OSINT Framework</button></div>
<div id="outline" hidden></div><div id="viewport"><div id="world"></div></div>
<div class="paging" hidden><button id="prevPage">上一頁</button><span></span><button id="nextPage">下一頁</button></div>
<div id="mapHint">點選分類或資源探索關聯</div>
<span role="status" id="graphNotice"></span><div id="graphActions" hidden>
<button id="addTool">${icon("plus")}加工具</button>
<button id="suggest" aria-pressed="true">${icon("network")}<span>下一步</span></button>
<button id="recenter" aria-label="定位目前工具" title="定位目前工具">${icon("locate")}</button>
<span id="graphCount" aria-live="polite"></span>
<button id="recordNode" aria-label="儲存查詢筆記" title="儲存查詢筆記">${icon("file")}<span>記錄</span></button><button id="library">${icon("folder")}我的圖譜</button>
<button id="shareWalk">${icon("share")}分享</button>
</div>
</section>
<dialog id="canvasDialog" aria-label="放大的知識圖譜"></dialog>
<dialog id="graphDialog" aria-labelledby="panelTitle"><div class="dialogHead"><h2 id="panelTitle"></h2>${button("closeDialog", "close", "關閉")}</div><div id="panelContent"></div></dialog>

<section class="panel" id="detail" aria-label="資源說明" hidden></section>
</div><script type="application/json" id="records">${JSON.stringify({ metrics: Object.values(analytics.series).map((r) => [r.area + " · " + r.title, r.href, r.keywords + " " + r.key]), sources, groups, links, guides, guideOrder, intents, directIntents, everyday, ...queryLanguage[en ? "en" : "zh"], chapters: chapters.map(({ original, ...c }) => ({ ...c, english: original.name })) }).replaceAll("<", "\\u003c")}</script>`;
}
function questionList(tw) {
  const items = questions.filter((q) => q.group >= 6 === tw);
  const topicLinks = (list) =>
    `<div class="questionLinks">${list.map((q) => `<a href="topics/${q.slug}.html" class="${groups[q.group][2]}"><span>${q.topic}</span>${q.title}${icon("next")}</a>`).join("")}</div>`;
  if (tw) {
    const lessons = guideOrder.taiwan.map((n) => {
      const [title, , steps] = guides[n - 1];
      const r = sourceById.get(steps[0][0]);
      return `<a class="lesson ${groups[r.group][2]}" href="guides/${n}.html"><span class="tile">${icon(r.icon)}</span><div><small>${r.topic} · ${steps.length} 步</small><strong>${title}</strong></div>${icon("next")}</a>`;
    });
    return `<section class="wrap qa twQA" id="tutorials"><div class="qaHeading"><h2>台灣查詢教學</h2><a href="#topics">${items.length} 個主題 · ${sources.filter((r) => r.group >= 6).length} 個來源 ${icon("next")}</a></div>
    <div class="choices"><a href="stories/procurement.html">${en ? "Search tenders" : "查政府標案"}</a><a href="stories/transactions.html">${en ? "Property prices" : "查實價登錄"}</a><a href="stories.html">${en ? "Everyday questions" : "查生活議題"}</a><a href="network.html">${en ? "Indicator graph" : "數據知識圖譜"}</a><a href="map.html">${en ? "Explore the population map" : "看各縣市人口地圖"}</a><a href="compare.html">${en ? "Compare home prices and pay" : "比較房價與薪資"}</a><a href="monitor.html">${en ? "Power and water levels" : "看發電與水庫水位"}</a></div>
    <div class="lessonGrid">${lessons.slice(0, 6).join("")}</div>
    <details><summary>更多查詢教學（${lessons.length - 6}）</summary><div class="lessonGrid">${lessons.slice(6).join("")}</div></details>
    <h2 id="topics">你想查什麼？</h2>${[10, 11, 6, 7, 8, 9].map((g) => `<h3 class="${groups[g][2]}">${icon(groups[g][1])}${groups[g][0]}</h3>${topicLinks(items.filter((q) => q.group === g))}`).join("")}</section>`;
  }
  return `<section class="wrap qa" id="topics"><div class="qaHeading"><h2>你想查什麼？</h2><a href="framework.html">OSINT Framework 全 33 類 ${icon("next")}</a></div>${topicLinks(items)}<h2>查證路線</h2><div class="questionLinks">${guideOrder.global
    .map(
      (n) =>
        `<a href="guides/${n}.html">${guides[n - 1][0]}${icon("next")}</a>`,
    )
    .join(
      "",
    )}<a href="taiwan.html#tutorials">台灣公開資料查詢教學${icon("next")}</a></div></section>`;
}
function topicPage(q) {
  const { group, topic, answer, example, title, slug, ids } = q,
    tw = group >= 6;
  const home = "../" + (tw ? "taiwan.html" : "");
  const tools = sources.filter((r) => r.topic === topic);
  tools.sort(
    (a, b) => (ids.indexOf(a.id) + 1 || 100) - (ids.indexOf(b.id) + 1 || 100),
  );
  const others = questions.filter((x) => x.group === group && x !== q);
  const trail = `<div class="crumb"><a href="../">OSINT Lab</a>${icon("next")}<a href="${home}#topics">${tw ? "台灣資料" : "全球資料"}</a>${icon("next")}${topic}</div>`;
  const list = tools
    .map(
      (r) =>
        `<section class="sourceNote ${groups[group][2]}"><h3><span class="tile">${icon(r.icon)}</span>${esc(r.name)}<small>${r.access}</small></h3><strong>${esc(r.task)}</strong>${howTo(r.tip)}<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${en ? "Open " : "前往"}${esc(r.short)}</a><a href="../${toolHref(r)}">怎麼用</a><a href="${home}#tool=${r.id}">在圖上接著查</a></section>`,
    )
    .join("");
  const lessons = tw
    ? guides
        .map(([label, , steps], i) =>
          steps.some(([id]) => tools.some((r) => r.id === id))
            ? `<a class="more" href="../guides/${i + 1}.html">逐步教學 · ${label}</a>`
            : "",
        )
        .filter(Boolean)
        .slice(0, 2)
        .join("")
    : "";
  const body = `${trail}<h1>${title}</h1><p>${answer}</p><div class="example"><b>試試這個例子</b><p>${example}</p></div>${topic === (en ? "Economy" : "人口經濟") ? '<a class="more" href="../charts.html">看各縣市人口變化圖</a>' : ""}${lessons}<h2>去哪裡查？</h2>${list}<h2>接著查</h2>${others.map((x) => `<a class="more" href="${x.slug}.html">${x.title}</a>`).join("")}<a class="more" href="${home}">搜尋其他工具</a>`;
  page("topics/" + slug, title, answer, body, q);
}
const toolHref = (r) => "tools/" + r.id + ".html";
const sourceById = new Map(sources.map((r) => [r.id, r]));
function categoryTree(nodes, tools, path = []) {
  if (!nodes.length) return "";
  return `<ul>${nodes
    .map((n) => {
      const next = [...path, n.name];
      const matches = tools.filter((t) =>
        t.branches?.includes(next.join(" / ")),
      );
      return `<li>${esc(n.name)} <small>${n.count}</small>${matches.map((t) => `<a href="#${t.id}">${esc(t.name)}</a>`).join("")}${categoryTree(n.children, tools, next)}</li>`;
    })
    .join("")}</ul>`;
}
const originals = sources.filter((r) => r.fw);
const chapterSources = (c) => {
  const selected = originals.flatMap((r) => {
    const paths = r.fw.paths.filter(([i]) => chapters[i] === c);
    return paths.length
      ? [
          {
            ...r,
            branches: paths.map(
              (p) => p.slice(1).join(" / ") || c.original.name,
            ),
          },
        ]
      : [];
  });
  const ids = new Set(selected.map((r) => r.id));
  const extra = c.ids
    .filter((id) => !ids.has(id))
    .map((id) => sourceById.get(id));
  const more = c.anchors
    .filter((id) => !ids.has(id) && !c.ids.includes(id))
    .map((id) => sourceById.get(id));
  return { selected, extra, more, all: [...selected, ...extra, ...more] };
};
const credits = `<p class="credits">分類與部分連結整理自 <a href="https://osintframework.com/">OSINT Framework</a>（<a href="https://github.com/lockfale/OSINT-Framework">原始專案</a>，<a href="FRAMEWORK-LICENSE.txt">MIT 授權</a>）。原站分類共 ${framework.count.toLocaleString("en-US")} 筆連結紀錄。本站收錄可供公開查證的來源，部分資安與個資主題改列防護及通報管道。</p>`;
function frameworkIndex() {
  return `<section class="fw">
<h2>你手上有什麼線索？</h2><a class="browseTopic" href="./#view=framework">查看完整分類 ${icon("next")}</a><p>試著輸入「電話」或「照片」，選一個最接近的問題。這裡依 OSINT Framework 整理成 33 類。也可以直接看<a href="taiwan.html">台灣公開資料</a>和<a href="./#topics">查詢指南</a>。</p>
<div class="fwSearch">${icon("search")}<input id="fwQuery" type="search" placeholder="試試看　電話、Email、IG、比特幣" aria-label="搜尋 33 個分類與工具"><span id="fwCount" aria-live="polite"></span></div>
<div class="fwGrid">${chapters
    .map((c, i) => {
      const tools = chapterSources(c).all;
      return `<a href="topics/${c.slug}.html" class="fwLink ${groups[c.group][2]}" data-terms="${esc(c.keywords + " " + c.original.children.map((x) => x.name).join(" ") + " " + tools.map((t) => [t.name, t.task, t.fw?.name, t.branches].join(" ")).join(" "))}"><span class="tile">${icon(groups[c.group][1])}</span><span><b>${c.topic}</b><small>${esc(c.original.name)}</small></span><em>${tools.length}</em>${icon("next")}<p>${c.title}</p></a>`;
    })
    .join(
      "",
    )}</div><p id="fwEmpty" hidden>沒有符合的分類。<a href="./">搜尋全部資源</a></p>${credits}</section>`;
}
function chapterPage(c) {
  const { slug, topic, title, answer, group, original } = c;
  const { selected, extra, more } = chapterSources(c);
  const sections = [
    ["OSINT Framework 收錄的工具", selected],
    ["本站補充", extra],
    ["換個來源再確認", more],
  ];
  const listing = sections
    .filter(([, rows]) => rows.length)
    .map(
      ([label, rows]) =>
        `<h2>${label} <small>${rows.length}</small></h2>${rows.map((r) => `<div class="reference" id="${r.id}"><div><a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.name)}</a><p>${esc(r.task)}</p><small>${esc(r.branches?.join(" · ") || new URL(r.url).hostname)} · ${r.access}${r.fallback ? " · " + r.check : ""}</small> <a class="toolInfo" href="../${toolHref(r)}">怎麼用</a></div><a href="../#tool=${r.id}" aria-label="查看 ${esc(r.name)} 的關聯">${icon("network")} 關聯</a></div>`).join("")}`,
    )
    .join("");
  const other = chapters.filter((x) => x.group === group && x !== c);
  const body = `<div class="crumb"><a href="../">OSINT Lab</a>${icon("next")}<a href="../framework.html">分類總覽</a>${icon("next")}${topic}</div>
<h1>${title}</h1><p>${answer}</p><a class="browseTopic" href="../#topic=${encodeURIComponent(topic)}">看「${topic}」的相關工具 ${icon("next")}</a>
<details class="referenceTree"><summary>對照原站分類 · ${original.count} 筆連結紀錄</summary>
<p>下方數字是原網站各分類的連結數，點工具名稱可跳到本站說明。本站選錄 ${selected.length} 筆，另補充 ${extra.length} 筆來源。若有存取限制，可在工具說明查看替代來源。</p>${categoryTree(original.children, selected) || esc(original.name)}</details>
${listing}<h2>接著查</h2>${other.map((x) => `<a class="more" href="${x.slug}.html">${x.title}</a>`).join("")}<a class="more" href="../framework.html">返回所有 33 類</a>${credits.replace("FRAMEWORK-LICENSE.txt", "../FRAMEWORK-LICENSE.txt")}`;
  page("topics/" + slug, title, answer, body, c);
}
const topicsByName = new Map(
  [...questions, ...chapters].map((q) => [q.topic, q]),
);

function relatedNotes(r) {
  const peers = new Map();
  function add(id, reason) {
    if (id !== r.id && !peers.has(id)) peers.set(id, reason);
  }
  if (r.fallback) add(r.fallback.alternate, "受限時可參考");
  for (const [a, b, why] of links) {
    if (a === r.id) add(b, why);
    else if (b === r.id)
      add(
        a,
        en || r.group >= 6 || sourceById.get(a).group >= 6
          ? sourceById.get(a).task
          : why,
      );
  }
  const c = chapters[r.chapter];
  if (c) {
    for (const p of r.fw?.paths || []) {
      const other = originals.filter((x) =>
        x.fw.paths.some((q) => JSON.stringify(q) === JSON.stringify(p)),
      );
      const start = other.indexOf(r);
      for (let j = 1; j <= Math.min(2, other.length - 1); j++)
        add(other[(start + j) % other.length].id, "同一原站分支");
    }
    for (const id of c.anchors) add(id, "延伸查詢");
    const pos = c.ids.indexOf(r.id);
    add(c.ids[(pos + 1) % c.ids.length], "同類工具");
  }
  return [...peers]
    .slice(0, 5)
    .map(([id, why]) => {
      const other = sourceById.get(id);
      return `<a class="toolLink" href="${id}.html"><span>${esc(why)}</span><b>${esc(other.name)}</b>${why === other.task ? "" : esc(other.task)}</a>`;
    })
    .join("");
}
function toolPage(r) {
  const q = topicsByName.get(r.topic),
    meta = r.fw;
  const origin = r.group >= 6 ? "../taiwan.html" : "../";
  const home = "../topics/" + q.slug + ".html",
    host = new URL(r.url).hostname;
  const head = `<div class="crumb"><a href="../">OSINT Lab</a>${icon("next")}<a href="${home}">${r.topic}</a>${icon("next")}工具說明</div>
 <h1>${esc(r.name)}</h1><p class="toolGoal">${esc(r.task)}</p>
 <div class="toolActions"><a class="primary" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">開啟網站 · ${esc(host)}</a><a href="${origin}#tool=${r.id}">${icon("network")} 在圖上接著查</a>${r.backup ? `<a href="${r.backup}" target="_blank" rel="noopener noreferrer">Oracle 官方下載備用頁</a>` : ""}</div>`;
  const caution = r.fallback
    ? `<div class="restriction">本站檢查結果為「${r.check}」。${r.fallback.note} <a href="${r.fallback.alternate}.html">查看 ${esc(sourceById.get(r.fallback.alternate).name)}</a></div>`
    : "";
  const attributes = [
    ["操作難度", r.review.level + " · " + r.review.reason],
    ["費用", r.review.cost],
    ["帳號", r.review.login],
    ["使用方式", r.review.install ? "需安裝" : r.access],
    [
      "原站標示",
      [
        meta?.api && "提供 API",
        meta?.localInstall && "需安裝",
        meta?.registration && "需註冊",
        { free: "免費", freemium: "部分付費", paid: "付費" }[meta?.pricing],
      ]
        .filter(Boolean)
        .join(" · "),
    ],
    ["英文說明", meta?.bestFor],
    ["需要提供", meta?.input],
    ["可以得到", meta?.output],
  ];
  const info = `<dl class="toolFields">${attributes
    .filter(([, v]) => v)
    .map(([name, v]) => `<dt>${name}</dt><dd>${esc(v)}</dd>`)
    .join("")}</dl>`;
  const branches = meta
    ? `<h2>OSINT Framework 收錄路徑</h2>${meta.paths.map(([i, ...parts]) => `<a class="more" href="../topics/${chapters[i].slug}.html#${r.id}">${esc([chapters[i].topic, ...parts].join(" › "))}</a>`).join("")} <a href="../license.html#framework">原始資料與 MIT 授權</a>`
    : '<a href="../license.html">本站補充來源</a>';
  const examples = guides
    .flatMap(([title, , steps], i) =>
      steps
        .filter(([id]) => id === r.id)
        .map(
          ([, text]) =>
            `<aside class="example"><a href="../guides/${i + 1}.html">${title}</a><p>${text}</p></aside>`,
        ),
    )
    .join("");
  const content = `<div class="toolContent">${head}${caution}
<h2>${r.tip ? "怎麼查？" : "查這類資料，先做什麼？"}</h2>${howTo(r.tip || q.answer)}
${["wayback", "exif", "tabula"].includes(r.id) ? `<a class="more" href="../workbench.html#${{ wayback: "archives", exif: "exif", tabula: "pdf" }[r.id]}">${en ? "Use the built-in tool" : "直接使用本站工具"}</a>` : ""}${r.id === "population" ? '<a class="more" href="../charts.html">看各縣市人口變化圖</a>' : ""}
${r.id==="price" ? `<a class="more" href="../stories/transactions.html">${en ? "Compare home sales and rents by region" : "按縣市比較買賣、預售與租賃"}</a>` : r.id==="tender" ? `<a class="more" href="../stories/procurement.html">${en ? "Search tender notices and award statistics" : "搜尋標案公告與決標統計"}</a>` : ""}${examples}<a class="more" href="${home}">${q.title}</a>
<details class="box"><summary>要付費或註冊嗎？</summary>${info}
 <p class="deskHint">「未確認」代表我們還沒查到相關說明。費用和登入要求可能會變動，請以網站目前的說明為準。</p></details>
 <div class="toolActions"><a href="${origin}#tool=${r.id}&compare=1">比較同類工具</a><a href="${r.review.peers[0]}.html">也可以試試 ${esc(sourceById.get(r.review.peers[0]).name)}</a></div>

 <h2>接著可以查什麼？</h2>${relatedNotes(r)}${branches}<a class="more" href="../contribute.html#tool=${r.id}">回報此工具的問題或更正使用限制</a></div>`;
  page(
    "tools/" + r.id,
    r.name + "｜" + r.task,
    r.name +
      "｜" +
      r.task +
      (/[？?!.]$/.test(r.task) ? " " : "。") +
      (r.tip || q.answer),
    content,
    { ...q, resource: r },
  );
}
function guidePage([title, intro, steps, warning], i) {
  const tw = sourceById.get(steps[0][0]).group >= 6,
    home = tw ? "../taiwan.html" : "../";
  const back = home + (tw ? "#tutorials" : "#view=guide");
  const path = new URLSearchParams({
    tool: steps.at(-1)[0],
    walk: steps.map(([id], j) => id + ":" + (j - 1)).join(","),
    at: String(steps.length - 1),
  });
  const body = `<div class="crumb"><a href="../">OSINT Lab</a>${icon("next")}<a href="${back}">${tw ? "台灣查詢教學" : "查證路線"}</a></div><h1>${title}</h1><p>${intro}</p>
 <div class="lessonBar"><a class="browseTopic" href="${home}#${esc(path.toString())}">在圖上看完整步驟 ${icon("next")}</a><span id="stepCount" role="status"></span></div>
 ${steps
   .map(([id, note], step) => {
     const r = sourceById.get(id);
     return `<section class="sourceNote"><h2>${step + 1}　${esc(r.name)}</h2>${howTo(note)}<a href="../${toolHref(r)}">怎麼用</a><a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">打開網站</a><label class="stepCheck"><input type="checkbox" data-progress="${id}">這一步查完了</label></section>`;
   })
   .join("")}
 <div class="example"><b>這些資料還不能告訴你什麼？</b><p>${warning}</p></div><a class="more" href="${back}">${tw ? "更多台灣查詢教學" : "回到互動路線"}</a>`;
  page("guides/" + (i + 1), title, intro + " " + warning, body, {
    topic: "查證路線",
    group: sourceById.get(steps[0][0]).group,
    steps,
  });
}
mkdirSync(output + "tools", { recursive: true });
mkdirSync(output + "guides", { recursive: true });
sources.forEach(toolPage);
guides.forEach(guidePage);

page(
  "contribute",
  "推薦工具與回報問題",
  "推薦公開查證工具、補充使用限制，或回報目錄中打不開的連結。",
  `<div class="contribution"><form class="box" id="recommend">
 <h2>整理一筆建議</h2><p>填入網址後，我們會先檢查是否已經收錄。請用任何人都能打開的公開網址，別貼個資或私人連結。</p>
 <label>建議類型<select name="kind"><option>推薦新工具</option><option>回報連結問題</option><option>更正工具說明</option></select></label>
 <label>工具名稱<input name="name" required maxlength="80"></label>
 <label>官方網址<input type="url" name="url" required maxlength="400" placeholder="https://example.org/"></label>
 <p id="duplicate" role="status"></p>
 <label>用途或遇到的問題<textarea required maxlength="500" name="detail" rows="4" placeholder="它能回答什麼問題？如果連結失效，請附上看到的錯誤訊息。"></textarea></label>
 <label>費用、登入限制或替代來源（選填）<input name="limits" maxlength="180"></label>
 <button class="primary">預覽建議</button></form>
 <aside class="box"><h2>我們怎麼挑工具？</h2><p>優先收錄有明確提供者、可解決具體查證問題，且有公開說明的來源。請指出適用的地區、費用與限制。</p><p>先預覽，再登入 GitHub 送出。送出後大家都看得到，網站管理員會先檢查內容。</p>
 <a href="https://github.com/stwater20/OSINT/issues" target="_blank" rel="noopener noreferrer">查看已提交的建議</a>
 <section id="proposal" hidden><h3>公開內容預覽</h3><pre></pre><a class="primary" target="_blank" rel="noopener noreferrer">前往 GitHub 確認</a></section>
 </aside></div><script type="application/json" id="directoryList">${JSON.stringify(sources.map(({ name, id, url }) => ({ name, id, url }))).replaceAll("<", "\\u003c")}</script>`,
);

page(
  "license",
  "資料來源與授權",
  "了解 OSINT Lab 的程式碼、圖文素材和 OSINT Framework 資料如何使用。",
  `<section class="box" id="code"><h2>使用本站程式碼</h2>
<p>OSINT Lab 的搜尋、知識圖譜、介面樣式與建置腳本等原創程式碼採 <a href="https://github.com/stwater20/OSINT/blob/main/LICENSE">MIT 授權</a>。你可以修改、散布或商用。複製程式碼或其中實質部分時，請保留著作權及授權聲明。</p>
<details class="provenance"><summary>OSINT Lab 程式碼授權全文</summary><pre lang="en">${esc(readFileSync("LICENSE", "utf8"))}</pre></details></section>
<section class="box" id="content"><h2>引用文章與使用圖像</h2><p>歡迎分享本站連結。原創繁中說明、案例、題庫、目錄選編、插畫、標誌和分享圖保留權利。即使出現在程式檔或產生的網頁中，這些內容也不在程式碼的 MIT 授權範圍內。</p><p>這不限制事實、單一網址或依法允許的使用。其他重製或轉載請先取得授權。程式碼授權不包含品牌或商標權。</p></section>
<section class="box" id="framework"><h2>OSINT Framework 原始資料</h2><p>分類與部分工具資料取自 Justin Nordine 的 <a href="https://osintframework.com/">OSINT Framework</a>。<a href="https://github.com/lockfale/OSINT-Framework/blob/08720d5b594cb7513d7ec81f8e70c400375a85fc/public/arf.json">此版本</a>含 ${framework.children.length} 個主分類、${framework.count.toLocaleString("en-US")} 筆連結紀錄。同一網址可能出現在多條路徑。</p><p>本站整理繁體中文用途與查詢範例，對應原站 ${originals.length} 個不同網址，另有 ${sources.length - originals.length} 個補充來源。<a href="./#view=framework">瀏覽原站分類</a>時可查看選錄分支、英文用途和使用條件。部分主題僅提供防護或通報資源。</p><p>「存取受限」表示我們檢查時打不開該頁。有些網站會要求驗證、限制地區或限制查詢次數。部分連結只能從搜尋結果確認，實際狀況可能改變。</p><p>原專案由 Justin Nordine 以 <a href="FRAMEWORK-LICENSE.txt">MIT 授權</a>釋出。重用其資料時，請保留原作者的著作權與授權聲明。</p>
<details class="provenance"><summary>OSINT Framework 授權全文</summary><pre lang="en">${esc(readFileSync("FRAMEWORK-LICENSE.txt", "utf8"))}</pre></details></section>
<section class="box"><h2>外部網站與開放資料</h2><p>工具目錄提供通往原始來源的連結。引用政府資料、下載影像或使用第三方服務前，請查閱各來源的授權與使用條款。收費和註冊要求可能變動。</p></section>`,
);
page(
  "framework",
  "OSINT Framework 繁體中文分類與工具目錄",
  "從手上的照片、網址或一段訊息，找到第一個可以查的地方。",
  frameworkIndex(),
);
page(
  "index",
  "OSINT 工具搜尋與知識圖譜，查照片來源、衛星影像與歷史網頁",
  `搜尋 ${sources.length} 個全球 OSINT 工具與台灣公開資料來源，透過分類樹、知識圖譜和查證路線，交叉比對衛星影像、新聞、企業登記與政府公告。`,
);
page(
  "taiwan",
  "台灣公開資料查詢｜立委表決、質詢影片、政府預算與生活查詢",
  "從立法院公報、質詢原片、政府預決算到公司登記、勞動裁罰與房價，依問題找到公開資料，跟著查詢教學核對原始紀錄。",
);
page(
  "charts",
  en
    ? "Taiwan and world data · Housing, income, population and energy charts"
    : "台灣與全球數據圖表｜房價、薪資、人口、能源與跨國比較",
  en
    ? "Explore public data, compare indicators and check the original figures."
    : "從房價、薪資到人口變化，自己查數字、比趨勢。",
  charts(en),
);
for (const route of analytics.pages) {
  mkdirSync(output + route.id.split("/").slice(0, -1).join("/") || ".", {
    recursive: true,
  });
  page(route.id, route.title, route.desc, " ", null, route);
}
for (const [id, desc, html] of sections) page(id, nav[id], desc, html);
mkdirSync(output + "topics", { recursive: true });
questions.forEach(topicPage);
chapters.forEach(chapterPage);
if (en) scripts();
else {
  execFileSync(process.execPath, ["build.mjs", "--english"], {
    stdio: "inherit",
  });
  write(
    "robots.txt",
    "User-agent: *\nAllow: /\nSitemap: " + base + "sitemap.xml\n",
  );
  const modified = new Map(
    Object.values(analytics.series).flatMap((s) =>
      [
        ["", s],
        ["en/", s],
      ].map(([lang, item]) => [site + lang + item.href, item.date]),
    ),
  );
  const allUrls = urls.flatMap((u) => [u, site + "en/" + u.slice(site.length)]);
  write(
    "sitemap.xml",
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${allUrls.map((u) => "<url><loc>" + u + "</loc>" + (modified.has(u) ? "<lastmod>" + modified.get(u) + "</lastmod>" : "") + "</url>").join("\n")}</urlset>`,
  );
}

import { mkdirSync, readFileSync, writeFileSync as write } from "node:fs";
import { sections } from "./sections.mjs";
import { groups, sources, links } from "./catalog.mjs";
import { guides } from "./guides.mjs";
import { questions, intents, directIntents } from "./questions.mjs";
import icon from "./icons.js";
const base = "https://" + readFileSync("CNAME", "utf8").trim() + "/";
const nav = {
  index: "資源探索",
  learn: "實戰手冊",
  cases: "每日挑戰",
  desk: "分析工作臺",
  ai: "AI 查證",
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
const hints = [
  ["以圖搜圖", "衛星", "公司登記", "網頁時光機"],
  ["房價", "勞基法", "雨量", "標案"],
];
function page(id, title, desc, inner = "", question = null) {
  const root = question ? "../" : "",
    section = question ? (question.group >= 6 ? "台灣資料" : "全球情報") : "";
  const directory = !inner,
    tw = id === "taiwan" || question?.group >= 6,
    current = directory || question ? "index" : id;
  const url = base + (id === "index" ? "" : id + ".html");
  urls.push(url);
  const full = (question ? question.topic + "｜" : "") + title + "｜OSINT Lab";
  const json = {
    "@context": "https://schema.org",
    "@type": directory ? "CollectionPage" : "WebPage",
    name: full,
    url,
    description: desc,
    inLanguage: "zh-Hant",
  };
  if (question)
    json.breadcrumb = {
      "@type": "BreadcrumbList",
      itemListElement: [
        ["OSINT Lab", base],
        [section, base + (tw ? "taiwan.html" : "#topics")],
        [title, url],
      ].map(([name, item], i) => ({
        "@type": "ListItem",
        position: i + 1,
        name,
        item,
      })),
    };
  if (directory || question)
    json.mainEntity = {
      "@type": "ItemList",
      itemListElement: sources
        .filter((r) =>
          question ? r.topic === question.topic : r.group >= 6 === tw,
        )
        .map((r, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: r.name,
          url: r.url,
        })),
    };
  write(
    id + ".html",
    `<!doctype html>
<html lang="zh-Hant"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${full}</title><meta name="description" content="${desc}"><link rel="canonical" href="${url}">
<meta property="og:type" content="website"><meta property="og:title" content="${full}"><meta property="og:description" content="${desc}"><meta property="og:url" content="${url}"><meta property="og:image" content="${base}${tw ? "taiwan-" : ""}share.png"><meta property="og:locale" content="zh_TW"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${root}mark.svg?v=6"><link rel="preload" href="${root}assets/tide.webp" as="image"><link rel="stylesheet" href="${root}style.css?v=6">
<script type="application/ld+json">${JSON.stringify(json)}</script><script defer src="${root}icons.js?v=6"></script><script defer src="${root}app.js?v=6"></script>${directory ? '<script defer src="explore.js?v=6"></script>' : ""}</head>
<body class="${question ? "question" : id} ${directory ? "directory" : "inside"}">
<header><div class="wrap"><a class="brand" href="${root || "./"}"><img src="${root}mark.svg?v=6" width="35" alt="">OSINT Lab</a>
<nav id="nav">${Object.entries(nav)
      .map(
        ([k, n]) =>
          `<a href="${root}${k === "index" ? "./" : k + ".html"}" ${k === current ? 'aria-current="page"' : ""}>${n}</a>`,
      )
      .join("")}</nav>
<div class="end">${button("motion", "pause", "暫停動態")}<a class="coffee" href="https://buymeacoffee.com/stwater20" target="_blank" rel="noopener sponsored">${icon("coffee")}請我喝咖啡</a><button id="menu" aria-expanded="false" aria-controls="nav" aria-label="選單">${icon("menu")}</button></div></div></header>
<main><section class="sky"><div class="art" aria-hidden="true">${art.replace("assets/tide.webp", root + "assets/tide.webp")}</div>${stars}<div class="light"></div><div class="wrap"><div class="intro">
${question ? `<div class="topicLabel">${question.topic}</div>` : `<h1>${directory ? (tw ? "台灣公開資料" : "開源情報探索") : nav[id]}</h1>`}
${
  directory
    ? `<form id="search" role="search">${icon("search")}<input id="query" type="search" autocomplete="off" aria-label="搜尋全部 ${sources.length} 筆資源" placeholder="${tw ? "例　公司有違反勞基法嗎？" : "例　這張照片哪裡來的？"}"><button>搜尋</button></form>
<div class="quick">試試看${hints[+tw].map((s) => "<button>" + s + "</button>").join("")}</div>`
    : `<p>${question ? groups[question.group][0] + " · 查詢指南" : desc}</p>`
}
</div></div></section>
${directory ? catalog(tw) + questionList(tw) : '<section class="wrap content">' + inner + "</section>"}
</main>
<footer class="wrap"><a href="https://sectools.tw/">© SecTools.tw</a><span>${tw ? "民間整理，資料以各機關公告為準。" : "僅使用公開來源，分享前請移除個資。"}</span><a href="https://github.com/stwater20/OSINT">GitHub</a><a href="https://github.com/stwater20/OSINT/issues">回報問題</a></footer></body></html>`,
  );
}
function catalog(tw) {
  const ordered = [...sources].sort(
    (a, b) =>
      sources.filter((r) => r.group === a.group).indexOf(a) -
      sources.filter((r) => r.group === b.group).indexOf(b),
  );
  return `<div class="wrap workspace" id="workspace">
<aside class="panel" id="shelf">
<div class="tabs"><a href="./" ${!tw ? 'aria-current="page"' : ""}>全球情報</a><a href="taiwan.html" ${tw ? 'aria-current="page"' : ""}>台灣資料</a><button id="favs" aria-pressed="false">${icon("bookmark")}收藏</button></div>
<div class="bar"><h2 id="result" aria-live="polite">資源目錄</h2><button id="reset" hidden>重設</button><select id="access" aria-label="篩選使用方式"><option value="">使用方式</option>${[...new Set(sources.map((r) => r.access))].map((a) => `<option>${a}</option>`).join("")}</select></div>
<a id="match" hidden></a><div class="scroll" id="list">
${ordered
  .map(
    (
      r,
    ) => `<article data-id="${r.id}" class="${groups[r.group][2]}" ${r.group >= 6 !== tw ? "hidden" : ""}>
<span class="tile">${icon(r.icon)}</span>
<div><a href="${esc(r.url)}" title="開啟 ${esc(r.name)}" class="direct" target="_blank" rel="noopener noreferrer">${esc(r.name)}</a><button class="info" aria-label="查看 ${esc(r.name)} 的使用說明和關聯" title="查看使用說明與相關資源">${esc(r.task)}</button><small class="meta">${r.topic} · ${r.access}</small></div>
<button class="star" aria-label="收藏${esc(r.name)}" aria-pressed="false">${icon("bookmark")}</button></article>`,
  )
  .join("\n")}
<p id="empty" hidden></p></div></aside>
<section id="map" class="panel" aria-label="知識圖譜">
<div class="bar"><div class="modes" role="group" aria-label="探索方式"><button data-mode="graph" aria-pressed="true">${icon("network")}知識圖譜</button><button data-mode="tree" aria-pressed="false">${icon("list")}分類樹</button><button data-mode="guide" aria-pressed="false">${icon("book")}查證路線</button></div><button id="back" hidden>${icon("back")}返回</button><div class="controls">${button("minus", "minus", "縮小")}${button("plus", "plus", "放大")}${button("fit", "fit", "重設位置")}</div></div>
<div id="outline" hidden></div><div id="viewport"><div id="world"></div></div>
<div id="mapHint">點選分類或資源探索關聯</div>
</section>
<section class="panel" id="detail" aria-label="資源說明" hidden></section>
</div><script type="application/json" id="records">${JSON.stringify({ sources, groups, links, guides, intents, directIntents }).replaceAll("<", "\\u003c")}</script>`;
}
function questionList(tw) {
  const items = questions.filter((q) => q.group >= 6 === tw);
  return `<section class="wrap qa" id="topics"><h2>你想查什麼？</h2><div class="questionLinks">${items.map((q) => `<a href="topics/${q.slug}.html" class="${groups[q.group][2]}"><span>${q.topic}</span>${q.title}${icon("next")}</a>`).join("")}</div></section>`;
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
  const trail = `<div class="crumb"><a href="../">OSINT Lab</a>${icon("next")}<a href="${home}#topics">${tw ? "台灣資料" : "全球情報"}</a>${icon("next")}${topic}</div>`;
  const list = tools
    .map(
      (r) =>
        `<section class="sourceNote ${groups[group][2]}"><h3><span class="tile">${icon(r.icon)}</span>${esc(r.name)}<small>${r.access}</small></h3><strong>${r.task}</strong><p>${r.tip}</p><a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">前往${esc(r.short)}</a><a href="${home}#tool=${r.id}">在知識圖譜查看關聯</a></section>`,
    )
    .join("");
  const body = `${trail}<h1>${title}</h1><p>${answer}</p><div class="example"><b>實際查一次</b><p>${example}</p></div><h2>可以用哪些工具？</h2>${list}<h2>接著查</h2>${others.map((x) => `<a class="more" href="${x.slug}.html">${x.title}</a>`).join("")}<a class="more" href="${home}">搜尋其他工具</a>`;
  page("topics/" + slug, title, answer, body, q);
}
page(
  "index",
  "OSINT 工具搜尋與知識圖譜，查照片來源、衛星影像與歷史網頁",
  `搜尋 ${sources.length} 個全球 OSINT 工具與台灣公開資料來源，透過分類樹、知識圖譜和查證路線，交叉比對衛星影像、新聞、企業登記與政府公告。`,
);
page(
  "taiwan",
  "台灣公開資料查詢，查公司登記、勞動裁罰、房價與歷史天氣",
  "從公司登記、勞動裁罰到房價與氣象，搜尋台灣政府的公開資料。",
);
for (const [id, desc, html] of sections) page(id, nav[id], desc, html);
mkdirSync("topics", { recursive: true });
questions.forEach(topicPage);
write(
  "robots.txt",
  "User-agent: *\nAllow: /\nSitemap: " + base + "sitemap.xml\n",
);
write(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => "<url><loc>" + u + "</loc></url>").join("")}</urlset>`,
);

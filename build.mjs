import { readFileSync, writeFileSync as write } from "node:fs";
import { sections } from "./sections.mjs";
import { groups, sources, links } from "./catalog.mjs";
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
const birds = `<div class="birds" aria-hidden="true">${[0, 1, 2].map(() => '<svg viewBox="0 0 60 26"><path d="M1 6Q19 2 30 17Q43 2 59 5Q39 9 30 24Q21 10 1 6Z"/></svg>').join("")}</div>`;
const hints = [
  ["以圖搜圖", "衛星", "公司登記", "網頁時光機"],
  ["房價", "勞基法", "雨量", "標案"],
];
function page(id, title, desc, inner = "") {
  const directory = !inner,
    tw = id === "taiwan",
    current = directory ? "index" : id;
  const url = base + (id === "index" ? "" : id + ".html");
  urls.push(url);
  const full = title + "｜OSINT Lab";
  const json = {
    "@context": "https://schema.org",
    "@type": directory ? "CollectionPage" : "WebPage",
    name: full,
    url,
    description: desc,
    inLanguage: "zh-Hant",
  };
  if (directory)
    json.mainEntity = {
      "@type": "ItemList",
      itemListElement: sources
        .filter((r) => r.group >= 6 === tw)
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
<link rel="icon" href="mark.svg"><link rel="preload" href="assets/summer.webp" as="image"><link rel="stylesheet" href="style.css?v=4">
<script type="application/ld+json">${JSON.stringify(json)}</script><script defer src="icons.js?v=4"></script><script defer src="app.js?v=4"></script>${directory ? '<script defer src="explore.js?v=4"></script>' : ""}</head>
<body class="${id} ${directory ? "directory" : "inside"}">
<header><div class="wrap"><a class="brand" href="./"><img src="mark.svg" width="35" alt="">OSINT Lab</a>
<nav id="nav">${Object.entries(nav)
      .map(
        ([k, n]) =>
          `<a href="${k === "index" ? "./" : k + ".html"}" ${k === current ? 'aria-current="page"' : ""}>${n}</a>`,
      )
      .join("")}</nav>
<div class="end">${button("motion", "pause", "暫停動態")}<a class="coffee" href="https://buymeacoffee.com/stwater20" target="_blank" rel="noopener sponsored">${icon("coffee")}請我喝咖啡</a><button id="menu" aria-expanded="false" aria-controls="nav" aria-label="選單">${icon("menu")}</button></div></div></header>
<main><section class="sky">${birds}<div class="light"></div><div class="wrap"><div class="intro">
<h1>${directory ? (tw ? "台灣公開資料" : "開源情報探索") : nav[id]}</h1>
${
  directory
    ? `<form id="search" role="search">${icon("search")}<input id="query" type="search" autocomplete="off" aria-label="搜尋全部資源" placeholder="搜尋 ${sources.length} 個資源、工具或關鍵字"><button>搜尋</button></form>
<div class="quick">試試看${hints[+tw].map((s) => "<button>" + s + "</button>").join("")}</div>`
    : `<p>${desc}</p>`
}
</div></div></section>
${directory ? catalog(tw) : '<section class="wrap content">' + inner + "</section>"}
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
<div class="bar"><h2 id="result" aria-live="polite">資源目錄</h2><button id="reset" hidden>顯示全部</button></div>
<div class="scroll" id="list">
${ordered
  .map(
    (
      r,
    ) => `<article data-id="${r.id}" class="${groups[r.group][2]}" ${r.group >= 6 !== tw ? "hidden" : ""}>
<span class="tile">${icon(r.icon)}</span>
<div><a href="${esc(r.url)}" title="開啟 ${esc(r.name)}" class="direct" target="_blank" rel="noopener noreferrer">${esc(r.name)}</a><button class="info" aria-label="查看 ${esc(r.name)} 的使用說明和關聯" title="查看使用說明與相關資源">${esc(r.task)}</button></div>
<button class="star" aria-label="收藏${esc(r.name)}" aria-pressed="false">${icon("bookmark")}</button></article>`,
  )
  .join("\n")}
<p id="empty" hidden></p></div></aside>
<section id="map" class="panel" aria-label="知識圖譜">
<div class="bar"><h2>${icon("network")}知識圖譜</h2><button id="back" hidden>${icon("back")}返回</button><div class="controls">${button("minus", "minus", "縮小")}${button("plus", "plus", "放大")}${button("fit", "fit", "重設位置")}</div></div>
<div id="viewport"><div id="world"></div></div>
<div id="mapHint">點選分類或資源探索關聯</div>
</section>
<section class="panel" id="detail" aria-label="資源說明" hidden></section>
</div><script type="application/json" id="records">${JSON.stringify({ sources, groups, links }).replaceAll("<", "\\u003c")}</script>`;
}
page(
  "index",
  "OSINT 開源情報資源搜尋與知識圖譜",
  "搜尋全球情報工具和台灣公開資料，透過知識圖譜找出能交叉查證的來源。",
);
page(
  "taiwan",
  "台灣公開資料查詢與政府網站指南",
  "從公司登記、勞動裁罰到房價與氣象，搜尋台灣政府的公開資料。",
);
for (const [id, desc, html] of sections) page(id, nav[id], desc, html);
write(
  "robots.txt",
  "User-agent: *\nAllow: /\nSitemap: " + base + "sitemap.xml\n",
);
write(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => "<url><loc>" + u + "</loc></url>").join("")}</urlset>`,
);

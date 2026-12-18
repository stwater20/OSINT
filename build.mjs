import { readFileSync, writeFileSync as write } from "node:fs";
import { sections } from "./sections.mjs";
const read = (f) => readFileSync(f, "utf8").trim();
const base = "https://" + read("CNAME") + "/";
const menus = {
  index: "資源圖鑑",
  learn: "實戰手冊",
  cases: "每日挑戰",
  desk: "分析工作臺",
  ai: "AI 查證",
};
const names = {
  index: "開源情報",
  taiwan: "台灣資料",
  ...Object.fromEntries(Object.entries(menus).slice(1)),
};
const fills = [
  "#ea93ad",
  "#f25548",
  "#ffb941",
  "#aacf89",
  "#76cde4",
  "#b4a1e8",
];
const themes = [
  "#99445f",
  "#bc443c",
  "#956023",
  "#347854",
  "#3261a0",
  "#735594",
];
const files = ["resources.txt", "taiwan.txt"];
const catalogs = files.map((f) =>
  read(f)
    .split("\n")
    .map((row) => row.split("|")),
);
const urls = [];
const paths = {
  coffee:
    "M3 8h14v6a6 6 0 01-6 6H9a6 6 0 01-6-6ZM17 9h2a3 3 0 010 6h-2M6 2v2m4-2v2m4-2v2",
  star: "M12 3.8C6-2 0 7 4 13L12 21 20 13C24 7 18-2 12 3.8Z",
  search: "M16 16L22 22M18 10A8 8 0 1 0 2 10A8 8 0 1 0 18 10Z",
  tree: "M3 4H9V10H3ZM15 14H21V20H15ZM6 10V17H15M15 4H21V10H15ZM9 7H15",
  menu: "M3 6H21M3 12H21M3 18H21",
  close: "M5 5L19 19M5 19L19 5",
  dice: "M6 2H18Q22 2 22 6V18Q22 22 18 22H6Q2 22 2 18V6Q2 2 6 2ZM7 7h.5v.5H7ZM12 12h.5v.5H12ZM17 17h.5v.5H17Z",
  info: "M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12ZM12 11v5M12 7v.5",
};
const icon = (key) =>
  `<svg class="icon" aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[key]}"/></svg>`;
const escape = (s) =>
  s.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
const pad = (n) => String(n).padStart(2, "0");
function page(id, title, desc, body, list) {
  const directory = !!list,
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
  if (list)
    json.mainEntity = {
      "@type": "ItemList",
      itemListElement: list.map((r, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: r[2],
        url: "https://" + r[3],
      })),
    };
  write(
    id + ".html",
    `<!doctype html>
<html lang="zh-Hant"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${full}</title><meta name="description" content="${desc}"><link rel="canonical" href="${url}">
<meta property="og:type" content="website"><meta property="og:title" content="${full}"><meta property="og:description" content="${desc}"><meta property="og:url" content="${url}"><meta property="og:image" content="${base}${id === "taiwan" ? "taiwan-" : ""}share.png"><meta property="og:locale" content="zh_TW"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="mark.svg"><link rel="preload" href="assets/serif.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="style.css?v=3">
<script type="application/ld+json">${JSON.stringify(json)}</script><script src="app.js?v=3" defer></script>${directory ? '<script src="machine.js?v=3" defer></script>' : ""}</head>
<body class="${id} ${directory ? "directory" : "inside"}">
<header><a class="brand" href="./"><img src="mark.svg" width="38" height="38" alt="">OSINT <b>LAB</b></a>
<nav id="nav">${Object.entries(menus)
      .map(
        ([k, n]) =>
          `<a href="${k === "index" ? "./" : k + ".html"}" ${k === current ? 'aria-current="page"' : ""}>${n}</a>`,
      )
      .join("")}</nav>
<a class="coffee" href="https://buymeacoffee.com/stwater20" target="_blank" rel="noopener sponsored">${icon("coffee")}請我喝咖啡</a><button id="menu" aria-expanded="false" aria-controls="nav" aria-label="選單">${icon("menu")}</button></header>
<main>${body}</main>
<footer><span>© OSINT LAB　·　<a href="https://sectools.tw/">SecTools.tw</a></span><span>${id === "taiwan" ? "民間整理，資料以各機關公告為準。" : "僅使用公開來源，分享前請移除個資。"}</span><a href="https://github.com/stwater20/OSINT">GitHub</a><a href="https://github.com/stwater20/OSINT/issues">回報問題</a></footer></body></html>`,
  );
}
catalogs.forEach((list, region) => {
  const tw = region === 1,
    id = tw ? "taiwan" : "index",
    other = catalogs[1 - region];
  const cats = [...new Set(list.map((row) => row[0]))];
  const name = tw ? "台灣公開資料" : "全球情報";
  const subtitle = tw ? "TAIWAN PUBLIC DATA" : "OPEN SOURCE INTELLIGENCE";
  const title = tw
    ? "台灣公開資料查詢與政府網站指南"
    : "開源情報工具與 OSINT 實戰教學";
  const desc = tw
    ? "從公司登記、勞動裁罰到房價與氣象，搜尋台灣政府的公開資料。"
    : "探索全球開源情報工具、台灣公開資料與繁體中文查證教學，轉動扭蛋機抽一個情報來源。";
  page(
    id,
    title,
    desc,
    `<section class="shelf" aria-label="${name}">
<div class="tabs"><a href="./" ${!tw ? 'aria-current="page"' : ""}>全球情報 <sup>${catalogs[0].length}</sup></a><a href="taiwan.html" ${tw ? 'aria-current="page"' : ""}>台灣公開資料 <sup>${catalogs[1].length}</sup></a></div>
<aside aria-label="資源分類">${cats.map((cat, i) => `<button data-group="${cat}" data-tone="${themes[i]}" style="--chip:${fills[i]}" aria-pressed="false"><i></i><small>${pad(i + 1)}</small><span>${cat}</span><em></em></button>`).join("")}</aside>
<div class="finder"><label>${icon("search")}<input id="query" type="search" aria-label="搜尋資源" placeholder="${tw ? "搜尋政府網站或生活問題" : "搜尋工具或關鍵字"}" autocomplete="off"><kbd>/</kbd></label>
<button id="treeMode" title="資源樹" aria-pressed="false" aria-label="資源樹">${icon("tree")}</button><button id="favs" title="我的收藏" aria-label="我的收藏" aria-pressed="false">${icon("star")}</button></div>
<div class="meta"><span id="result" aria-live="polite">全部資源 · ${list.length}</span><button id="reset" hidden>清除篩選</button><span id="savedCount"></span></div>
<a id="cross" data-href="${tw ? "index.html" : "taiwan.html"}" hidden></a>
<script type="application/json" id="other">${JSON.stringify(other.map((r) => r.join(" ").toLowerCase())).replaceAll("<", "\\u003c")}</script>
<div class="scroll" tabindex="0" aria-label="資源清單"><div id="tree" hidden></div><div class="collection">
${list.map(([g, t, n, u, p, k], i) => `<article data-cat="${g}" data-key="${escape(k)}"><small>${pad(i + 1)}</small><a href="https://${escape(u)}" target="_blank" rel="noopener noreferrer">${tw ? t : n}</a><strong>${tw ? n : t}</strong><p>${p}</p><button class="info" title="查詢說明" aria-label="${n} 查詢說明">${icon("info")}</button><button class="star" aria-label="收藏${n}" aria-pressed="false">${icon("star")}</button></article>`).join("\n")}
</div><p id="empty" hidden></p></div></section>
<section class="play" aria-label="資源扭蛋機"><button id="spin" aria-label="轉動扭蛋機">${read("machine.svg")}</button>
<button id="draw">${icon("dice")}抽一顆</button><p id="pool">從 ${list.length} 筆資源隨機抽取</p></section>
<section class="banner"><div class="vertical"><div class="caption">${subtitle}</div><h1>${names[id]}</h1><span class="seal">圖鑑</span></div>
<div class="color"><span></span><b id="toneName">${tw ? "若竹" : "浅葱"}</b><small id="toneCode">${tw ? "#318471" : "#188D98"}</small></div></section>
<dialog id="unwrap" aria-label="點開扭蛋"><button id="reveal" autofocus>
<svg viewBox="0 0 160 160" width="180" aria-hidden="true" stroke="#342733" stroke-width="6">
<g id="lower"><path d="M15 80a65 65 0 0 0 130 0q-65-24-130 0Z" fill="#fff8da"/><path d="M26 104Q80 149 134 104A59 59 0 0 1 26 104" stroke="none" fill="#edd6b9"/></g>
<g id="upper"><path d="M15 80a65 65 0 0 1 130 0q-65 24-130 0Z" fill="var(--ball)"/><path d="M36 59Q42 39 65 32" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round"/></g></svg>
<span>點一下，打開扭蛋</span></button></dialog>
<dialog id="detail" aria-labelledby="detailTitle"><button id="close" aria-label="關閉">${icon("close")}</button><img src="mark.svg" width="60" alt=""><small></small><h2 id="detailTitle"></h2><strong></strong><p></p><div class="actions"><a class="primary" target="_blank" rel="noopener noreferrer">前往網站</a><button class="star" aria-label="收藏">${icon("star")}</button><button id="again">再抽一顆</button></div></dialog>`,
    list,
  );
});
for (const [id, desc, html] of sections)
  page(
    id,
    names[id],
    desc,
    `<div class="intro"><small>OSINT LAB　 /　${id.toUpperCase()}</small><h1>${names[id]}</h1><p>${desc}</p></div><div class="content">${html}</div>`,
  );
write(
  "robots.txt",
  "User-agent: *\nAllow: /\nSitemap: " + base + "sitemap.xml\n",
);
write(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => "<url><loc>" + u + "</loc></url>").join("")}</urlset>`,
);

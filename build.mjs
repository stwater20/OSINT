import { readFileSync, writeFileSync } from "node:fs";
const read = (f) => readFileSync(f, "utf8").trim(),
  write = writeFileSync;
const host = read("CNAME"),
  base = "https://" + host + "/",
  repo = "OSINT";
const name = "OSINT Lab";
const list = read("resources.txt")
    .split("\n")
    .map((r) => r.split("|")),
  groups = [...new Set(list.map((r) => r[0]))];
const paths = [
  "M4 7h16v14H4zM2 3h20v4H2zM10 11h4",
  "M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17m6-14v17",
  "M2 4h20v16H2zM2 17l6-6 4 4 3-3 7 7M16 8h1v1h-1z",
  "M3 21V3m0 18h19M8 16v-5m5 5V5m5 11V8",
  "M3 21V4h12v17M15 10h6v11M7 8h4m-4 4h4M2 21h20",
  "M12 2l9 4v6q-1 6-9 10-8-4-9-10V6zM8 12l3 3 5-6",
];
const icon = (i) =>
  `<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[i]}"/></svg>`;
const pages = {
  index: "情報資源庫",
  learn: "實戰手冊",
  cases: "每日挑戰",
  desk: "分析工作臺",
  ai: "AI 查證",
};
let urls = [];
function page(id, title, desc, body) {
  const url = base + (id === "index" ? "" : id + ".html");
  urls.push(url);
  const full = title + "｜" + name;
  write(
    id + ".html",
    `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${full}</title>
 <meta name="description" content="${desc}"><link rel="canonical" href="${url}"><meta property="og:type" content="website"><meta property="og:title" content="${full}"><meta property="og:description" content="${desc}"><meta property="og:url" content="${url}"><meta property="og:image" content="${base}share.png"><meta property="og:locale" content="zh_TW"><meta name="twitter:card" content="summary_large_image"><link rel="icon" href="mark.svg"><link rel="stylesheet" href="style.css">
 <script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": id === "index" ? "CollectionPage" : "WebPage", name: full, url, description: desc, inLanguage: "zh-Hant", ...(id === "index" ? { mainEntity: { "@type": "ItemList", itemListElement: list.map((r, i) => ({ "@type": "ListItem", position: i + 1, name: r[2], url: "https://" + r[3] })) } } : {}) })}</script><script src="app.js" defer></script></head>
 <body class="${"lab"}"><header><div class="wrap bar"><a class="brand" href="./"><img src="mark.svg" width="34" alt="">${name}</a>
 ${`<nav>${Object.entries(pages)
   .map(
     ([k, v]) =>
       `<a ${id === k ? 'aria-current="page"' : ""} href="${k === "index" ? "./" : k + ".html"}">${v}</a>`,
   )
   .join("")}</nav>`}
 <a class="coffee" href="https://buymeacoffee.com/stwater20" rel="noopener sponsored" target="_blank"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 8h14v6a6 6 0 01-6 6H9a6 6 0 01-6-6ZM17 9h2a3 3 0 010 6h-2M6 2v2m4-2v2m4-2v2"/></svg>請我喝咖啡</a></div></header>
 <main class="wrap">${body}</main>
 <footer class="wrap"><span>${"僅使用合法公開來源，分享前請移除個人資料。"}</span><a href="https://github.com/stwater20/${repo}">GitHub ↗</a> <a href="https://github.com/stwater20/${repo}/issues">回報問題 ↗</a></footer></body></html>`,
  );
}
const title = "開源情報資源庫";
const desc = "從歷史網頁、衛星影像到企業公告，找到能佐證你手上線索的公開來源。";
page(
  "index",
  "OSINT 開源情報工具與繁體中文實戰教學",
  desc,
  `<section class="hero"><small>${"OPEN SOURCE INTELLIGENCE"}</small><h1>${title}</h1><p>${desc}</p>
 <label class="search"><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="M15 15L22 22"/></svg><input type="search" aria-label="搜尋資源" id="query" placeholder="${"搜尋工具或任務，例如「以圖搜圖」"}"><kbd>/</kbd></label>
 <div class="quick">試試看 ${["衛星", "財報", "假訊息"].map((s) => `<button>${s}</button>`).join("")}</div></section>
 <div class="directory"><aside><small>${"INDEX  /  資源分類"}</small>
 ${["全部資源", ...groups, "我的收藏"].map((g, i) => `<button data-group="${g}" aria-pressed="${!i}">${i === groups.length + 1 ? "☆" : i === 0 ? "⊞" : icon((i - 1) % 6)}${g}<span>${i === groups.length + 1 ? 0 : i === 0 ? list.length : list.filter((r) => r[0] === g).length}</span></button>`).join("")}</aside>
 <section class="results"><div class="top"><h2 id="result" aria-live="polite">全部資源 · ${list.length}</h2><div class="modes"><button id="treeMode" aria-pressed="false">資源樹</button><button id="reset">重設 ↺</button></div></div><div id="tree" hidden></div><div class="grid">
 ${list.map(([g, t, n, u, p, k], i) => `<article data-key="${k}" data-cat="${g}"><div class="top"><small>${icon(groups.indexOf(g) % 6)}${g}</small><button class="star" aria-label="收藏${n}" aria-pressed="false">☆</button></div><h3><a href="https://${u.replaceAll("&", "&amp;")}" target="_blank" rel="noopener noreferrer">${n} ↗</a></h3><strong>${t}</strong><p>${p}</p><div class="domain">${u.split("/")[0]}</div></article>`).join("")}</div>
 <p id="empty" hidden>找不到符合的資源，請換個關鍵字或重設篩選。</p></section></div>`,
);
{
  const { sections } = await import("./sections.mjs");
  for (const [id, desc, html] of sections)
    page(
      id,
      pages[id],
      desc,
      `<section class="intro"><small>OSINT LAB　/　${id.toUpperCase()}</small><h1>${pages[id]}</h1><p>${desc}</p></section>${html}`,
    );
}
write(
  "robots.txt",
  "User-agent: *\nAllow: /\nSitemap: " + base + "sitemap.xml\n",
);
write(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => "<url><loc>" + u + "</loc></url>").join("")}</urlset>`,
);

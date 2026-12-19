import { readFileSync } from "node:fs";
export const groups = [
  ["搜尋與典藏", "archive", "blue"],
  ["空間與地圖", "map", "green"],
  ["影像與查核", "camera", "sea"],
  ["數據與統計", "chart", "orange"],
  ["企業與採購", "building", "cyan"],
  ["分析與防護", "shield", "rose"],
  ["企業與工作", "building", "blue"],
  ["住家與土地", "home", "green"],
  ["環境與氣象", "cloud", "sea"],
  ["生活與消費", "bag", "orange"],
  ["法律與公告", "law", "cyan"],
  ["統計與資料", "chart", "rose"],
];
const lines = (file) => readFileSync(file, "utf8").trim().split(/\r?\n/);
export const sources = [],
  topics = [];
const ids = new Set(),
  urls = new Set();
for (const [index, file] of ["resources.txt", "taiwan.txt"].entries()) {
  let group, topic, aliases;
  for (const row of lines(file)) {
    if (row.startsWith("#")) {
      const [g, title, words] = row.substring(1).split("|");
      group = Number(g);
      topic = title;
      aliases = words;
      if (
        !groups[group] ||
        Math.floor(group / 6) !== index ||
        topics.includes(topic) ||
        !aliases
      )
        throw Error(row);
      topics.push(topic);
      continue;
    }
    const fields = row.split("|");
    const [id, name, address, task, tip, keywords, access, short, icon] =
      fields;
    const url = new URL("https://" + address).href;
    if (
      !topic ||
      fields.length !== 9 ||
      fields.some((f) => !f || /[<>"]/.test(f)) ||
      !/^\w+$/.test(id) ||
      ids.has(id) ||
      urls.has(url)
    )
      throw Error(row);
    ids.add(id);
    urls.add(url);
    sources.push({
      id,
      name,
      url,
      task,
      tip,
      keywords: keywords + " " + aliases,
      access,
      short,
      icon,
      topic,
      group,
    });
  }
}
export const links = lines("links.txt").map((row) => row.split(" "));
const edges = new Set();
for (const [a, b, reason, extra] of links) {
  const key = [a, b].sort().join("/");
  if (
    !ids.has(a) ||
    !ids.has(b) ||
    a === b ||
    edges.has(key) ||
    !reason ||
    extra
  )
    throw Error(key);
  edges.add(key);
}
for (const r of sources) {
  const count = links.filter(([a, b]) => [a, b].includes(r.id)).length;
  if (count < 2) throw Error("Missing links for " + r.id);
}
for (const topic of topics) {
  const n = sources.filter((r) => r.topic === topic).length;
  if (!n || n > 6) throw Error("Check graph size for " + topic);
}
for (let g = 0; g < groups.length; g++) {
  const n = new Set(sources.filter((r) => r.group === g).map((r) => r.topic))
    .size;
  if (!n || (g < 6 && n > 5)) throw Error("Check branch count for " + g);
}
// The imported taxonomy contains names and counts only. Destinations are individually curated.
export const framework = JSON.parse(
  readFileSync("framework-tree.json", "utf8"),
);
export const chapters = lines("framework.txt").map((line, i) => {
  const [slug, topic, category, title, answer, keywords, refs] =
    line.split("|");
  const group = Number(category);
  const original = framework.children[i];
  const anchors = refs.split(" ");
  if (
    !original ||
    group >= 6 ||
    !groups[group] ||
    topics.includes(topic) ||
    !answer ||
    !title ||
    anchors.some((id) => !ids.has(id))
  )
    throw Error(line);
  return {
    slug: "fw-" + slug,
    topic,
    group,
    title,
    answer,
    keywords,
    anchors,
    original,
    ids: [],
  };
});
if (
  chapters.length !== framework.children.length ||
  new Set(chapters.map((c) => c.topic)).size !== chapters.length
)
  throw Error("Framework categories");
const domainIcons = {
  ref10: "search",
  ref11: "data",
  ref12: "globe",
  ref13: "shield",
  ref14: "file",
  ref15: "law",
  ref16: "chart",
  ref17: "check",
  ref18: "book",
  ref2_65: "shield",
  ref2_115: "chart",
  ref2_109: "chart",
  ref2_121: "network",
  ref2_126: "history",
};
const topicIcons = {
  "fw-domain": "globe",
  "fw-cloud": "cloud",
  "fw-network": "network",
  "fw-media": "gallery",
  "fw-social": "network",
  "fw-public-records": "law",
  "fw-transport": "map",
  "fw-geolocation": "pin",
  "fw-engines": "search",
  "fw-archives": "archive",
  "fw-translation": "book",
  "fw-verification": "check",
  "fw-evidence": "file",
  "fw-training": "book",
  "fw-classifieds": "bag",
};
for (const row of lines("framework-sources.txt")) {
  const [number, id, name, address, task, access, path, check, tip = ""] =
    row.split("|");
  const chapter = Number(number),
    c = chapters[chapter],
    url = new URL("https://" + address).href;
  if (
    !c ||
    !task ||
    !check ||
    urls.has(url) ||
    ids.has(id) ||
    !/^ref[0-9_]+$/.test(id) ||
    /[<>"]/.test(row)
  )
    throw Error(row);
  ids.add(id);
  urls.add(url);
  c.ids.push(id);
  const { group, topic } = c;
  const short =
    name.length <= 15
      ? name
      : name
          .replace(/\s*[-–(].*$/, "")
          .slice(0, 14)
          .trim();
  sources.push({
    id,
    chapter,
    name,
    short,
    task,
    group,
    topic,
    url,
    access,
    icon: domainIcons[id] ?? topicIcons[c.slug] ?? groups[group][1],
    path,
    check,
    keywords: path,
    tip,
  });
}
if (chapters.some((c) => c.ids.length < 2))
  throw Error("Missing chapter sources");

const upstream = JSON.parse(readFileSync("framework-meta.json", "utf8"));
for (const r of sources) {
  if (upstream[r.id]) r.fw = upstream[r.id];
  if (r.path && !r.fw) throw Error("Missing upstream record " + r.id);
}
for (const [id, entry] of Object.entries(upstream)) {
  if (
    !ids.has(id) ||
    !entry.paths.length ||
    entry.paths.some(([i]) => !chapters[i])
  )
    throw Error("Invalid Framework reference " + id);
}

for (const line of lines("access-notes.txt")) {
  const [id, alternate, note] = line.split("|");
  const source = sources.find((r) => r.id === id);
  if (!source || !ids.has(alternate) || alternate === id || !note)
    throw Error(line);
  source.fallback = { alternate, note };
}
for (const r of sources) {
  if (r.check && !["可連線", "已核對來源"].includes(r.check) && !r.fallback)
    throw Error("Missing access note " + r.id);
}
// Display requirements reported in the catalog separately from our estimate of effort.
for (const r of sources) {
  if (r.id === "ref26_21")
    r.backup =
      "https://www.oracle.com/virtualization/technologies/vm/downloads/virtualbox-downloads.html";
  const fw = r.fw || {};
  const install = fw.localInstall || r.access === "需安裝";
  const cost = ["付費", "部分付費"].includes(r.access)
    ? r.access
    : {
        free: "免費",
        freemium: "部分付費",
        "free/freemium": "部分付費",
        paid: "付費",
      }[fw.pricing] || "未確認";
  const login = ["需登入", "部分需登入"].includes(r.access)
    ? r.access
    : fw.registration
      ? "需註冊"
      : "未確認";
  const complex =
    /命令列|命令行|腳本|程式碼|自行架設|開發環境|執行指令|command.line|self.hosted/i.test(
      [r.task, r.tip, fw.bestFor].join(" "),
    );
  const reason = complex
    ? "需要設定程式"
    : install
      ? "需安裝工具"
      : login !== "未確認"
        ? "要先登入或註冊"
        : r.fallback
          ? "可能無法直接開啟"
          : /資料集|下載|匯出|座標|欄位|圖層|中繼資料|metadata|dataset/i.test(
                r.task + " " + (fw.input || ""),
              )
            ? "要操作表格或地圖"
            : "可直接在線上看";
  const level = complex
    ? "進階"
    : reason === "可直接在線上看"
      ? "入門"
      : "一般";
  const candidates = sources.filter((x) => x.topic === r.topic && x !== r);
  const score = (x) =>
    Number(x.fallback != null) * 10 -
    Number(
      links.some(
        ([a, b]) => (a === r.id && b === x.id) || (b === r.id && a === x.id),
      ),
    ) *
      6 -
    Number(x.fw?.pricing === "free") -
    Number(x.access === "網頁") -
    Number(
      x.fw?.paths.some((p) =>
        r.fw?.paths.some((q) => q.join("/") === p.join("/")),
      ),
    ) *
      3;
  candidates.sort((a, b) => score(a) - score(b));
  const peers = [
    ...new Set(
      [r.fallback?.alternate, ...candidates.map((x) => x.id)].filter(Boolean),
    ),
  ].slice(0, 6);
  if (!peers.length) throw Error("No comparison for " + r.id);
  r.review = { cost, login, level, reason, install: !!install, peers };
}

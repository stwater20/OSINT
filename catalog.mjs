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
  if (!n || n > 5) throw Error("Check branch count for " + g);
}

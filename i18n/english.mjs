import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { groups, sources, chapters, links } from "../catalog.mjs";
import { questions, intents, everyday, directIntents } from "../questions.mjs";
import { guides } from "../guides.mjs";
const rows = (name) =>
  readFileSync("i18n/" + name + ".txt", "utf8")
    .trimEnd()
    .split("\n")
    .map((l) => l.split("|"));
const dict = (name) => new Map(rows(name).map(([k, ...rest]) => [k, rest]));
const ui = dict("labels");
const pending = new Set();
export function translate(html) {
  return html
    .replaceAll("想問哪個 AI？", "Choose an AI assistant")
    .replaceAll(
      "請以繁體中文協助查證「",
      "Respond in English. Help me check the following material in the category “",
    )
    .replace(/[一-鿿]+(?:[，、。？！「」（）][一-鿿]+)*[。？！]?/gu, (k) => {
      const word = ui.get(k)?.[0];
      if (word === undefined) pending.add(k);
      return word ?? k;
    });
}
export function prepare() {
  const titles = [
    "Search",
    "Maps",
    "Media",
    "Data",
    "Business",
    "Safety",
    "Work",
    "Housing",
    "Nature",
    "Daily life",
    "Law",
    "Stats",
  ];
  groups.forEach((g, i) => (g[0] = titles[i]));
  const topics = dict("topics"),
    tools = dict("tools");
  const lookup = new Map();
  for (const q of [...questions, ...chapters]) {
    const [topic, title, answer, example] = topics.get(q.slug);
    lookup.set(q.topic, topic);
    Object.assign(q, { topic, title, answer, example });
    if (q.original) q.keywords = [q.original.name, topic].join(" ");
  }
  for (const q of intents) {
    const info = questions.find((x) => x.slug === q.slug);
    Object.assign(q, {
      topic: info.topic,
      title: info.title,
      answer: info.answer,
      keywords: [info.topic, info.title],
    });
  }
  directIntents.length = 0;
  everyday.length = 0;
  for (const [id, ...words] of rows("search")) {
    const source = sources.find((r) => r.id === id);
    const ids = [
      id,
      ...sources
        .filter((r) => r.topic === source.topic && r !== source)
        .slice(0, 3)
        .map((r) => r.id),
    ];
    const topic = lookup.get(source.topic);
    const guide =
      guides.findIndex(([, , steps]) => steps.some(([x]) => x === id)) + 1;
    directIntents.push({
      prefer: true,
      topic,
      keywords: words.map((w) => w.replaceAll(" ", "")),
      ids,
      guide,
      reason: topics.get(
        [...questions, ...chapters].find((q) => q.topic === topic).slug,
      )[1],
    });
  }
  for (const r of sources) {
    const [name, task, tip] = tools.get(r.id);
    r.keywords = r.topic + " " + r.name;
    r.keywords = r.keywords.replace(/[一-鿿]+/g, "");
    r.name = name;
    r.task = task;
    r.tip = tip;
    r.topic = lookup.get(r.topic);
    r.short =
      name.length <= 19
        ? name
        : name
            .split(/ [–(-]/)[0]
            .slice(0, 18)
            .trim() + "…";
    if (r.fallback)
      r.fallback.note =
        "If this site is unavailable, try the alternative below. Its coverage may differ.";
  }
  if (new Set(lookup.values()).size !== lookup.size)
    throw Error("Duplicate English topic");
  const byId = new Map(sources.map((r) => [r.id, r]));
  for (const pair of links) pair[2] = byId.get(pair[1]).task;
  rows("guides").forEach(([title, lead, ...notes], i) => {
    const warning = notes.pop(),
      steps = guides[i][2];
    if (steps.length !== notes.length) throw Error(title);
    guides[i] = [title, lead, steps.map(([id], j) => [id, notes[j]]), warning];
  });
  mkdirSync("en", { recursive: true });
}
export function scripts() {
  for (const name of ["app", "projects", "explore", "charts"]) {
    let src = readFileSync(name + ".js", "utf8");
    if (name === "charts") {
      writeFileSync("en/charts.js", src);
      continue;
    }
    let js = translate(src)
      .replaceAll("。", ". ")
      .replaceAll("，", ", ")
      .replaceAll("「", "“")
      .replaceAll("」", "”")
      .replaceAll("？", "?")
      .replaceAll("（", " (")
      .replaceAll("）", ")");
    if (name === "explore") js = js.replaceAll("Back${", "Back to ${");
    writeFileSync("en/" + name + ".js", js);
  }
  if (pending.size)
    throw Error("Missing English labels: " + [...pending].join("|"));
}

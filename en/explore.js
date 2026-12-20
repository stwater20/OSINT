const {
  metrics,
  groups,
  sources,
  links,
  guides,
  guideOrder,
  intents,
  directIntents,
  chapters,
  everyday,
  aliases,
  filler,
} = JSON.parse($("#records").textContent);
const byId = new Map(sources.map((r) => [r.id, r]));
const tw = document.body.classList.contains("taiwan");
const search = $("#query"),
  world = $("#world"),
  view = $("#viewport"),
  detail = $("#detail");
const stacked = matchMedia("(max-width: 960px)");
const compact = matchMedia("(max-width: 760px)");
const cells = all("article");
const access = $("#access"),
  outline = $("#outline"),
  cards = new Map(cells.map((c) => [c.dataset.id, c]));
const saved = new Set(load("saved", []));
const boot = new URLSearchParams(location.hash.slice(1));
if (tw && boot.has("saved")) {
  const ids = boot.get("saved").split(",");
  for (const r of sources)
    if (r.group >= 6 && ids.includes(new URL(r.url).hostname))
      saved.add(new URL(r.url).href);
  save("saved", [...saved]);
  boot.delete("saved");
  history.replaceState(
    null,
    "",
    location.pathname + location.search + (boot.size ? "#" + boot : ""),
  );
}

const address = (r) => new URL(r.url).href;
const englishUI = document.documentElement.lang === "en";
const name = (r) => (!englishUI && r.group < 6 ? r.name : r.short);
const liked = (r) => saved.has(address(r));
const fillerPattern = new RegExp(filler, "g");
// The same URL may appear in more than one original Framework branch.
const routes = new Map();
const pathKey = ([i, ...parts]) => [chapters[i].slug, ...parts].join("/");
for (const r of sources) {
  for (const path of r.fw?.paths || []) {
    const key = pathKey(path);
    if (!routes.has(key)) {
      const [i, ...parts] = path;
      routes.set(key, {
        title: chapters[i].topic,
        label: parts.join(" / ") || chapters[i].english,
        ids: new Set(),
      });
    }
    routes.get(key).ids.add(r.id);
  }
}
let routeKey = "";
// Keep older associations valid for previously shared maps. Prefer a concrete
// verification step or a shared upstream branch over catalog order.
const pairings = [
  ["ref15", "ref10", "Check the registrar"],
  ["ref15", "ref12", "Check Taiwan records"],
  ["ref15", "ref13", "Read safety warnings"],
  ["ref15", "ref14", "Report phishing"],
  ["ref15", "wayback", "Compare earlier versions"],
  ["ref10", "ref11", "Find the registry"],
  ["ref10", "ref12", "Check Taiwan registration"],
  ["ref12", "ref13", "Check safety warnings"],
  ["ref13", "ref14", "Report a suspicious page"],
  ["ref13", "ref2_65", "Compare safety ratings"],
  ["ref13", "ref18", "Check certificate dates"],
  ["ref14", "ref74", "Check scam notices"],
  ["ref16", "ref2_115", "Compare traffic"],
  ["ref16", "ref2_109", "Compare rankings"],
  ["ref2_121", "ref2_119", "Check redirects"],
  ["ref2_119", "ref13", "Review warnings"],
  ["ref2_126", "wayback", "Check version dates"],
];
const related = (r) => {
  const choices = new Map();
  const add = (id, why) => {
    if (id !== r.id && byId.has(id) && !choices.has(id))
      choices.set(id, { r: byId.get(id), why });
  };
  for (const [a, b, why] of links) {
    if (a === r.id) add(b, why);
    else if (b === r.id)
      add(
        a,
        why === r.task || r.group >= 6 || byId.get(a).group >= 6
          ? byId.get(a).task
          : why,
      );
  }
  for (const [a, b, why] of pairings) {
    if (a === r.id) add(b, why);
    else if (b === r.id) add(a, byId.get(a).task);
  }
  if (r.fallback) add(r.fallback.alternate, "Alternative");
  for (const [, , steps] of guides) {
    const i = steps.findIndex(([id]) => id === r.id);
    if (i !== -1 && steps[i + 1]) add(steps[i + 1][0], "Next guide step");
  }
  const c = chapters[r.chapter];
  if (c) {
    const candidates = new Map();
    function nearby(ids, why) {
      const start = ids.indexOf(r.id);
      for (let j = 1; j < ids.length && candidates.size < 3; j++) {
        const id = ids[(start + j) % ids.length];
        if (!candidates.has(id)) candidates.set(id, why);
      }
    }
    for (const p of r.fw?.paths || [])
      nearby([...routes.get(pathKey(p)).ids], "Same category");
    nearby(c.ids, "Similar tool");
    for (const [id, why] of candidates) add(id, why);
    for (const id of c.anchors.slice(0, 2)) add(id, "Related source");
  }
  return [...choices.values()];
};
const groupName = (g) => groups[g][0];
const fulltext = (r) =>
  [
    chapters[r.chapter]?.english,
    r.fw?.name,
    r.fw?.paths
      .map(([i, ...parts]) => [chapters[i].english, ...parts].join(" "))
      .join(" "),
    r.fw?.bestFor,
    r.fw?.input,
    r.fw?.output,

    r.topic,
    r.access,
    r.name,
    r.task,
    r.short,
    r.tip,
    r.keywords,
    r.url,
    groupName(r.group),
    r.group >= 6 ? "Taiwan Taiwan government" : "global",
  ]
    .join(" ")
    .toLowerCase();
const normalize = (s) =>
  s.normalize("NFKC").toLowerCase().replaceAll("臺", "台");
const index = new Map(sources.map((r) => [r, normalize(fulltext(r))]));
const modes = all("button[data-mode]");
let graphPage = 0,
  mode = "graph",
  topic = "",
  fav = false,
  cat = null,
  selected = null,
  results = [],
  zoom = 1,
  dx = 0,
  dy = 0;
function favorite(r) {
  const url = address(r);
  if (liked(r)) saved.delete(url);
  else saved.add(url);
  save("saved", [...saved]);
  const top = $("#list").scrollTop;
  filter();
  $("#list").scrollTop = top;
  if (selected)
    $("#detail .star").setAttribute("aria-pressed", liked(selected));
  else draw();
}
// Match questions locally. Prefer the most specific phrase and keep ordinary multi-keyword searches.
const compactText = (value) =>
  englishUI
    ? normalize(value).replace(/[^a-z0-9]/g, "")
    : normalize(value).replace(/[\s??. , 、！!“”]/gu, "");
const questionMap = new Map(
  [...intents, ...chapters].map((item) => [item.topic, item]),
);
const chapterPatterns = chapters.map((c) => ({
  ...c,
  keywords: [c.topic, ...c.keywords.split(" ")],
}));
const patterns = [...directIntents, ...intents, ...chapterPatterns]
  .flatMap((item) =>
    [...item.keywords, ...(item.title ? [item.title] : [])].map((keyword) => ({
      term: compactText(keyword),
      item,
    })),
  )
  .filter(({ term }) => term.length)
  .sort((a, b) => b.term.length - a.term.length);
function compareTools(r) {
  const choices = r.review.peers.map((id) => byId.get(id));
  openPanel(
    "Compare tools",
    `<label class="comparePick">Compare ${escapeText(r.name)} with<select id="peerPick"></select></label><div id="comparison"></div><p class="deskHint">Check fees and account requirements on each site.</p>`,
  );
  const picker = $("#peerPick");
  for (const x of choices) picker.add(new Option(x.name, x.id));
  function build() {
    const el = $("#comparison");
    el.replaceChildren();
    for (const x of [r, byId.get(picker.value)]) {
      const card = projects.put(el, "section", "");
      const review = x.review;
      projects.put(card, "h3", x.name);
      projects.put(card, "p", x.task);
      const dl = projects.put(card, "dl", "");
      for (const [k, v] of [
        ["Difficulty", review.level + " · " + review.reason],
        ["Cost", review.cost],
        ["Account", review.login],
        ["Access", review.install ? "Install" : x.access],
        ["Notes", x.fallback?.note || x.tip || chapters[x.chapter]?.answer],
      ]) {
        projects.put(dl, "dt", k);
        projects.put(dl, "dd", v);
      }
      projects.put(card, "a", "Full guide").href = "tools/" + x.id + ".html";
      if (x !== r)
        projects.put(card, "button", "Open in graph", () => {
          panel.close();
          show(x, true, true);
        });
    }
  }
  picker.onchange = build;
  build();
}
function suggestQuestions(q, intent) {
  const el = $("#searchHelp");
  el.hidden = true;
  el.replaceChildren();
  if (!q) return;
  if (intent?.reason && results.some((x) => intent.ids.includes(x.id))) {
    el.hidden = false;
    projects.put(el, "span", intent.reason);
    const ids = intent.ids
      .map((id) => byId.get(id))
      .filter((x) => results.includes(x));
    if (intent.guide)
      projects.put(el, "a", "Step-by-step guide").href =
        "guides/" + intent.guide + ".html";
    for (const r of ids.slice(0, 3))
      projects.put(el, "button", r.short, () => show(r));
  } else if (!results.length && !fav && !access.value) {
    const input = compactText(q).slice(0, 120);
    const pairs = (t) =>
      new Set(
        Array.from({ length: t.length - 1 }, (_, i) => t.slice(i, i + 2)),
      );
    const tokens = pairs(input);
    const scored = new Map();
    for (const { term, item } of patterns) {
      const info = questionMap.get(item.topic);
      const size = [...pairs(term)].filter((t) => tokens.has(t)).length;
      if (!info || size < 1) continue;
      const score = (2 * size) / (term.length + input.length);
      if (score > (scored.get(info) || 0)) scored.set(info, score);
    }
    const list = [...scored].sort((a, b) => b[1] - a[1]).slice(0, 3);
    el.hidden = false;
    projects.put(el, "span", list.length ? "Try these topics" : "Try a common question");
    for (const [info] of list.length
      ? list
      : intents.slice(0, 3).map((item) => [item]))
      projects.put(el, "button", info.topic, () => {
        search.value = info.title;
        $("#search").requestSubmit();
      });
  }
}

const conversations = everyday.map((it) => ({
  ...it,
  subject: new RegExp(it.subject),
  question: new RegExp(it.question),
}));
function findIntent(q) {
  const value = compactText(q);
  if (!value) return;
  const match = conversations.find(
    (it) => it.subject.test(value) && it.question.test(value),
  );
  if (match) return match;
  const plain = value.replace(fillerPattern, "");
  return patterns.find(({ term }) =>
    term.length <= 3 && /^[a-z]+$/.test(term)
      ? value === term
      : value.includes(term) || plain.includes(term),
  )?.item;
}
function matchesAccess(r) {
  switch (access.value) {
    case "simple":
      return r.review.level === "Beginner";
    case "free":
      return r.review.cost === "Free";
    case "account":
      return r.review.login !== "Unknown";
    case "framework":
      return !!r.fw;
    case "local":
      return !r.fw;
    case "api":
      return !!r.fw?.api;
    default:
      return !access.value || access.value === r.access;
  }
}
function filter() {
  const q = normalize(search.value.trim()),
    words = q.split(/\s+/);
  const intent = findIntent(q);
  const shortQuery = /^[a-z]{1,3}$/.test(q)
    ? new RegExp("\\b" + q + "\\b")
    : null;
  const matchedChapter = chapters.find(
    (c) => normalize(c.english) === q || normalize(c.topic) === q,
  );

  const scores = new Map();
  const local = englishUI
    ? q.includes("taiwan")
    : q.includes("Taiwan") && !q.includes("overseas");
  const exact =
    !intent?.prefer &&
    words.length > 1 &&
    sources.some((r) => words.every((w) => index.get(r).includes(w)));

  results = sources.filter((r) => {
    if (
      (routeKey && !routes.get(routeKey).ids.has(r.id)) ||
      (cat !== null && r.group !== cat) ||
      (topic && r.topic !== topic) ||
      (fav && !liked(r)) ||
      !matchesAccess(r)
    )
      return false;
    if (!q && !fav && !routeKey && cat === null && r.group >= 6 !== tw)
      return false;
    const text = index.get(r);
    const priority = intent?.ids.indexOf(r.id) ?? -1;
    const c = chapters[r.chapter];
    if (
      c &&
      !(intent?.prefer && priority >= 0) &&
      (matchedChapter === c || (intent?.slug === c.slug && !exact))
    ) {
      scores.set(
        r,
        normalize(r.name) === q
          ? -10
          : normalize(r.task).includes(q)
            ? -4
            : normalize(r.name).includes(q)
              ? -3
              : 0,
      );
      return true;
    }
    if (
      priority >= 0 &&
      !exact &&
      (!local ||
        r.group >= 6 ||
        !intent.ids.some((id) => byId.get(id).group >= 6))
    ) {
      scores.set(r, priority - 20);
      return true;
    }
    if (
      !words.every(
        (w) =>
          (shortQuery ? shortQuery.test(text) : text.includes(w)) ||
          (aliases[w] && text.includes(normalize(aliases[w]))),
      )
    )
      return false;
    if (q) {
      if (normalize(r.name) === q) {
        scores.set(r, -30);
        return true;
      }
      const rank = [r.name, r.topic, r.task, r.keywords, r.tip].findIndex((f) =>
        normalize(f).includes(q),
      );
      scores.set(r, rank === -1 ? 6 : rank);
    }
    return true;
  });
  if (q) results.sort((a, b) => scores.get(a) - scores.get(b));
  const guide = questionMap.get(
    topic ||
      (intent && results.some((r) => r.topic === intent.topic)
        ? intent.topic
        : results[0]?.topic),
  );
  const match = $("#match");
  match.hidden = !(
    guide &&
    results.some((r) => r.topic === guide.topic) &&
    (q || topic)
  );
  if (!match.hidden) {
    match.href = "topics/" + guide.slug + ".html";
    match.innerHTML = icon("book") + "<span>" + guide.title + "</span>";
  }
  suggestQuestions(q, intent);
  if (q.length >= 2 && !fav && !access.value) {
    const metric = metrics.find(([label, href, keywords]) =>
      words.every((w) => normalize(label + " " + keywords).includes(w)),
    );
    if (metric) {
      const help = $("#searchHelp");
      help.hidden = false;
      projects.put(
        help,
        "a",
        (englishUI ? "Charts" : "Charts") + " · " + metric[0],
      ).href = metric[1];
    }
  }
  const matches = new Set(results);
  for (const [id, c] of cards) {
    const r = byId.get(id);
    c.hidden = !matches.has(r);
    c.querySelector(".star").setAttribute("aria-pressed", liked(r));
  }
  const list = $("#list");
  // Reorder only visible matches and leave the default catalog interleaved.
  const order = q
    ? results.map((r) => cards.get(r.id))
    : cells.filter((c) => !c.hidden);
  const visible = list.querySelectorAll("article:not([hidden])");
  if (order.some((card, i) => visible[i] !== card)) {
    const fragment = document.createDocumentFragment();
    for (const card of order) fragment.append(card);
    list.insertBefore(fragment, $("#empty"));
  }
  $("#workspace").classList.toggle(
    "filtered",
    !!q || fav || cat !== null || !!access.value || !!routeKey,
  );
  $("#list").scrollTop = 0;
  $("#result").textContent =
    (routeKey
      ? routes.get(routeKey).title
      : cat !== null
        ? topic || groupName(cat)
        : fav
          ? "Saved"
          : q
            ? "Results"
            : "All tools") +
    " · " +
    results.length;
  $("#reset").hidden = !(cat !== null || q || fav || access.value || routeKey);
  $("#favs").setAttribute("aria-pressed", fav);
  $(".tabs").classList.toggle("filtering", fav || !!q);
  $("#empty").hidden = !!results.length;
  const empty = $("#empty");
  empty.textContent =
    fav && !saved.size
      ? "Select a bookmark to save a tool."
      : "No match. Try another keyword.";
  if (!results.length && q) {
    empty.textContent =
      access.value || fav || cat !== null
        ? "No match. Reset the filters and try again."
        : "No match. Try a shorter query or use Google for more results.";
    function searchGoogle(label, terms) {
      const form = document.createElement("form");
      form.method = "get";
      form.action = "https://www.google.com/search";
      form.target = "_blank";
      form.rel = "noopener noreferrer";
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = "q";
      input.value = terms;
      const submit = document.createElement("button");
      submit.type = "submit";
      submit.innerHTML = icon("search");
      submit.append(label);
      form.append(input, submit);
      empty.append(form);
    }
    searchGoogle("Use Google Search", search.value.trim());
    if (tw)
      searchGoogle("Taiwan government only", "site:gov.tw " + search.value.trim());
    projects.put(
      empty,
      "small",
      "Only a click sends the search to Google. Remove personal information first.",
    );
  }
}
function sync() {
  const params = new URLSearchParams();
  if (projectId !== "inbox") params.set("project", projectId);
  if (search.value.trim()) params.set("q", search.value.trim());
  if (access.value) params.set("access", access.value);
  if (fav) params.set("favorites", "1");
  if (mode !== "graph") params.set("view", mode);
  if (cat !== null) params.set("group", groupName(cat));
  if (topic) params.set("topic", topic);
  if (routeKey) params.set("branch", routeKey);
  if (graphPage) params.set("page", graphPage + 1);
  if (selected) {
    params.set("tool", selected.id);
    if (visits.length > 1) {
      params.set("walk", encodeVisits());
      params.set("at", cursor);
      const snapshot = new URLSearchParams();
      for (const key of ["walk", "at", "tool"])
        snapshot.set(key, params.get(key));
      lastWalk = "#" + snapshot;
    }
  }
  history.replaceState(
    null,
    "",
    location.pathname + location.search + (params.size ? "#" + params : ""),
  );
  // Use stable identifiers only for the switch. Existing links keep readable labels.
  if (cat !== null) params.set("group", cat);
  if (topic) params.set("topic", questionMap.get(topic).slug);
  setLanguageLink(params.size ? "#" + params : location.hash);
}
function browse(page = 0) {
  graphPage = page;
  selected = null;
  visits = [];
  cursor = -1;
  detail.hidden = true;
  $("#shelf").hidden = false;
  filter();
  draw();
  sync();
}
function reset() {
  routeKey = "";
  topic = access.value = "";
  search.value = "";
  cat = null;
  fav = false;
  browse();
}
function focusGroup(g, t = "") {
  routeKey = "";
  topic = t;
  cat = g;
  browse();
  revealMap();
}
const escapeText = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
function provenance(r) {
  const meta = r.fw;
  if (!meta)
    return '<div class="provenance"><a href="license.html">OSINT Lab</a></div>';
  const flags = [
    { free: "Free", freemium: "Freemium", paid: "Paid" }[meta.pricing],
    meta.api && "Offers API",
    meta.registration && "Registration required",
    meta.localInstall && "Install",
  ].filter(Boolean);
  const rows = [
    ["Original name", meta.name !== r.name && meta.name],
    ["Purpose", meta.bestFor],
    ["You provide", meta.input],
    ["You get", meta.output],
  ].filter(([, value]) => value);
  return `<details class="provenance"><summary>OSINT Framework</summary>${meta.paths.map(([i, ...path]) => `<a href="topics/${chapters[i].slug}.html#${r.id}">${escapeText([chapters[i].topic, ...path].join(" › "))}</a>`).join("")}<dl>${rows.map(([label, value]) => `<dt>${label}</dt><dd lang="en">${escapeText(value)}</dd>`).join("")}</dl>${flags.join(" · ")} </details>`;
}
// A visit stores its parent, so going back never discards a sibling branch.
let visits = [],
  cursor = -1,
  lastWalk = "";
const ancestry = () => {
  const path = [];
  for (let i = cursor; i >= 0; i = visits[i].parent) path.push(i);
  return path.reverse();
};
function navigateVisit(index) {
  cursor = index;
  show(visits[index].r, false);
}
function recordVisit(r, manual = false) {
  if (!selected) {
    visits = [];
    cursor = -1;
  }
  const existing = visits.findIndex((v) => v.r === r);
  if (existing >= 0) {
    cursor = existing;
    return;
  }
  const why = manual
    ? null
    : selected
      ? related(selected).find((x) => x.r === r)?.why
      : "Start";
  visits.push({
    r,
    parent: cursor,
    manual: manual && !why,
    why: why || "Added manually",
  });
  cursor = visits.length - 1;
}
function loadWalk(params, tool) {
  const records = [];
  for (const item of (params.get("walk") || "").split(",")) {
    const [id, p, flag] = item.split(":");
    const r = byId.get(id),
      parent = Number(p);
    if (
      !r ||
      !Number.isInteger(parent) ||
      parent >= records.length ||
      parent < (records.length ? 0 : -1)
    )
      return false;
    const why =
      parent < 0
        ? "Start"
        : related(records[parent].r).find((v) => v.r === r)?.why;
    const manual = parent >= 0 && flag === "m";
    if (!why && !manual) return false;
    records.push({ r, parent, manual, why: manual ? "Added manually" : why });
  }
  const index = Number(params.get("at"));
  if (!Number.isInteger(index) || records[index]?.r !== tool) return false;
  visits = records;
  navigateVisit(index);
  return true;
}
const canvas = $("#canvasDialog"),
  panel = $("#graphDialog"),
  mapPanel = $("#map");
let revealSuggestions = true,
  suggestionPage = 0,
  lastFocus = "",
  walkZoom = null;
const encodeVisits = () =>
  visits.map((v) => v.r.id + ":" + v.parent + (v.manual ? ":m" : "")).join(",");
function snapshotHash() {
  const p = new URLSearchParams({ tool: selected.id });
  if (visits.length > 1) {
    p.set("walk", encodeVisits());
    p.set("at", cursor);
  }
  return "#" + p;
}
function openPanel(title, body) {
  $("#panelTitle").textContent = title;
  $("#panelContent").innerHTML = body;
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
}
$("#closeDialog").onclick = () => panel.close();
panel.onclick = (e) => {
  if (e.target !== panel) return;
  const rect = panel.getBoundingClientRect();
  if (
    e.clientX < rect.left ||
    e.clientX > rect.right ||
    e.clientY < rect.top ||
    e.clientY > rect.bottom
  )
    panel.close();
};
function toggleCanvas() {
  if (canvas.open) {
    canvas.close();
    return;
  }
  canvas.append(mapPanel);
  canvas.showModal();
  $("#expand").innerHTML = icon("shrink");
  $("#expand").title = "Exit full screen";
  $("#expand").setAttribute("aria-label", "Exit full screen");
  $("#expand").focus();
  draw();
}
canvas.onclose = () => {
  canvas.before(mapPanel);
  $("#expand").innerHTML = icon("expand");
  $("#expand").title = "Expand graph";
  $("#expand").setAttribute("aria-label", "Expand graph");
  draw();
  $("#expand").focus({ preventScroll: true });
};
$("#expand").onclick = toggleCanvas;
$("#scaleLabel").onclick = () => {
  zoom = 1;
  if (selected) walkZoom = 1;
  dx = dy = 0;
  position();
};
$("#recenter").onclick = () => {
  walkZoom = null;
  draw();
};
$("#suggest").onclick = () => {
  revealSuggestions = !revealSuggestions;
  draw();
};
$("#addTool").onclick = () => {
  openPanel(
    "Add tool",
    `<p>Choose another tool. The line records the order of your research.</p>
 <input id="lookupTool" type="search" placeholder="Search by name, task or URL" aria-label="Find a tool">
 <div id="toolMatches"></div>`,
  );
  const input = $("#lookupTool"),
    list = $("#toolMatches");
  function suggestTools() {
    const q = normalize(input.value.trim());
    const terms = q.split(/\s+/);
    const group = sources.filter(
      (r) => r !== selected && terms.every((t) => index.get(r).includes(t)),
    );
    const rank = (r) =>
      q
        ? normalize(r.name).startsWith(q)
          ? 0
          : normalize(r.task).includes(q)
            ? 1
            : 2
        : liked(r)
          ? 0
          : r.topic === selected.topic
            ? 1
            : 2;
    group.sort((a, b) => rank(a) - rank(b));
    list.replaceChildren();
    for (const r of group.slice(0, 40)) {
      const b = document.createElement("button");
      const prev = visits.findIndex((v) => v.r === r);
      b.className = "matchTool " + groups[r.group][2];
      b.innerHTML = `<span class="tile">${icon(r.icon)}</span><span><b>${escapeText(r.name)}</b><small>${escapeText(r.task)}</small></span>${prev < 0 ? icon("plus") : "Return to tool"}`;
      b.onclick = () => {
        panel.close();
        if (prev < 0) show(r, true, true);
        else navigateVisit(prev);
      };
      list.append(b);
    }
    if (!group.length) list.textContent = "No other tools found. Try different keywords.";
  }
  input.oninput = suggestTools;
  suggestTools();
  input.focus();
};
function library() {
  const maps = load("maps", []);
  openPanel(
    "My graphs",
    `<p>Only tools and connections are saved in this browser. Search terms stay out.</p>${selected ? `<form id="saveWalk"><input maxlength="70" required aria-label="Graph name" placeholder="Name this graph" value="${escapeText(visits[0].r.short).replaceAll('"', "&quot;")} · ${visits.length} steps"><button class="primary">Save</button></form>` : ""}<div id="savedWalks"></div><small id="mapStatus" role="status"></small>`,
  );
  const drawLibrary = () => {
    const out = $("#savedWalks");
    out.replaceChildren();
    if (!maps.length)
      out.textContent = "Open a tool and choose a second one to save the route.";
    maps.forEach(({ title, hash, count }, i) => {
      if (typeof hash !== "string" || !hash.startsWith("#tool=")) return;
      const row = document.createElement("div"),
        link = document.createElement("a"),
        remove = document.createElement("button");
      link.textContent = title + " · " + count + " tools";
      link.href = hash;
      link.onclick = (e) => {
        e.preventDefault();
        panel.close();
        if (location.hash !== hash) history.pushState(null, "", hash);
        restore();
      };
      remove.textContent = "Remove";
      remove.onclick = () => {
        if (!confirm("Remove this graph from the browser?")) return;
        maps.splice(i, 1);
        save("maps", maps);
        drawLibrary();
      };
      row.append(link, remove);
      out.append(row);
    });
  };
  drawLibrary();
  if (selected)
    $("#saveWalk").onsubmit = (e) => {
      e.preventDefault();
      const title = $("#saveWalk input").value.trim();
      if (!title) return;
      const hash = snapshotHash();
      const prev = maps.findIndex((m) => m.hash === hash && m.title === title);
      if (prev >= 0) maps.splice(prev, 1);
      maps.unshift({ title, hash, count: visits.length });
      save("maps", maps);
      drawLibrary();
      $("#mapStatus").textContent =
        load("maps", [])[0]?.hash === hash
          ? "Graph saved"
          : "Storage unavailable. Copy the share link instead.";
    };
}
// Export all visited branches, excluding suggested nodes and private annotations.
async function exportDiagram(type) {
  const nodes = visits.map((v, i) => ({ ...v, i, kids: [] }));
  for (const node of nodes)
    if (node.parent >= 0) nodes[node.parent].kids.push(node);
  let rows = 0,
    cols = 1;
  function layout(node, depth) {
    cols = Math.max(cols, depth + 1);
    node.x = 22 + depth * 276;
    for (const child of node.kids) layout(child, depth + 1);
    node.y = node.kids.length
      ? (node.kids[0].y + node.kids.at(-1).y) / 2
      : 58 + rows++ * 98;
  }
  for (const n of nodes) if (n.parent < 0) layout(n, 0);
  const w = cols * 276 + 14,
    h = rows * 98 + 62;
  const links = nodes
    .filter((n) => n.parent >= 0)
    .map((n) => {
      const p = nodes[n.parent];
      return `<path d="M${p.x + 230} ${p.y + 36} C${p.x + 259} ${p.y + 36} ${n.x - 29} ${n.y + 36} ${n.x} ${n.y + 36}" fill="none" stroke="#55a0b3" stroke-width="2"/>`;
    });
  const body = nodes.map(
    ({ r, x, y, i }) =>
      `<g transform="translate(${x},${y})"><rect width="230" height="72" rx="15" fill="${i === cursor ? "#d6f5fc" : "white"}" stroke="#68b3ca"/><text x="12" y="28" font-size="15" font-weight="bold">${i + 1}. ${escapeText(r.name.length > 21 ? r.short : r.name)}</text><text x="12" y="52" font-size="12" fill="#216683">${escapeText(r.topic)}</text></g>`,
  );
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="sans-serif" fill="#153b55"><rect width="100%" height="100%" fill="#eff8fb"/><text x="22" y="35" font-size="19" font-weight="bold">OSINT Lab</text>${links.join("")}${body.join("")}</svg>`;
  let blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
  if (type === "png") {
    const image = new Image(),
      url = URL.createObjectURL(blob);
    try {
      image.src = url;
      await image.decode();
      const canvas = document.createElement("canvas"),
        scale = Math.min(2, 8192 / w, 8192 / h, Math.sqrt(15000000 / (w * h)));
      canvas.width = Math.ceil(w * scale);
      canvas.height = Math.ceil(h * scale);
      canvas
        .getContext("2d")
        .drawImage(image, 0, 0, canvas.width, canvas.height);
      blob = await new Promise((ok) => canvas.toBlob(ok, "image/png"));
      if (!blob) throw Error("PNG");
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "OSINT-map." + type;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}

$("#library").onclick = library;
$("#shareWalk").onclick = () => {
  const shareURL = new URL(location.href);
  shareURL.hash = snapshotHash();
  shareURL.search = "";
  const url = shareURL.href;
  const lines = visits.map(
    ({ r, parent, why }, i) =>
      `${i + 1}. [${r.name}](${r.url})　${r.task}\n   ${parent < 0 ? "Start" : "From step " + (parent + 1) + " steps · " + why}`,
  );
  openPanel(
    "Share this graph",
    `<p>The link includes ${visits.length} tools, connections and your position. It excludes searches and bookmarks.</p><input id="shareURL" aria-label="Graph URL" readonly><div class="shareActions"><button id="copyWalk" class="primary">Copy link</button><button id="reportWalk">Download Markdown notes</button><button id="svgLab">SVG ↓</button><button id="pngLab">PNG ↓</button></div><small id="mapStatus" role="status"></small>`,
  );
  const input = $("#shareURL"),
    msg = $("#mapStatus");
  input.value = url;
  $("#copyWalk").onclick = async () => {
    try {
      await navigator.clipboard.writeText(url);
      msg.textContent = "Link copied";
    } catch {
      input.select();
      msg.textContent = "Copy the selected URL manually";
    }
  };
  for (const type of ["png", "svg"])
    $("#" + type + "Lab").onclick = () =>
      exportDiagram(type).catch(
        () =>
          (msg.textContent =
            "PNG / SVG · " +
            (document.documentElement.lang === "en"
              ? "Export failed"
              : "Export failed")),
      );
  $("#reportWalk").onclick = () => {
    const blob = new Blob(
      [
        ["# OSINT Lab Research notes", "[Open interactive graph](" + url + ")", ...lines].join(
          "\n\n",
        ),
      ],
      { type: "text/markdown;charset=utf-8" },
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "osint-map.md";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
};
let projectId = "inbox",
  graphNoticeTimer;
function openEvidence() {
  const r = selected;
  const parent = visits[visits[cursor].parent]?.r;
  openPanel(
    "Write a note",
    `<div class="box attach">
 <div class="rowActions"><select id="recordProject" aria-label="Choose project"></select><button id="newRecordProject">New project</button></div>
 <form id="quickProject" hidden><label>New project name<input name="name" required maxlength="70"></label><button class="primary">Create and select</button></form>
 <h3 id="recordNodeName"></h3><div id="nodeNotes"></div>
 <div class="rowActions"><button id="saveRoute">Save graph only</button><a id="openDesk">View notes</a></div>
 <p class="deskHint">Notes and graphs stay in this browser. Shared graph links exclude your notes.</p>
 <form id="nodeForm">` +
      projects.fields +
      `<button class="primary">Save note and graph</button></form></div>`,
  );
  const pick = $("#recordProject"),
    form = $("#nodeForm");
  projects.options(pick, projectId);
  $("#recordNodeName").textContent = parent
    ? parent.name + " → " + r.name
    : r.name;
  function display() {
    const p = projects.get(pick.value);
    $("#openDesk").href = "desk.html#project=" + p.id;
    const list = $("#nodeNotes");
    list.replaceChildren();
    for (const n of p.notes.filter((n) => n.tool === r.id)) {
      const d = projects.put(list, "details", "");
      projects.put(d, "summary", n.date + " · " + n.title);
      projects.put(
        d,
        "p",
        [n.rating, "Confidence " + n.confidence, n.body, n.reason]
          .filter(Boolean)
          .join(" · "),
      );
    }
    const draft = Object.fromEntries(new FormData(form));
    projects.prepare(
      form,
      p,
      form.dataset.ready ? { ...draft, parent: "" } : {},
    );
    form.dataset.ready = "1";
    form.elements.reason.placeholder = parent
      ? "What led you here?"
      : "Explain how this relates to your question.";
  }
  pick.onchange = display;
  display();
  const quick = $("#quickProject");
  $("#newRecordProject").onclick = () => {
    quick.hidden = !quick.hidden;
    if (!quick.hidden) quick.elements.name.focus();
  };
  quick.onsubmit = (e) => {
    e.preventDefault();
    const id = projects.create(quick.elements.name.value);
    if (!id) return;
    projects.options(pick, id);
    quick.hidden = true;
    display();
  };
  function attach(withNote) {
    const hash = snapshotHash();
    const id = pick.value;
    if (
      !projects.change(id, (p) => {
        let m = p.maps.find((m) => m.hash === hash);
        if (!m) {
          m = {
            id: projects.uid(),
            hash,
            label:
              visits.length === 1
                ? r.name
                : visits[0].r.short + " → " + r.short,
            count: visits.length,
            page: tw ? "taiwan.html" : "index.html",
          };
          p.maps.push(m);
        }
        if (withNote)
          projects.addNote(p, form, {
            tool: r.id,
            toolName: r.name,
            mapId: m.id,
            from: parent?.name,
          });
      })
    )
      return;
    projectId = id;
    panel.close();
    sync();
    draw();
    $("#graphNotice").textContent = withNote
      ? "Note and graph saved"
      : "Graph saved";
    clearTimeout(graphNoticeTimer);
    graphNoticeTimer = setTimeout(
      () => ($("#graphNotice").textContent = ""),
      2500,
    );
    const flash = $("#recordNode span");
    flash.textContent = "Saved";
    setTimeout(() => {
      if (flash.textContent === "Saved") flash.textContent = "Note";
    }, 1700);
  }
  form.onsubmit = (e) => {
    e.preventDefault();
    attach(true);
  };
  $("#saveRoute").onclick = () => {
    if (
      ["title", "body", "url", "reason"].some((k) =>
        form.elements[k].value.trim(),
      ) &&
      !confirm("Saving only the graph will discard this unsaved note. Continue?")
    )
      return;
    attach(false);
  };
}
$("#recordNode").onclick = openEvidence;

function inspectCurrent() {
  if (!canvas.open) {
    detail.scrollTop = 0;
    detail.scrollIntoView({ block: "nearest" });
    detail.querySelector("h2").setAttribute("tabindex", "-1");
    detail.querySelector("h2").focus({ preventScroll: true });
    return;
  }
  const r = selected;
  openPanel(
    r.name,
    `<strong>${escapeText(r.task)}</strong>${howTo(r.tip || questionMap.get(r.topic).answer)}<div class="shareActions"><a class="primary" href="${r.url}" target="_blank" rel="noopener noreferrer">Open site</a><a href="tools/${r.id}.html">Full guide</a></div>`,
  );
}
function pruneBranch() {
  if (cursor <= 0) return;
  // Parents always precede children, so one pass removes the subtree and renumbers survivors.
  const kept = [],
    positions = new Map();
  for (const [i, v] of visits.entries()) {
    if (i === cursor || (v.parent >= 0 && !positions.has(v.parent))) continue;
    positions.set(i, kept.length);
    kept.push({ ...v, parent: positions.get(v.parent) ?? -1 });
  }
  const parent = positions.get(visits[cursor].parent);
  openPanel(
    "Remove branch",
    `<p>Remove“${escapeText(selected.name)}”and its connected branches, totaling ${visits.length - kept.length} tools? Saved graphs are kept.</p><div class="shareActions"><button id="cancelPrune">Cancel</button><button id="applyPrune" class="primary">Confirm removal</button></div>`,
  );
  $("#cancelPrune").onclick = () => panel.close();
  $("#applyPrune").onclick = () => {
    panel.close();
    visits = kept;
    lastWalk = "";
    navigateVisit(parent);
  };
}
function renderWalk() {
  const path = new Set(ancestry());
  const nodes = visits.map((visit, i) => ({ ...visit, i, children: [] }));
  const notes = projects.get(projectId)?.notes || [];
  const seen = new Set(visits.map((v) => v.r));
  const candidates = related(selected).filter((x) => !seen.has(x.r));
  const first = visits.length === 1;
  const vw = view.clientWidth,
    vh = view.clientHeight,
    phone = vw < 540;
  const batch = phone
    ? first
      ? 4
      : 2
    : first
      ? 6
      : Math.max(3, Math.min(6, Math.floor((vh - 10) / 70)));
  const focus = selected.id + "/" + cursor + "/" + visits.length;
  if (lastFocus !== focus) {
    suggestionPage = 0;
    lastFocus = focus;
  }
  const pages = Math.ceil(candidates.length / batch);
  suggestionPage = Math.min(suggestionPage, Math.max(0, pages - 1));
  if (revealSuggestions) {
    for (const { r, why } of candidates.slice(
      suggestionPage * batch,
      (suggestionPage + 1) * batch,
    )) {
      nodes.push({ r, parent: cursor, why, children: [] });
    }
  }
  $("#suggest").setAttribute("aria-pressed", revealSuggestions);
  $("#suggest").disabled = !candidates.length;
  $("#suggest").title = revealSuggestions ? "Hide suggestions" : "Show suggestions";
  $("#graphCount").textContent = visits.length + " tools";
  const hint = $("#mapHint");
  hint.innerHTML = `<div class="legend"><span>Visited</span><span>Next</span></div>
 ${pages > 1 && revealSuggestions ? `<button id="moreIdeas">More ${suggestionPage + 1}/${pages}</button>` : ""}
 <button id="inspectTool">Tool guide</button>
 ${cursor > 0 ? '<button id="prune">Remove branch</button>' : ""}
 ${first ? "" : '<button id="restartWalk">Restart</button>'}`;
  $("#inspectTool").onclick = inspectCurrent;
  if (cursor > 0) $("#prune").onclick = pruneBranch;
  if ($("#moreIdeas"))
    $("#moreIdeas").onclick = () => {
      suggestionPage = (suggestionPage + 1) % pages;
      draw();
    };
  if (!first)
    $("#restartWalk").onclick = () => {
      const r = selected;
      selected = null;
      show(r);
    };
  const cardWidth = phone
    ? Math.max(146, Math.min(220, Math.floor(vw / 2) - 20))
    : Math.max(166, Math.min(220, Math.floor(vw * 0.25)));
  const cardHeight = phone ? 58 : 64;
  world.style.setProperty("--card-width", cardWidth + "px");
  world.style.setProperty("--card-height", cardHeight + "px");
  let w, h;
  if (first) {
    w = Math.max(phone ? 328 : 650, Math.min(vw, 1140));
    h = Math.max(phone ? 258 : 295, Math.min(vh, 540));
    nodes[0].x = w / 2;
    nodes[0].y = phone && nodes.length > 1 ? 45 : h / 2;
    const total = nodes.length - 1;
    nodes.slice(1).forEach((n, i) => {
      if (phone) {
        n.x = total === 1 ? w / 2 : w * (i % 2 ? 0.75 : 0.25);
        n.y = total <= 2 ? h * 0.65 : h * (i < 2 ? 0.47 : 0.8);
      } else {
        const left = i % 2 === 0;
        const count = left ? Math.ceil(total / 2) : Math.floor(total / 2);
        n.x = left ? cardWidth / 2 + 22 : w - cardWidth / 2 - 22;
        n.y =
          count === 1
            ? h / 2
            : h *
              (count === 2
                ? 0.29 + 0.42 * Math.floor(i / 2)
                : 0.18 + 0.32 * Math.floor(i / 2));
      }
    });
  } else {
    let depth = 0,
      row = 0;
    for (const n of nodes) {
      n.level = 0;
      if (n.parent >= 0) {
        const parent = nodes[n.parent];
        n.level = parent.level + 1;
        parent.children.push(n);
      }
      depth = Math.max(depth, n.level);
    }
    const stack = [nodes[0]];
    while (stack.length) {
      const n = stack.pop();
      if (n.children.length) stack.push(...[...n.children].reverse());
      else n.row = row++;
    }
    // On narrow screens grow downwards and keep the active lineage in one column.
    const step = phone
      ? cardHeight + 57
      : cardWidth + Math.max(62, Math.min(104, vw * 0.095));
    const pitch = phone ? cardWidth + 18 : cardHeight + 20;
    w = phone ? row * pitch : (depth + 1) * step;
    h = phone ? (depth + 1) * step : row * pitch + 18;
    for (let i = nodes.length - 1; i >= 0; i--) {
      const n = nodes[i];
      if (n.children.length)
        n.row = (n.children[0].row + n.children.at(-1).row) / 2;
      if (phone) {
        const activeChild = n.children.find((child) => path.has(child.i));
        if (activeChild) n.row = activeChild.row;
        if (i === cursor) {
          const ideas = n.children.filter((child) => child.i === undefined);
          if (ideas.length) n.row = (ideas[0].row + ideas.at(-1).row) / 2;
        }
        n.x = (n.row + 0.5) * pitch;
        n.y = (n.level + 0.5) * step;
      } else {
        n.x = (n.level + 0.5) * step;
        n.y = (n.row + 0.5) * pitch + 9;
      }
    }
  }
  world.style.width = w + "px";
  world.style.height = h + "px";
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  svg.setAttribute("aria-hidden", "true");
  world.append(svg);
  for (const n of nodes) {
    const { r, i, why, parent } = n;
    const next = i === undefined,
      active = i === cursor;
    let edge;
    if (parent >= 0) {
      const prev = nodes[parent],
        mid = (prev.x + n.x) / 2;
      edge = document.createElementNS(svg.namespaceURI, "path");
      edge.setAttribute(
        "class",
        groups[r.group][2] +
          (next ? " suggested" : path.has(i) ? " walked" : ""),
      );
      // Give each suggestion its own branch instead of linking through the card above.
      const bend = n.y - cardHeight / 2 - 19;
      const middleY = (prev.y + n.y) / 2;
      const d =
        phone && !first
          ? `M${prev.x} ${prev.y + cardHeight / 2} C ${prev.x} ${middleY} ${n.x} ${middleY} ${n.x} ${n.y - cardHeight / 2}`
          : first && phone
            ? `M${prev.x} ${prev.y} V${bend - 10} Q${prev.x} ${bend} ${prev.x + (n.x < prev.x ? -10 : 10)} ${bend} H${n.x} V${n.y}`
            : `M ${prev.x} ${prev.y} C ${mid} ${prev.y} ${mid} ${n.y} ${n.x} ${n.y}`;
      edge.setAttribute("d", d);
      svg.append(edge);
    }
    const b = document.createElement("button");
    b.className =
      "visit " +
      (cardWidth < 185 ? "slim " : "") +
      groups[r.group][2] +
      (active
        ? " current"
        : next
          ? " peer proposed"
          : path.has(i)
            ? " visited"
            : "");
    b.style.left = n.x + "px";
    b.style.top = n.y + "px";
    const caption = next
      ? /Same category|Similar tool|Related source|Next guide step/.test(why)
        ? r.task
        : why
      : active
        ? n.manual
          ? "Added manually"
          : r.topic
        : why;
    const display = r.name.length > 24 ? r.short : r.name;
    b.title = r.name + " · " + r.task + " (" + why + ")";
    b.setAttribute(
      "aria-label",
      (next ? "Related questions" : active ? "Save note" : "Return to") +
        r.name +
        ", " +
        caption,
    );
    b.innerHTML = `<span class="visitIcon">${icon(r.icon)}</span><span class="visitText"><b>${escapeText(display)}</b><small>${escapeText(caption)}</small></span>${next ? '<span class="endPort">' + icon("plus") + "</span>" : `<span class="visitNo">${active ? "Here · " : ""}${String(i + 1).padStart(2, "0")}</span>`}`;
    if (!next) {
      const found = notes.filter((note) => note.tool === r.id);
      if (found.length) {
        const label = projects.put(b, "span", found.length + " notes");
        label.className = "evidenceBadge";
        b.setAttribute(
          "aria-label",
          b.getAttribute("aria-label") + ", " + label.textContent + "Note",
        );
      }
    }
    if (active) b.setAttribute("aria-current", "step");
    b.onclick = () =>
      active ? openEvidence() : next ? show(r) : navigateVisit(i);
    b.onmouseenter = b.onfocus = () => edge?.classList.add("pointed");
    b.onmouseleave = b.onblur = () => edge?.classList.remove("pointed");
    world.append(b);
  }
  zoom =
    walkZoom ??
    (phone && !first
      ? Math.min(1, vw / (2 * (cardWidth + 18)), vh / 340)
      : Math.min(1, Math.max(first ? 0.72 : 0.8, Math.min(vw / w, vh / h))));
  position();
}
function positionWalk() {
  world.style.zoom = zoom;
  view.style.touchAction = "auto";
  const current = world.querySelector(".current");
  view.scrollLeft =
    parseFloat(current.style.left) * zoom - view.clientWidth * 0.5;
  view.scrollTop = parseFloat(current.style.top) * zoom - view.clientHeight / 2;
  $("#minus").disabled = zoom <= 0.12;
  $("#plus").disabled = zoom >= 2.4;
}

function show(r, push = true, manual = false) {
  if (push) recordVisit(r, manual);
  selected = r;
  sync();
  $("#shelf").hidden = true;
  detail.hidden = false;
  detail.scrollTop = 0;
  const [category, , tone] = groups[r.group];
  detail.innerHTML = `<button class="goBack">${icon("back")}Back to ${cursor > 0 ? "previous" : mode === "guide" ? "Walkthroughs" : mode === "framework" ? "Framework" : mode === "tree" ? "Topics" : "Directory"}</button>
 <div class="itemHead ${tone}"><span class="tile">${icon(r.icon)}</span><span>${category} · ${r.topic}</span>
 <button class="star" aria-label="Bookmark this tool" aria-pressed="${liked(r)}">${icon("bookmark")}</button></div>
 <h2>${r.name}</h2><strong>${r.task}</strong><div class="accessTag">${r.access} · ${new URL(r.url).hostname}</div>${!r.tip ? "<h3>Research tip</h3>" : ""}${howTo(r.tip || questionMap.get(r.topic).answer)}${r.fallback ? `<div class="restriction">${r.check} · ${r.fallback.note} <a href="tools/${r.fallback.alternate}.html">${escapeText(byId.get(r.fallback.alternate).name)}</a></div>` : ""}
 <a class="primary" href="${r.url}" target="_blank" rel="noopener noreferrer">Open site</a>
 <a class="more" href="tools/${r.id}.html">Full instructions</a>${provenance(r)}<h3>${r.chapter === undefined ? "Where next?" : "Related tools"}</h3>
 ${related(r)
   .map(
     ({ r: x, why }) =>
       `<button class="related" data-id="${x.id}"><span>${name(x)}<small>${why}</small></span>${icon("next")}</button>`,
   )
   .join("")}`;
  if (r.fw) {
    const panel = detail.querySelector(".provenance");
    for (const path of r.fw.paths) {
      const key = pathKey(path),
        route = routes.get(key);
      const button = document.createElement("button");
      button.className = "graphJump";
      button.innerHTML = icon("network");
      button.append(
        "Similar tools · " + route.label + " (" + route.ids.size + ")",
      );
      button.onclick = () => openRoute(key);
      panel.before(button);
    }
  }
  const question = questionMap.get(r.topic);
  const help = document.createElement("a");
  help.href = "topics/" + question.slug + ".html";
  help.className = "more";
  help.textContent = question.title;
  if (r.id === "population") {
    help.href = "charts.html";
    help.textContent = "Compare population trends";
  }
  $("#detail .primary").after(help);
  if (r.backup) {
    const anchor = projects.put(detail, "a", "Oracle alternate download");
    anchor.href = r.backup;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    anchor.className = "more";
    help.after(anchor);
  }
  const compare = projects.put(detail, "button", "", () => compareTools(r));
  compare.className = "compareTool";
  compare.textContent = [
    r.review.level,
    r.review.cost === "Unknown" ? "Cost unknown" : r.review.cost,
    "Compare tools",
  ].join(" · ");
  help.after(compare);
  const record = projects.put(detail, "button", "", openEvidence);
  record.className = "recordEntry";
  record.innerHTML = icon("file") + " Write a note";
  $("#detail .primary").after(record);
  $("#detail .star").onclick = () => favorite(r);
  $("#detail .goBack").onclick = back;
  all(".related").forEach(
    (btn) => (btn.onclick = () => show(byId.get(btn.dataset.id))),
  );
  draw();
  if (stacked.matches && !canvas.open)
    $("#map").scrollIntoView({ block: "nearest" });
}
function back() {
  if (cursor > 0) navigateVisit(visits[cursor].parent);
  else if (selected) {
    selected = null;
    detail.hidden = true;
    $("#shelf").hidden = false;
    sync();
    draw();
    if (stacked.matches) {
      if (mode === "graph") revealMap();
      else $("#map").scrollIntoView({ block: "start" });
    }
  } else if (topic) {
    topic = "";
    browse();
  } else if (cat !== null) {
    cat = null;
    browse();
  } else if (routeKey) {
    const previous = routeKey;
    mode = "framework";
    reset();
    const btn = all("#outline [data-route]").find(
      (el) => el.dataset.route === previous,
    );
    if (btn) {
      for (let el = btn.parentElement; el !== outline; el = el.parentElement)
        if (el.tagName === "DETAILS") el.open = true;
      btn.scrollIntoView({ block: "nearest" });
    }
  } else reset();
}
$("#back").onclick = back;
$("#reset").onclick = reset;
$("#favs").onclick = () => {
  routeKey = "";
  fav = !fav;
  topic = access.value = "";
  mode = "graph";
  cat = null;
  search.value = "";
  browse();
};
for (const card of cells) {
  const r = byId.get(card.dataset.id);
  card.querySelector(".star").onclick = () => favorite(r);
  card.onclick = (e) => {
    if (!e.target.closest(".star,a")) show(r);
  };
}
function revealMap() {
  if (stacked.matches) $("#map").scrollIntoView({ block: "nearest" });
}
function openRoute(key) {
  if (!routes.has(key)) return;
  routeKey = key;
  cat = null;
  fav = false;
  search.value = topic = access.value = "";
  mode = "graph";
  browse();
  revealMap();
}
function revealSearch() {
  if (stacked.matches) $("#workspace").scrollIntoView({ block: "start" });
  else $("#workspace").scrollIntoView({ block: "nearest" });
}
function query() {
  routeKey = "";
  topic = "";
  if (mode === "guide") mode = "graph";
  cat = null;
  fav = false;
  browse();
}
access.onchange = () => {
  if (mode === "guide") mode = "graph";
  browse();
};
search.oninput = () => {
  query();
};
$("#search").onsubmit = (e) => {
  e.preventDefault();
  search.blur();
  query();
  revealSearch();
};
all(".quick button").forEach(
  (b) =>
    (b.onclick = () => {
      search.value = b.textContent;
      $("#search").requestSubmit();
    }),
);
document.addEventListener("keydown", (e) => {
  if (panel.open) return;
  if (canvas.open && e.key === "Escape") return;
  if (e.key === "/" && e.target !== search && !canvas.open) {
    e.preventDefault();
    search.focus();
  }
  if (e.key === "Escape" && e.target !== search) back();
  if (
    e.target.closest("#map") &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey &&
    !view.hidden
  ) {
    if (e.key === "+" || e.key === "=") scaleBy(0.2);
    if (e.key === "-") scaleBy(-0.2);
    if (e.key === "0") fit();
    if (e.key === "ArrowRight" && !pager.hidden && !$("#nextPage").disabled)
      $("#nextPage").click();
    if (e.key === "ArrowLeft" && !pager.hidden && !$("#prevPage").disabled)
      $("#prevPage").click();
  }
});
// Coordinates in percentages. Corner branches mirror to keep labels clear of each other.
const slots = [
  [31, 22],
  [69, 22],
  [29, 50],
  [71, 50],
  [31, 78],
  [69, 78],
];
function leaves(index, n) {
  const points =
    index === 2 || index === 3
      ? [
          [10, 40],
          [10, 47],
          [10, 54],
          [10, 61],
          [32, 38],
        ]
      : [
          [30, 5],
          [12, 10],
          [11, 21],
          [12, 31],
          [43, 12],
        ];
  return points
    .slice(0, n)
    .map(([x, y]) => [index % 2 ? 100 - x : x, index >= 4 ? 100 - y : y]);
}
function spokes(n) {
  return Array.from({ length: n }, (_, i) => {
    if (n === 1) return [50, 19];
    if (compact.matches && n === 3)
      return [
        [50, 15],
        [20, 80],
        [80, 80],
      ][i];
    if (compact.matches && n === 6)
      return [
        [20, 16],
        [80, 16],
        [16, 50],
        [84, 50],
        [20, 84],
        [80, 84],
      ][i];
    if (n >= 7) {
      const split = Math.ceil(n / 2),
        left = i < split;
      return [
        left ? 17 : 83,
        10 + 80 * (left ? i / (split - 1) : (i - split) / (n - split - 1)),
      ];
    }
    const a = (2 * Math.PI * i) / n + (n === 2 ? 0 : -Math.PI / 2);
    return [
      50 + Math.cos(a) * (compact.matches ? 32 : 31),
      50 + Math.sin(a) * 34,
    ];
  });
}
function position() {
  $("#scaleLabel").textContent = Math.round(zoom * 100) + "%";
  if (view.classList.contains("growing")) {
    positionWalk();
    return;
  }
  view.style.touchAction = zoom <= 1 && stacked.matches ? "pan-y" : "none";
  world.style.transform = `translate(${dx}px,${dy}px) scale(${zoom})`;
  $("#minus").disabled = zoom <= 0.65;
  $("#plus").disabled = zoom >= 2.4;
}
function fit() {
  if (view.classList.contains("growing")) {
    zoom = Math.min(
      1.2,
      view.clientWidth / parseFloat(world.style.width),
      view.clientHeight / parseFloat(world.style.height),
    );
    position();
    return;
  }
  dx = dy = 0;
  zoom = 1;
  position();
}
const label = (r) => r.short;
const unique = (rows, field) => [...new Set(rows.map((r) => r[field]))];
const topicList = (rows) => unique(rows, "topic");
let treeState = "";
function renderOutline() {
  const key = mode + ":" + results.map((r) => r.id).join(",");
  if (key === treeState) return;
  treeState = key;
  outline.scrollTop = 0;
  const toolButton = (r, note) =>
    `<button class="step ${groups[r.group][2]}" data-tool="${r.id}"><span class="tile">${icon(r.icon)}</span><span><b>${r.name}</b><em>${r.access}</em><small>${note}</small></span>${icon("next")}</button>`;
  if (mode === "framework") {
    const entries = chapters.map((c, i) => {
      const branches = new Map(),
        keys = new Map(),
        uniqueIds = new Set();
      for (const r of results) {
        const paths = r.fw?.paths.filter(([index]) => index === i) || [];
        const labels = paths.map((path) => {
          const key = pathKey(path),
            label = routes.get(key).label;
          keys.set(label, key);
          return label;
        });
        if (!labels.length && r.chapter === i) labels.push("OSINT Lab");
        for (const label of new Set(labels)) {
          if (!branches.has(label)) branches.set(label, []);
          branches.get(label).push(r);
          uniqueIds.add(r.id);
        }
      }
      if (!uniqueIds.size) return "";
      const supplements = branches.get("OSINT Lab");
      if (supplements) {
        branches.delete("OSINT Lab");
        branches.set("OSINT Lab", supplements);
      }
      const open = results.length <= 15 ? "open" : "";
      const [, img, color] = groups[c.group];
      return `<details class="branch ${color}" ${open}><summary>${icon(img)}<span>${c.topic}<em>${escapeText(c.english)}</em></span><small>${uniqueIds.size}</small></summary><div><a class="more" href="topics/${c.slug}.html">Topic guide</a>${[...branches].map(([label, rows]) => `<details ${open}><summary>${escapeText(label)}<small>${rows.length}</small></summary>${keys.has(label) ? `<button class="graphJump" data-route="${escapeText(keys.get(label)).replaceAll('"', "&quot;")}">${icon("network")}Map this branch</button>` : ""}${rows.map((r) => toolButton(r, r.task)).join("")}</details>`).join("")}</div></details>`;
    });
    outline.innerHTML =
      `<div class="outlineHeader"><b>OSINT Framework</b><a href="framework.html">All 33 topics</a></div>` +
      (entries.join("") ||
        "<p>No branches match.<a href='./#view=framework'>See all topics</a></p>");
  } else if (mode === "guide") {
    const ordered = tw ? guideOrder.taiwan : guideOrder.global;
    outline.innerHTML = ordered
      .map((n) => guides[n - 1])
      .map(
        ([title, lead, steps, end], i) =>
          `<details class="route"><summary><span>${String(i + 1).padStart(2, "0")}</span>${title}</summary><p>${lead}</p>${steps.map(([id, note]) => toolButton(byId.get(id), note)).join("")}<p class="caution">${end}</p><a class="more" href="guides/${ordered[i]}.html">View walkthrough</a></details>`,
      )
      .join("");
  } else {
    const expanded = results.length <= 15;
    outline.innerHTML =
      unique(results, "group")
        .map((g) => {
          const rows = results.filter((r) => r.group === g);
          const [title, img, color] = groups[g];
          return `<details class="branch ${color}" ${expanded ? "open" : ""}><summary>${icon(img)}${title}<small>${rows.length}</small></summary><div>${topicList(
            rows,
          )
            .map((t) => {
              const tools = rows.filter((r) => r.topic === t);
              return `<details ${expanded ? "open" : ""}><summary>${t}<small>${tools.length}</small></summary>${tools.map((r) => toolButton(r, r.task)).join("")}</details>`;
            })
            .join("")}</div></details>`;
        })
        .join("") || "<p>No results. Change your filters.</p>";
  }
  all("#outline [data-route]").forEach(
    (b) => (b.onclick = () => openRoute(b.dataset.route)),
  );
  outline
    .querySelectorAll("[data-tool]")
    .forEach((el) => (el.onclick = () => show(byId.get(el.dataset.tool))));
}
for (const btn of modes)
  btn.onclick = () => {
    mode = btn.dataset.mode;
    if (
      mode === "framework" &&
      tw &&
      !search.value.trim() &&
      !fav &&
      !routeKey
    ) {
      location.href = "./#view=framework";
      return;
    }
    if (selected) {
      selected = null;
      visits = [];
      cursor = -1;
      detail.hidden = true;
      $("#shelf").hidden = false;
    }
    sync();
    draw();
    if (stacked.matches) $("#map").scrollIntoView({ block: "nearest" });
  };

const pager = $(".paging");
function paginate(items) {
  if (items.length <= 10) {
    graphPage = 0;
    return items;
  }
  const count = Math.ceil(items.length / 8);
  graphPage = Math.min(graphPage, count - 1);
  pager.hidden = false;
  $(".paging span").textContent = graphPage + 1 + " / " + count;
  $("#prevPage").disabled = graphPage === 0;
  $("#nextPage").disabled = graphPage >= count - 1;
  return items.slice(graphPage * 8, graphPage * 8 + 8);
}
$("#prevPage").onclick = () => {
  graphPage--;
  draw();
  sync();
};
$("#nextPage").onclick = () => {
  graphPage++;
  draw();
  sync();
};
function renderTrail(graph) {
  const bar = $("#graphTrail");
  bar.replaceChildren();
  bar.hidden = !graph || !(selected || topic || cat !== null || routeKey);
  if (bar.hidden) return;
  const add = (text, click) => {
    const el = document.createElement(click ? "button" : "span");
    el.textContent = text;
    el.title = text;
    if (click) el.onclick = click;
    if (bar.childElementCount)
      bar.insertAdjacentHTML("beforeend", icon("next"));
    bar.append(el);
  };
  add("Home", () => {
    mode = "graph";
    reset();
    revealMap();
  });
  if (selected && visits.length > 1) {
    bar.classList.add("steps");
    for (const i of ancestry())
      add(visits[i].r.short, i === cursor ? null : () => navigateVisit(i));
    bar.scrollLeft = bar.scrollWidth;
    return;
  }
  bar.classList.remove("steps");
  if (routeKey) {
    const route = routes.get(routeKey);
    add(route.title, () => {
      selected = null;
      visits = [];
      cursor = -1;
      detail.hidden = true;
      $("#shelf").hidden = false;
      back();
    });
    add(route.label, selected ? () => openRoute(routeKey) : null);
  } else {
    const g = selected?.group ?? cat,
      subject = selected?.topic || topic;
    const jump = (t) => {
      if (selected && !results.includes(selected)) {
        fav = false;
        search.value = access.value = "";
      }
      mode = "graph";
      focusGroup(g, t);
    };
    if (g !== null) add(groupName(g), subject ? () => jump("") : null);
    if (subject) add(subject, selected ? () => jump(subject) : null);
  }
  if (selected) add(selected.name);
}
function draw() {
  pager.hidden = true;
  const active = selected ? "graph" : mode;
  $("#taxonomy").hidden = !["tree", "framework"].includes(active);
  modes.forEach((btn) => {
    const current =
      active === "framework" && btn.closest(".modes") ? "tree" : active;
    btn.setAttribute("aria-pressed", current === btn.dataset.mode);
  });
  const graph = active === "graph";
  const growing = !!selected;
  $("#graphActions").hidden = !selected;
  $("#map").classList.toggle("inspecting", growing);
  $("#map").classList.toggle("hasGraph", graph);
  if (!graph && canvas.open) canvas.close();
  if (!selected) {
    revealSuggestions = true;
    walkZoom = null;
  }
  view.classList.toggle("growing", growing);
  world.style.cssText = "";
  view.scrollLeft = view.scrollTop = 0;
  renderTrail(graph);
  view.hidden = $("#mapHint").hidden = $(".controls").hidden = !graph;
  outline.hidden = graph;
  $("#back").hidden =
    !selected &&
    !routeKey &&
    cat === null &&
    !fav &&
    !search.value.trim() &&
    !access.value;
  if (!graph) {
    renderOutline();
    return;
  }
  if (growing) {
    world.replaceChildren();
    world.classList.remove("dense");
    renderWalk();
    return;
  }
  const searching = fav || !!search.value.trim() || !!access.value;
  const directResults = !!routeKey || (searching && results.length <= 10);
  fit();
  world.classList.toggle(
    "dense",
    ((directResults || topic) && results.length > 6) ||
      (cat !== null && !topic && topicList(results).length > 6) ||
      unique(results, "group").length > 6,
  );
  world.replaceChildren();
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 1000 600");
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("aria-hidden", "true");
  world.append(svg);
  function branch(start, end, g, major = false) {
    const [x, y] = start,
      [a, b] = end;
    const path = document.createElementNS(svg.namespaceURI, "path");
    path.setAttribute(
      "d",
      `M${x * 10} ${y * 6} C${x * 6 + a * 4} ${y * 6} ${a * 6 + x * 4} ${b * 6} ${a * 10} ${b * 6}`,
    );
    path.setAttribute("class", groups[g][2] + (major ? " major" : ""));
    svg.append(path);
  }
  function node([x, y], html, cls, fn, title) {
    const b = document.createElement(fn ? "button" : "div");
    b.className = "node " + cls;
    b.style.left = x + "%";
    b.style.top = y + "%";
    b.innerHTML = html;
    if (fn) b.onclick = fn;
    if (!cls.startsWith("core")) {
      const tone = cls.split(" ").at(-1);
      const lines = svg.querySelectorAll("path");
      const path = lines[lines.length - 1];
      const edges = [path];
      function mark(on) {
        const family = cls.startsWith("hub")
          ? svg.getElementsByClassName(tone)
          : edges;
        for (const line of family) line?.classList.toggle("activeLine", on);
        if (cls.startsWith("leaf"))
          svg
            .querySelector(".major." + tone)
            ?.classList.toggle("activeLine", on);
      }
      b.onmouseenter = b.onfocus = () => mark(true);
      b.onmouseleave = b.onblur = () => mark(false);
    }
    if (title) b.title = title;
    world.append(b);
  }
  const center = [50, 50];

  const hint = $("#mapHint");
  if (!results.length) {
    node(center, "No matches<br>Reset", "peer blue", reset);
    hint.textContent = "";
  } else if (
    !topic &&
    (cat !== null ||
      (searching && unique(results, "group").length === 1 && !directResults))
  ) {
    const g = results[0].group,
      branches = paginate(topicList(results)),
      coords = spokes(branches.length);
    node(center, groupName(g), "core hub " + groups[g][2], back, "Back");
    branches.forEach((t, i) => {
      const items = results.filter((r) => r.topic === t);
      branch(center, coords[i], g, true);
      node(
        coords[i],
        `<b>${t}</b><small>${items.length} sources</small>`,
        "peer " + groups[g][2],
        () => focusGroup(g, t),
        t,
      );
    });
    hint.textContent = "Choose a topic to see tools";
  } else if (topic || directResults) {
    const pageItems = paginate(results),
      coords = spokes(pageItems.length);
    node(
      center,
      routeKey
        ? routes.get(routeKey).title
        : cat !== null
          ? topic || groupName(cat)
          : fav
            ? "Saved"
            : "Results",
      "core hub " + groups[cat ?? 0][2],
      back,
      "Back",
    );
    pageItems.forEach((r, i) => {
      branch(center, coords[i], r.group, true);
      node(
        coords[i],
        `${icon(r.icon)}<b>${label(r)}</b>`,
        "peer " + groups[r.group][2],
        () => show(r),
        r.task,
      );
    });
    hint.textContent = "Select a tool for instructions";
  } else {
    const gs = [...new Set(results.map((r) => r.group))];
    const root = searching ? (fav ? "Saved" : "Search") : tw ? "Taiwan" : "OSINT";
    node(
      center,
      '<img alt="" src="' +
        $(".brand img").getAttribute("src") +
        '"><b>' +
        root +
        "</b>",
      "core origin",
      reset,
      "Show all",
    );
    gs.forEach((g, i) => {
      const [label, ico, tone] = groups[g];
      const members = results.filter((r) => r.group === g);
      const pos =
        gs.length === 6
          ? compact.matches
            ? [
                [26, 20],
                [74, 20],
                [18, 50],
                [82, 50],
                [26, 80],
                [74, 80],
              ][i]
            : slots[i]
          : spokes(gs.length)[i];
      branch(center, pos, g, true);
      node(
        pos,
        `<span class="mapIcon">${icon(ico)}</span><b>${label}</b><small>${members.length}</small>`,
        "hub " + tone,
        () => focusGroup(g),
        label + " · " + members.length,
      );
      if (compact.matches || searching || gs.length !== 6) return;
      const branches = topicList(members).slice(0, 5),
        coords = leaves(i, branches.length);
      branches.forEach((t, j) => {
        branch(pos, coords[j], g);
        node(
          coords[j],
          "<i></i>" + t,
          "leaf " + tone,
          () => focusGroup(g, t),
          t + " · " + members.filter((r) => r.topic === t).length,
        );
      });
    });
    hint.innerHTML = `${tw ? '<a href="#tutorials">Taiwan guides</a>' : '<a href="framework.html">OSINT Framework 33 topics</a>'}　<button id="openLibrary">${icon("folder")} My graphs</button>`;
    if (tw)
      hint.querySelector("a").onclick = () => {
        if (canvas.open) canvas.close();
      };
    $("#openLibrary").onclick = library;
    if (lastWalk) {
      const resume = document.createElement("a");
      resume.href = lastWalk;
      resume.textContent = "Related questions";
      hint.append("　", resume);
    }
  }
}
$("#fit").onclick = fit;
function scaleBy(amount) {
  zoom = Math.min(
    2.4,
    Math.max(view.classList.contains("growing") ? 0.12 : 0.65, zoom + amount),
  );
  if (selected) walkZoom = zoom;
  position();
}
$("#plus").onclick = () => scaleBy(0.2);
$("#minus").onclick = () => scaleBy(-0.2);
let drag;
view.onpointerdown = (e) => {
  if (
    e.button ||
    e.target.closest("button") ||
    (stacked.matches && zoom <= 1 && e.pointerType === "touch")
  )
    return;
  if (view.classList.contains("growing")) {
    if (e.pointerType === "touch") return;
    drag = {
      scroll: true,
      x: e.clientX + view.scrollLeft,
      y: e.clientY + view.scrollTop,
    };
  } else drag = { x: e.clientX - dx, y: e.clientY - dy };
  view.setPointerCapture(e.pointerId);
};
view.onpointermove = (e) => {
  if (!drag) return;
  if (drag.scroll) {
    view.scrollLeft = drag.x - e.clientX;
    view.scrollTop = drag.y - e.clientY;
    return;
  }
  const clamp = (v, n) => Math.max(-n, Math.min(n, v));
  dx = clamp(e.clientX - drag.x, view.clientWidth * zoom * 0.5);
  dy = clamp(e.clientY - drag.y, view.clientHeight * zoom * 0.5);
  position();
};
view.onlostpointercapture =
  view.onpointerup =
  view.onpointercancel =
    () => {
      drag = null;
    };
compact.addEventListener("change", draw);
stacked.addEventListener("change", fit);
function restore() {
  const anchor =
    ["#topics", "#tutorials"].includes(location.hash) && $(location.hash);
  if (anchor) {
    if (!$("#world .node") && !selected) {
      const hash = location.hash;
      browse();
      history.replaceState(null, "", hash);
    }
    requestAnimationFrame(() => anchor.scrollIntoView());
    return;
  }
  const params = new URLSearchParams(location.hash.slice(1));
  if (tw && params.has("saved")) {
    location.reload();
    return;
  }
  projectId = projects.get(params.get("project"))?.id || "inbox";
  search.value = params.get("q") || "";
  fav = params.has("favorites");
  access.value = params.get("access") || "";
  mode = ["tree", "framework", "guide"].includes(params.get("view"))
    ? params.get("view")
    : "graph";
  const g = groups.findIndex(
    ([title], i) =>
      title === params.get("group") || String(i) === params.get("group"),
  );
  cat = g < 0 ? null : g;
  topic =
    sources.find(
      (r) =>
        (r.topic === params.get("topic") ||
          questionMap.get(r.topic).slug === params.get("topic")) &&
        (cat === null || r.group === cat),
    )?.topic || "";
  if (topic) cat = sources.find((r) => r.topic === topic).group;
  const tool = byId.get(params.get("tool"));
  routeKey = routes.has(params.get("branch")) ? params.get("branch") : "";
  if (routeKey) {
    cat = null;
    topic = "";
  }
  const page = Number(params.get("page"));
  browse(
    Number.isInteger(page) && page > 0 && page <= Math.ceil(sources.length / 8)
      ? page - 1
      : 0,
  );
  if (tool && !loadWalk(params, tool)) show(tool);
  if (tool && params.has("compare")) compareTools(tool);
}
let graphResize;
window.addEventListener("resize", () => {
  clearTimeout(graphResize);
  graphResize = setTimeout(() => {
    if (selected) draw();
  }, 100);
});
restore();
window.addEventListener("hashchange", restore);

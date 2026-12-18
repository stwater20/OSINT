const { groups, sources, links, guides, intents, directIntents, chapters } =
  JSON.parse($("#records").textContent);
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
const name = (r) => (r.group < 6 ? r.name : r.short);
const liked = (r) => saved.has(address(r));
const aliases = {
  公司登記: "商工登記",
  地理: "地圖",
  衛星照片: "衛星",
  反搜: "以圖搜圖",
  搜圖: "以圖搜圖",
  圖片搜尋: "以圖搜圖",
  企業登記: "公司登記",
  人工智慧: "AI 生成",
  衛星地圖: "衛星",
  衛星圖: "衛星",
  地理位置: "地理定位",
  地圖定位: "地理定位",

  照片: "圖片",
  房屋價格: "房價",
  圖片: "影像",
};
const related = (r) => {
  const c = chapters[r.chapter];
  if (c) {
    const ordered = c.ids,
      i = ordered.indexOf(r.id);
    const nearby = [
      ordered[(i + 1) % ordered.length],
      ordered[(i + ordered.length - 1) % ordered.length],
    ];
    return [...new Set(nearby.concat(c.anchors.slice(0, 2)))].map((id) => ({
      r: byId.get(id),
      why: nearby.includes(id) ? "同類工具" : "延伸查詢",
    }));
  }
  return links
    .filter(([a, b]) => a === r.id || b === r.id)
    .map(([a, b, why]) => ({ r: byId.get(a === r.id ? b : a), why }));
};
const groupName = (g) => groups[g][0];
const fulltext = (r) =>
  [
    chapters[r.chapter]?.english,
    r.topic,
    r.access,
    r.name,
    r.task,
    r.short,
    r.tip,
    r.keywords,
    r.url,
    groupName(r.group),
    r.group >= 6 ? "台灣 臺灣 政府" : "全球",
  ]
    .join(" ")
    .toLowerCase();
const normalize = (s) =>
  s.normalize("NFKC").toLowerCase().replaceAll("臺", "台");
const index = new Map(sources.map((r) => [r, normalize(fulltext(r))]));
const modes = all(".modes button");
let graphPage = 0,
  mode = "graph",
  topic = "",
  fav = false,
  cat = null,
  selected = null,
  results = [],
  trail = [],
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
  normalize(value).replace(/[\s?？。，、！!「」]/gu, "");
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
  .sort((a, b) => b.term.length - a.term.length);
function findIntent(q) {
  const value = compactText(q);
  if (!value) return;
  const plain = value.replace(
    /有沒有|到底|請問|怎麼|如何|幫我|想知道|查詢|這一?[張間家]|能不能|我想|看一下|有沒|能查|可以|的|過|嗎|呢|了/g,
    "",
  );
  return patterns.find(({ term }) =>
    term.length <= 3 && /^[a-z]+$/.test(term)
      ? value === term
      : value.includes(term) || plain.includes(term),
  )?.item;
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
  const local = q.includes("台灣") && !q.includes("國外");
  const exact =
    words.length > 1 &&
    sources.some((r) => words.every((w) => index.get(r).includes(w)));

  results = sources.filter((r) => {
    if (
      (cat !== null && r.group !== cat) ||
      (topic && r.topic !== topic) ||
      (fav && !liked(r)) ||
      (access.value && access.value !== r.access)
    )
      return false;
    if (!q && !fav && cat === null && r.group >= 6 !== tw) return false;
    const text = index.get(r);
    const priority = intent?.ids.indexOf(r.id) ?? -1;
    const c = chapters[r.chapter];
    if (c && (matchedChapter === c || (intent?.slug === c.slug && !exact))) {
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
  const matches = new Set(results);
  for (const [id, c] of cards) {
    const r = byId.get(id);
    c.hidden = !matches.has(r);
    c.querySelector(".star").setAttribute("aria-pressed", liked(r));
  }
  const list = $("#list");
  if (q || cat !== null || fav || access.value)
    for (const r of results) list.insertBefore(cards.get(r.id), $("#empty"));
  else for (const c of cells) list.insertBefore(c, $("#empty"));
  $("#workspace").classList.toggle(
    "filtered",
    !!q || fav || cat !== null || !!access.value,
  );
  $("#list").scrollTop = 0;
  $("#result").textContent =
    (cat !== null
      ? topic || groupName(cat)
      : fav
        ? "我的收藏"
        : q
          ? "搜尋結果"
          : "全部資源") +
    " · " +
    results.length;
  $("#reset").hidden = !(cat !== null || q || fav || access.value);
  $("#favs").setAttribute("aria-pressed", fav);
  $(".tabs").classList.toggle("filtering", fav || !!q);
  $("#empty").hidden = !!results.length;
  $("#empty").textContent =
    fav && !saved.size
      ? "點一下資源旁的書籤，就可以加入收藏。"
      : "找不到符合的資源，試試其他關鍵字。";
}
function sync() {
  const params = new URLSearchParams();
  if (search.value.trim()) params.set("q", search.value.trim());
  if (access.value) params.set("access", access.value);
  if (fav) params.set("favorites", "1");
  if (mode !== "graph") params.set("view", mode);
  if (cat !== null) params.set("group", groupName(cat));
  if (topic) params.set("topic", topic);
  if (selected) params.set("tool", selected.id);
  history.replaceState(
    null,
    "",
    location.pathname + location.search + (params.size ? "#" + params : ""),
  );
}
function browse() {
  graphPage = 0;
  selected = null;
  trail = [];
  detail.hidden = true;
  $("#shelf").hidden = false;
  filter();
  sync();
  draw();
}
function reset() {
  topic = access.value = "";
  search.value = "";
  cat = null;
  fav = false;
  browse();
}
function focusGroup(g, t = "") {
  topic = t;
  cat = g;
  browse();
  revealSearch();
}
function show(r, push = true) {
  if (push && selected) trail.push(selected);
  selected = r;
  sync();
  $("#shelf").hidden = true;
  detail.hidden = false;
  detail.scrollTop = 0;
  const [category, , tone] = groups[r.group];
  detail.innerHTML = `<button class="goBack">${icon("back")}返回${trail.length ? "上一筆" : mode === "guide" ? "查證路線" : mode === "tree" ? "分類樹" : "目錄"}</button>
 <div class="itemHead ${tone}"><span class="tile">${icon(r.icon)}</span><span>${category} · ${r.topic}</span>
 <button class="star" aria-label="收藏這筆資源" aria-pressed="${liked(r)}">${icon("bookmark")}</button></div>
 <h2>${r.name}</h2><strong>${r.task}</strong><div class="accessTag">${r.access} · ${new URL(r.url).hostname}</div><p>${r.tip || chapters[r.chapter].answer}</p>${r.check === "待複核" ? "<small>自動連線未能確認，可能需要在瀏覽器完成驗證。</small>" : ""}
 <a class="primary" href="${r.url}" target="_blank" rel="noopener noreferrer">前往網站</a>
 <h3>${r.chapter === undefined ? "可交叉查證的來源" : "同類工具與延伸查詢"}</h3>
 ${related(r)
   .map(
     ({ r: x, why }) =>
       `<button class="related" data-id="${x.id}"><span>${name(x)}<small>${why}</small></span>${icon("next")}</button>`,
   )
   .join("")}`;
  const question = questionMap.get(r.topic);
  const help = document.createElement("a");
  help.href = "topics/" + question.slug + ".html";
  help.className = "more";
  help.textContent =
    "查看" + r.topic + (r.chapter === undefined ? "查詢範例" : "完整分類");
  $("#detail .primary").after(help);
  $("#detail .star").onclick = () => favorite(r);
  $("#detail .goBack").onclick = back;
  all(".related").forEach(
    (btn) => (btn.onclick = () => show(byId.get(btn.dataset.id))),
  );
  draw();
  if (stacked.matches) detail.scrollIntoView({ block: "start" });
}
function back() {
  if (trail.length) show(trail.pop(), false);
  else if (selected) {
    selected = null;
    detail.hidden = true;
    $("#shelf").hidden = false;
    sync();
    draw();
    if (stacked.matches) {
      if (mode === "graph") revealSearch();
      else $("#map").scrollIntoView({ block: "start" });
    }
  } else if (topic) {
    topic = "";
    browse();
  } else if (cat !== null) {
    cat = null;
    browse();
  } else reset();
}
$("#back").onclick = back;
$("#reset").onclick = reset;
$("#favs").onclick = () => {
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
function revealSearch() {
  if (stacked.matches) $("#workspace").scrollIntoView({ block: "start" });
  else $("#workspace").scrollIntoView({ block: "nearest" });
}
function query() {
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
  if (e.key === "/" && e.target !== search) {
    e.preventDefault();
    search.focus();
  }
  if (e.key === "Escape" && e.target !== search) back();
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
  view.style.touchAction = zoom <= 1 && stacked.matches ? "pan-y" : "none";
  world.style.transform = `translate(${dx}px,${dy}px) scale(${zoom})`;
  $("#minus").disabled = zoom <= 0.65;
  $("#plus").disabled = zoom >= 2.4;
}
function fit() {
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
  if (mode === "guide") {
    const ordered = tw ? [...guides.slice(-2), ...guides.slice(0, -2)] : guides;
    outline.innerHTML = ordered
      .map(
        ([title, lead, steps, end], i) =>
          `<details class="route"><summary><span>0${i + 1}</span>${title}</summary><p>${lead}</p>${steps.map(([id, note]) => toolButton(byId.get(id), note)).join("")}<p class="caution">${end}</p></details>`,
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
        .join("") || "<p>沒有符合的資源，請調整篩選。</p>";
  }
  outline
    .querySelectorAll("[data-tool]")
    .forEach((el) => (el.onclick = () => show(byId.get(el.dataset.tool))));
}
for (const btn of modes)
  btn.onclick = () => {
    mode = btn.dataset.mode;
    if (selected) {
      selected = null;
      trail = [];
      detail.hidden = true;
      $("#shelf").hidden = false;
    }
    sync();
    draw();
    if (stacked.matches) $("#map").scrollIntoView({ block: "nearest" });
  };

const pager = $(".paging");
function paginate(items) {
  if (items.length <= 10) return items;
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
};
$("#nextPage").onclick = () => {
  graphPage++;
  draw();
};
function draw() {
  pager.hidden = true;
  const active = selected ? "graph" : mode;
  modes.forEach((btn) =>
    btn.setAttribute("aria-pressed", active === btn.dataset.mode),
  );
  const graph = active === "graph";
  view.hidden = $("#mapHint").hidden = $(".controls").hidden = !graph;
  outline.hidden = graph;
  $("#back").hidden =
    !selected && cat === null && !fav && !search.value.trim() && !access.value;
  if (!graph) {
    renderOutline();
    return;
  }
  const searching = fav || !!search.value.trim() || !!access.value;
  const directResults = searching && results.length <= 10;
  fit();
  world.classList.toggle(
    "dense",
    selected
      ? related(selected).length > 6
      : ((directResults || topic) && results.length > 6) ||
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
    if (title) b.title = title;
    world.append(b);
  }
  const center = [50, 50];

  const hint = $("#mapHint");
  if (selected) {
    const peers = related(selected),
      coords = spokes(peers.length);
    node(
      center,
      `${icon(selected.icon)}<b>${label(selected)}</b>`,
      "core selected " + groups[selected.group][2],
      back,
      "返回",
    );
    peers.forEach(({ r, why }, i) => {
      branch(center, coords[i], r.group, true);
      node(
        coords[i],
        `<b>${label(r)}</b><small>${why}</small>`,
        "peer " + groups[r.group][2],
        () => show(r),
        r.name,
      );
    });
    hint.textContent = "點選相關來源，繼續交叉查證";
  } else if (!results.length) {
    node(center, "目前沒有符合的資源<br>清除篩選", "peer blue", reset);
    hint.textContent = "";
  } else if (
    !topic &&
    (cat !== null ||
      (searching && unique(results, "group").length === 1 && !directResults))
  ) {
    const g = results[0].group,
      branches = paginate(topicList(results)),
      coords = spokes(branches.length);
    node(center, groupName(g), "core hub " + groups[g][2], back, "返回");
    branches.forEach((t, i) => {
      const items = results.filter((r) => r.topic === t);
      branch(center, coords[i], g, true);
      node(
        coords[i],
        `<b>${t}</b><small>${items.length} 個來源</small>`,
        "peer " + groups[g][2],
        () => focusGroup(g, t),
        t,
      );
    });
    hint.textContent = "點選子題查看資源";
  } else if (topic || directResults) {
    const pageItems = paginate(results),
      coords = spokes(pageItems.length);
    node(
      center,
      cat !== null ? topic || groupName(cat) : fav ? "我的收藏" : "搜尋結果",
      "core hub " + groups[cat ?? 0][2],
      back,
      "返回",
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
    hint.textContent = "點選資源查看使用方式與相關來源";
  } else {
    const gs = [...new Set(results.map((r) => r.group))];
    const root = searching ? (fav ? "收藏" : "搜尋") : tw ? "台灣" : "OSINT";
    node(
      center,
      '<img alt="" src="mark.svg?v=7"><b>' + root + "</b>",
      "core origin",
      reset,
      "回到全部資源",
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
        icon(ico) +
          "<b>" +
          label +
          "</b>" +
          (searching ? " · " + members.length : ""),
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
    hint.innerHTML = `點分類展開全部子題　<a href="framework.html">OSINT Framework 33 類</a>`;
  }
}
$("#fit").onclick = fit;
function scaleBy(amount) {
  zoom = Math.min(2.4, Math.max(0.65, zoom + amount));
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
  drag = { x: e.clientX - dx, y: e.clientY - dy };
  view.setPointerCapture(e.pointerId);
};
view.onpointermove = (e) => {
  if (!drag) return;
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
  const params = new URLSearchParams(location.hash.slice(1));
  if (tw && params.has("saved")) {
    location.reload();
    return;
  }
  search.value = params.get("q") || "";
  fav = params.has("favorites");
  access.value = params.get("access") || "";
  mode = ["tree", "guide"].includes(params.get("view"))
    ? params.get("view")
    : "graph";
  const g = groups.findIndex(([title]) => title === params.get("group"));
  cat = g < 0 ? null : g;
  topic =
    sources.find(
      (r) =>
        r.topic === params.get("topic") && (cat === null || r.group === cat),
    )?.topic || "";
  if (topic) cat = sources.find((r) => r.topic === topic).group;
  const tool = byId.get(params.get("tool"));
  browse();
  if (tool) show(tool);
}
restore();
window.addEventListener("hashchange", restore);

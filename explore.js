const { groups, sources, links } = JSON.parse($("#records").textContent);
const byId = new Map(sources.map((r) => [r.id, r]));
const tw = document.body.classList.contains("taiwan");
const search = $("#query"),
  world = $("#world"),
  view = $("#viewport"),
  detail = $("#detail");
const stacked = matchMedia("(max-width: 960px)");
const compact = matchMedia("(max-width: 760px)");
const cells = all("article");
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
search.value = boot.get("q") || "";
const address = (r) => new URL(r.url).href;
const name = (r) => (r.group < 6 ? r.name : r.short);
const liked = (r) => saved.has(address(r));
const aliases = {
  公司登記: "商工登記",
  衛星圖: "衛星",
  地理位置: "地理定位",
  地圖定位: "地理定位",
  台灣: "臺灣",
  照片: "圖片",
  房屋價格: "房價",
  圖片: "影像",
};
const related = (r) =>
  links
    .filter(([a, b]) => a === r.id || b === r.id)
    .map(([a, b, why]) => ({ r: byId.get(a === r.id ? b : a), why }));
const groupName = (g) => groups[g][0];
const fulltext = (r) =>
  [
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
let fav = false,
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
function filter() {
  const q = search.value.trim().toLowerCase();
  const words = q.split(/\s+/);
  results = sources.filter((r) => {
    if (cat !== null && r.group !== cat) return false;
    if (fav && !liked(r)) return false;
    if (!q && !fav && cat === null && r.group >= 6 !== tw) return false;
    const text = fulltext(r);
    return words.every(
      (w) => text.includes(w) || (aliases[w] && text.includes(aliases[w])),
    );
  });
  cells.forEach((c) => {
    const r = byId.get(c.dataset.id);
    c.hidden = !results.includes(r);
    c.querySelector(".star").setAttribute("aria-pressed", liked(r));
  });
  $("#workspace").classList.toggle("filtered", !!q || fav || cat !== null);
  $("#list").scrollTop = 0;
  $("#result").textContent =
    (cat !== null
      ? groupName(cat)
      : fav
        ? "我的收藏"
        : q
          ? "搜尋結果"
          : "全部資源") +
    " · " +
    results.length;
  $("#reset").hidden = !(cat !== null || q || fav);
  $("#favs").setAttribute("aria-pressed", fav);
  $(".tabs").classList.toggle("filtering", fav || !!q);
  $("#empty").hidden = !!results.length;
  $("#empty").textContent =
    fav && !saved.size
      ? "點一下資源旁的書籤，就可以加入收藏。"
      : "找不到符合的資源，試試其他關鍵字。";
}
function browse() {
  selected = null;
  trail = [];
  detail.hidden = true;
  $("#shelf").hidden = false;
  filter();
  draw();
}
function reset() {
  search.value = "";
  cat = null;
  fav = false;
  if (location.hash)
    history.replaceState(null, "", location.pathname + location.search);
  browse();
}
function focusGroup(g) {
  cat = g;
  browse();
  revealSearch();
}
function show(r, push = true) {
  if (push && selected) trail.push(selected);
  selected = r;
  $("#shelf").hidden = true;
  detail.hidden = false;
  detail.scrollTop = 0;
  const [category, , tone] = groups[r.group];
  detail.innerHTML = `<button class="goBack">${icon("back")}返回${trail.length ? "上一筆" : "目錄"}</button>
 <div class="itemHead ${tone}"><span class="tile">${icon(r.icon)}</span>${category}
 <button class="star" aria-label="收藏這筆資源" aria-pressed="${liked(r)}">${icon("bookmark")}</button></div>
 <h2>${r.name}</h2><strong>${r.task}</strong><p>${r.tip}</p>
 <a class="primary" href="${r.url}" target="_blank" rel="noopener noreferrer">前往網站</a>
 <h3>可交叉查證的來源</h3>
 ${related(r)
   .map(
     ({ r: x, why }) =>
       `<button class="related" data-id="${x.id}"><span>${name(x)}<small>${why}</small></span>${icon("next")}</button>`,
   )
   .join("")}`;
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
    draw();
  } else if (cat !== null) {
    cat = null;
    browse();
  } else reset();
}
$("#back").onclick = back;
$("#reset").onclick = reset;
$("#favs").onclick = () => {
  if (location.hash)
    history.replaceState(null, "", location.pathname + location.search);
  fav = !fav;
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
  cat = null;
  fav = false;
  browse();
}
search.oninput = () => {
  if (location.hash)
    history.replaceState(null, "", location.pathname + location.search);
  query();
};
$("#search").onsubmit = (e) => {
  e.preventDefault();
  search.blur();
  query();
  const q = search.value.trim();
  history.replaceState(
    null,
    "",
    location.pathname +
      location.search +
      (q ? "#q=" + encodeURIComponent(q) : ""),
  );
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
          [32, 39],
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
const label = (r) => (compact.matches ? r.short : name(r));
function draw() {
  fit();
  world.classList.toggle(
    "dense",
    selected
      ? related(selected).length > 6
      : new Set(results.map((r) => r.group)).size > 6,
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
  const searching = fav || !!search.value.trim();
  $("#back").hidden = !selected && cat === null && !searching;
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
  } else if (cat !== null || (searching && results.length <= 6)) {
    const coords = spokes(results.length);
    node(
      center,
      cat !== null ? groupName(cat) : fav ? "我的收藏" : "搜尋結果",
      "core hub " + groups[cat ?? 0][2],
      back,
      "返回",
    );
    results.forEach((r, i) => {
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
      '<img alt="" src="mark.svg"><b>' + root + "</b>",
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
        icon(ico) + "<b>" + label + "</b>",
        "hub " + tone,
        () => focusGroup(g),
        label + " · " + members.length,
      );
      if (compact.matches || searching || members.length > 5) return;
      const coords = leaves(i, members.length);
      members.forEach((r, j) => {
        branch(pos, coords[j], g);
        node(
          coords[j],
          "<i></i>" + r.short,
          "leaf " + tone,
          () => show(r),
          r.task,
        );
      });
    });
    hint.textContent = "點選分類或資源探索關聯";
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
browse();
// Arriving from the legacy domain or a shared search can be a fragment-only navigation.
window.addEventListener("hashchange", () => {
  const params = new URLSearchParams(location.hash.slice(1));
  if (tw && params.has("saved")) {
    location.reload();
    return;
  }
  search.value = params.get("q") || "";
  query();
});

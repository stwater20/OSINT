(() => {
  const {
    S,
    N,
    topics,
    groups,
    placeLinks,
    t,
    el,
    qa,
    esc,
    fmt,
    compact,
    params,
    sync,
    select,
    opts,
    read,
    dataOptions,
    spark,
    share,
    source,
    fail,
    en,
  } = window.instruments;
  const valid = (k) => Object.hasOwn(S, k);
  const button = (id, label) => `<button id="${id}">${label}</button>`;
  const save = (id, data) => {
    try {
      localStorage.setItem("stats-v1-" + id, JSON.stringify(data));
      return true;
    } catch {
      return false;
    }
  };
  const restore = (id, init) => {
    try {
      return JSON.parse(localStorage.getItem("stats-v1-" + id)) ?? init;
    } catch {
      return init;
    }
  };
  const array = (a) => (Array.isArray(a) ? a : []);
  const areas = (obj) =>
    Object.keys(obj)
      .map((k) => [k, N[k] || k])
      .sort((a, b) => a[1].localeCompare(b[1], en ? "en" : "zh-Hant"));
  const link = (k, place) =>
    S[k].href + "#APlace=" + encodeURIComponent(place || S[k].place);
  const board = el("dashboard"),
    graph = el("network"),
    audit = el("audit");
  if (board) {
    window.addEventListener("hashchange", () => location.reload());
    const model = (k, place = "", span = 1, from = "", to = "") => ({
      k,
      place,
      span: span == 2 ? 2 : 1,
      from,
      to,
    });
    const shared = params.has("items"),
      inc = params.get("add");
    let cards = (
      shared
        ? params
            .get("items")
            .split(",")
            .map((token) => model(...token.split("~")))
        : array(
            restore(
              "board",
              ["tw-real-wage", "tw-house-price", "tw-cpi", "tw-fraud"].map(
                (k) => model(k),
              ),
            ),
          )
    )
      .filter((c) => c && valid(c.k))
      .slice(0, 18);
    if (
      valid(inc) &&
      !cards.some((c) => c.k === inc && c.place === params.get("area")) &&
      cards.length < 18
    )
      cards.unshift(model(inc, params.get("area") || ""));
    board.insertAdjacentHTML(
      "beforeend",
      `<div class="labhead">${select("entry", t("選擇指標", "Choose indicator"), dataOptions, "tw-births")}<div class="choices">${button("append", t("加入", "Add"))}${button("send", t("分享這組圖表", "Share layout"))}${button("paper", t("列印或存 PDF", "Print or save PDF"))}</div></div>
 <p>${t("拖曳卡片或使用移動鍵。分享連結包含所選的指標、地區、期間與卡片寬度。", "Drag a card or use its move controls. Shared links contain indicators, locations, dates and card widths.")}</p>
 ${shared ? `<p id="readOnly" class="readingLab">${t("目前是分享預覽。套用後會取代本機的圖表排列。", "Shared preview. Applying replaces your local layout.")} <button class="pill" id="adopt">${t("套用排列", "Apply layout")}</button></p>` : ""}
 <div id="boardStatus" role="status"></div><div id="myGrid"></div>`,
    );
    let preview = shared,
      epoch = 0,
      drag = -1;
    const status = el("boardStatus"),
      grid = el("myGrid");
    function store() {
      if (preview) return;
      if (!save("board", cards))
        status.textContent = t(
          "無法寫入瀏覽器，請複製分享連結。",
          "Storage unavailable. Copy a link instead.",
        );
      if (location.hash) history.replaceState(null, "", location.pathname);
      setLanguageLink("");
    }
    function move(i, j) {
      if (i === j || i < 0 || j < 0 || j >= cards.length) return;
      cards.splice(j, 0, ...cards.splice(i, 1));
      draw();
    }
    function draw() {
      const version = ++epoch;
      store();
      grid.replaceChildren();
      el("append").disabled = cards.length >= 18;
      el("send").disabled = !cards.length;
      if (!cards.length)
        grid.textContent = t(
          "選一個指標，開始建立儀表板。",
          "Add your first indicator above.",
        );
      cards.forEach((card, i) => {
        const box = document.createElement("section"),
          { k } = card,
          r = S[k];
        box.className = "widget span" + card.span;
        box.draggable = true;
        grid.append(box);
        box.ondragstart = (e) => {
          drag = i;
          e.dataTransfer.setData("text/plain", String(i));
        };
        box.ondragend = () => (drag = -1);
        box.ondragover = (e) => e.preventDefault();
        box.ondrop = (e) => {
          e.preventDefault();
          move(drag, i);
          drag = -1;
        };
        function render(obj) {
          if (epoch !== version) return;
          const place = Object.hasOwn(obj, card.place) ? card.place : r.place,
            entries = Object.entries(obj[place]),
            dates = entries.map(([d]) => [d, d]);
          let rows = entries.filter(
            ([d]) =>
              (!card.from || d >= card.from) && (!card.to || d <= card.to),
          );
          if (!rows.length) {
            card.from = card.to = "";
            rows = entries;
          }
          const [date, value] = rows.at(-1),
            updates =
              !!restore("seen", {})[k] && restore("seen", {})[k] < r.date;
          box.innerHTML = `<small>${r.area} · ${esc(N[place])} · ${date} ${updates ? t("有更新", "Updated") : ""}</small><a href="${link(k, place)}"><h3>${esc(r.title)}</h3></a>
 <b>${fmt(value)} <small>${r.unit}</small></b>${spark(rows.map((x) => x[1]))}
 <small>${rows[0][0]} – ${date} · ${r.source} · ${t("更新", "Updated")} ${r.date}</small>
 <div class="widgetControls">${Object.keys(obj).length > 1 ? select("where" + i, t("地區", "Area"), areas(obj), place) : ""}
 ${select("start" + i, t("起點", "Start"), dates, rows[0][0])}${select("end" + i, t("終點", "End"), [["", t("最新", "Latest")], ...dates], card.to)}</div>
 <div class="choices">${button("up" + i, "←") + button("down" + i, "→") + button("resize" + i, card.span === 1 ? t("放寬", "Expand") : t("縮小", "Shrink")) + button("remove" + i, t("移除", "Remove"))}</div>`;
          if (el("where" + i))
            el("where" + i).onchange = (e) => {
              card.place = e.target.value;
              card.to = card.from = "";
              render(obj);
              store();
            };
          for (const [id, field] of [
            ["start", "from"],
            ["end", "to"],
          ])
            el(id + i).onchange = (e) => {
              card[field] = e.target.value;
              if (card.to && card.to < card.from)
                card.to = card.from = e.target.value;
              render(obj);
              store();
            };
          for (const [id, j, label] of [
            ["up", i - 1, t("往前移", "Move earlier")],
            ["down", i + 1, t("往後移", "Move later")],
          ]) {
            el(id + i).disabled = j < 0 || j >= cards.length;
            el(id + i).setAttribute("aria-label", label);
            el(id + i).onclick = () => move(i, j);
          }
          el("resize" + i).onclick = () => {
            card.span = 3 - card.span;
            draw();
          };
          el("remove" + i).onclick = () => {
            cards.splice(i, 1);
            draw();
          };
        }
        read(k)
          .then(render)
          .catch(() => fail(box));
      });
    }
    if (shared)
      el("adopt").onclick = () => {
        preview = false;
        el("readOnly").remove();
        store();
      };
    el("append").onclick = () => {
      cards.push(model(el("entry").value));
      draw();
      grid.lastElementChild.scrollIntoView({ block: "center" });
    };
    el("send").onclick = () => {
      const url = new URL(location.href);
      url.hash = new URLSearchParams({
        items: cards
          .map(({ k, place, span, from, to }) =>
            [k, place, span, from, to].join("~"),
          )
          .join(","),
      });
      share(url.href, status);
    };
    el("paper").onclick = () => window.print();
    draw();
    if (!shared) {
      const seen = restore("seen", {});
      const n = cards.filter(({ k }) => seen[k] && seen[k] < S[k].date).length;
      if (n)
        status.textContent = t(
          `${n} 張圖有新資料。`,
          `${n} cards have new data.`,
        );
      window.addEventListener("pagehide", () =>
        save("seen", {
          ...seen,
          ...Object.fromEntries(cards.map(({ k }) => [k, S[k].date])),
        }),
      );
    }
  }
  if (graph) {
    const first = params.get("focus"),
      root = valid(first) ? first : "tw-house-price";
    const neighbors = new Map();
    const join = (a, b) => {
      if (a === b) return;
      for (const [k, v] of [
        [a, b],
        [b, a],
      ]) {
        if (!neighbors.has(k)) neighbors.set(k, new Set());
        neighbors.get(k).add(v);
      }
    };
    const label = (k) =>
      valid(k)
        ? S[k].area + " · " + S[k].title
        : k === "index"
          ? t("全部主題", "All topics")
          : topics[k];
    for (const { keys } of groups)
      keys.slice(1).forEach((k) => join(keys[0], k));
    for (const ks of [
      "house-price affordability mortgage rent wage permits completions",
      "wage real-wage disposable minimum inflation",
      "population migration births deaths elderly",
      "fraud annual-crime blocked loss",
      "house-price population",
    ]) {
      const [k, ...rest] = ks.split(" ");
      rest.forEach((x) => join("tw-" + k, "tw-" + x));
    }
    for (const [k, d] of Object.entries(S)) {
      join(k, d.topic);
      join("index", d.topic);
    }
    const pins = new Set(array(restore("pins", [])).filter(valid));
    let focus = root,
      trail = [root],
      tree = new Map([[root, null]]),
      open = new Set(),
      path = [];
    const graphValid = (k) => neighbors.has(k);
    const children = (k) =>
      [...neighbors.get(k)].sort((a, b) => Number(valid(a)) - Number(valid(b)));
    const expand = (k) => {
      open.add(k);
      for (const id of children(k).slice(0, 6))
        if (!tree.has(id)) tree.set(id, k);
    };
    expand(root);
    graph.innerHTML = `<div class="pair">${select("startNode", t("查詢起點", "Starting node"), dataOptions, root)}${select("destNode", t("想連到哪個指標？", "Destination"), dataOptions, "tw-real-wage")}</div><div class="choices">${button("routeNode", t("找關聯路徑", "Find a path"))}${button("backNode", t("上一步", "Back"))}${button("pinNode", t("固定", "Pin"))}${button("resetNode", t("從選取點重畫", "Restart here"))}</div><div id="routeHint"></div>
 <div id="pinTray" class="choices"></div><div id="treeWindow"><div id="treePlot"></div></div>
 <div id="nodeDetail" class="readingLab"></div><div class="choices" id="otherNodes"></div>
 <small>${t("連線表示同一議題、分類或可接著核對的數字，不代表因果。固定的指標與最近探索紀錄只留在本機。", "Edges show shared topics and follow-up questions, not causation. Pins and recent visits stay on this device.")}</small><h3>${t("最近探索", "Recent visits")}</h3><div id="past" class="choices"></div>`;
    const chip = (k) => `<button data-jump="${k}">${esc(label(k))}</button>`;
    function follow(k, previous = false) {
      if (!graphValid(k)) return;
      if (!tree.has(k)) tree.set(k, neighbors.get(focus).has(k) ? focus : null);
      focus = k;
      if (!previous && trail.at(-1) !== k) trail.push(k);
      if (!open.has(k)) expand(k);
      if (valid(k)) {
        el("startNode").value = k;
        save(
          "past",
          [
            k,
            ...array(restore("past", [])).filter((x) => valid(x) && x !== k),
          ].slice(0, 14),
        );
      }
      draw();
    }
    function draw() {
      const plot = el("treePlot"),
        w = Math.min(219, Math.floor((el("treeWindow").clientWidth - 18) / 2)),
        gap = Math.min(41, 0.23 * w),
        h = 70,
        coords = new Map(),
        edges = [],
        html = [];
      let y = 0,
        depth = 0;
      const visit = (k, x) => {
        depth = Math.max(x, depth);
        const kids = [...tree].filter(([, p]) => p === k).map((x) => x[0]);
        const pos = kids.map((c) => visit(c, x + 1)),
          top = pos.length ? (pos[0] + pos.at(-1)) / 2 : y++;
        coords.set(k, [x * w + 9, top * h + 16]);
        for (const c of kids) edges.push([k, c]);
        return top;
      };
      for (const [k, p] of tree) if (!p) visit(k, 0);
      const width = (depth + 1) * w + 18 - gap,
        height = y * h + 30;
      plot.style.width = width + "px";
      plot.style.height = height + "px";
      const pathEdges = edges
        .map(([a, b]) => {
          const [x, y] = coords.get(a),
            [u, v] = coords.get(b);
          return `<path d="M${x + w - gap} ${y + 26}C${x + w - gap / 2} ${y + 26} ${u - gap / 2} ${v + 26} ${u} ${v + 26}" fill="none" stroke="${path.includes(a) && path.includes(b) ? "#e9873b" : "#68aecb"}" stroke-width="2"/>`;
        })
        .join("");
      plot.innerHTML =
        `<svg width="${width}" height="${height}">${pathEdges}</svg>` +
        [...coords]
          .map(
            ([k, [x, y]]) =>
              `<button data-jump="${k}" class="${focus === k ? "on" : path.includes(k) ? "path" : ""}" style="width:${w - gap}px;left:${x}px;top:${y}px" title="${esc(label(k))}">${pins.has(k) ? "★ " : ""}${esc(label(k))}</button>`,
          )
          .join("");
      let current = focus,
        crumbs = [];
      while (current) {
        crumbs.unshift(current);
        current = tree.get(current);
      }
      el("routeHint").innerHTML =
        `<div class="choices">${(path.length ? path : crumbs).map(chip).join(" → ")}</div>`;
      el("pinTray").innerHTML = [...pins].map(chip).join("");
      el("past").innerHTML = array(restore("past", []))
        .filter(valid)
        .map(chip)
        .join("");
      const d = S[focus];
      el("nodeDetail").innerHTML = d
        ? source(focus) +
          `<div class="choices"><a href="dashboard.html#add=${focus}">${t("加入儀表板", "Add to dashboard")}</a><a href="compare.html#A=${focus}&B=${el("destNode").value}">${t("和終點比較", "Compare with destination")}</a>${groups
            .filter((g) => g.keys.includes(focus))
            .map((g) => `<a href="stories/${g.slug}.html">${g.name}</a>`)
            .join("")}</div>`
        : label(focus);
      const rest = children(focus).filter((k) => !tree.has(k));
      el("otherNodes").innerHTML = rest.length
        ? `<span>${t("還可加入", "More branches")}</span>` +
          rest.map(chip).join("")
        : "";
      el("pinNode").disabled = !d;
      el("pinNode").textContent = pins.has(focus)
        ? t("解除固定", "Unpin")
        : t("固定節點", "Pin node");
      el("backNode").disabled = trail.length <= 1;
      qa("[data-jump]", graph).forEach(
        (b) =>
          (b.onclick = () => {
            path = [];
            follow(b.dataset.jump);
          }),
      );
      const win = el("treeWindow"),
        [x, top] = coords.get(focus);
      win.scrollTo({
        left: Math.max(0, x - win.clientWidth * 0.35),
        top: Math.max(0, top - win.clientHeight / 2 + 30),
      });
      sync({ focus: el("startNode").value });
    }
    el("pinNode").onclick = () => {
      if (pins.has(focus)) pins.delete(focus);
      else pins.add(focus);
      save("pins", [...pins]);
      draw();
    };
    el("backNode").onclick = () => {
      path = [];
      trail.pop();
      follow(trail.at(-1), true);
    };
    el("startNode").onchange = (e) => {
      path = [];
      follow(e.target.value);
    };
    el("destNode").onchange = () => {
      path = [];
      draw();
    };
    el("resetNode").onclick = () => {
      path = [];
      tree = new Map([[focus, null]]);
      open.clear();
      trail = [focus];
      follow(focus);
    };
    el("routeNode").onclick = () => {
      const first = el("startNode").value,
        target = el("destNode").value,
        queue = [[first]],
        seen = new Set([first]);
      while (queue.length) {
        let p = queue.shift(),
          end = p.at(-1);
        if (end === target) {
          path = p;
          break;
        }
        for (const n of neighbors.get(end))
          if (!seen.has(n)) {
            seen.add(n);
            queue.push([...p, n]);
          }
      }
      path.forEach((k, i) => {
        if (!tree.has(k)) tree.set(k, path[i - 1] || null);
      });
      follow(first);
    };
    window.addEventListener("resize", draw);
    follow(root);
  }
  if (audit) {
    let epoch = 0;
    const key = valid(params.get("key")) ? params.get("key") : "tw-wage";
    audit.innerHTML = `<div class="pair">${select("auditKey", t("指標", "Indicator"), dataOptions, key)}${select("auditPlace", t("範圍", "Place"), [])}</div><div class="pair">${select("auditFrom", t("從", "Start"), [])}${select("auditTo", t("到", "End"), [])}</div><div class="choices"><button id="decade">${t("近十年", "Last decade")}</button><button id="fullSpan">${t("完整期間", "All dates")}</button>${button("pngCard", t("下載查證圖卡 PNG", "Save PNG"))}${button("shareAudit", t("複製連結", "Copy link"))}</div><p id="copiedAudit" role="status"></p>
 <div id="auditCard"></div><div id="adjustedValue" hidden></div><div id="alternates"></div><section><h2>${t("百分比還是百分點？", "Percent or percentage points?")}</h2><div class="pair"><label>${t("原比例", "Before")} (%)<input type="number" value="10" id="pOld"></label><label>${t("新比例", "After")} (%)<input type="number" value="15" id="pNew"></label></div><div class="readingLab" id="percentFact"></div>
 <h2>${t("平均數和中位數", "Mean and median")}</h2><label>${t("貼上數字，以空格或換行隔開", "Enter numbers separated by spaces")}<textarea id="numbers">38 39 41 44 150</textarea></label><p class="readingLab" id="distribution"></p><a href="verify.html">${t("再查通膨、每人金額與截斷座標軸", "Check purchasing power, per-capita figures and truncated axes")}</a></section>`;
    const f = el("auditFrom"),
      to = el("auditTo"),
      where = el("auditPlace"),
      kSelect = el("auditKey"),
      pct = (x, y) =>
        x > 0
          ? fmt((100 * (y - x)) / x) + "%"
          : t("起點不為正，略過百分比", "Nonpositive baseline");
    function stats() {
      const x = el("pOld").valueAsNumber,
        y = el("pNew").valueAsNumber;
      el("percentFact").textContent =
        x >= 0 && x <= 100 && y >= 0 && y <= 100
          ? fmt(y - x) +
            t(" 個百分點，相對變化 ", " percentage points. Relative change ") +
            pct(x, y)
          : t("請輸入 0 到 100。", "Enter 0 to 100.");
      const values = el("numbers")
          .value.trim()
          .split(/[\s,、，]+/)
          .filter(Boolean)
          .map(Number)
          .sort((a, b) => a - b),
        n = values.length;
      el("distribution").textContent =
        n && values.every(Number.isFinite)
          ? t("平均 ", "Mean ") +
            fmt(values.reduce((a, b) => a + b) / n) +
            t(" · 中位數 ", " · Median ") +
            fmt(
              (values[Math.floor((n - 1) / 2)] + values[Math.floor(n / 2)]) / 2,
            )
          : t("請輸入數字。", "Enter numbers.");
    }
    stats();
    for (const id of ["pOld", "pNew", "numbers"]) el(id).oninput = stats;
    async function load(first) {
      const job = ++epoch,
        k = kSelect.value,
        r = S[k],
        raw = await read(k);
      if (job !== epoch) return;
      let area = first ? params.get("area") : where.value;
      if (!Object.hasOwn(raw, area)) area = r.place;
      const priceCheck = ["tw-wage", "tw-minimum", "tw-hourly"].includes(k);
      const perPopulation =
        [
          "tw-crime",
          "tw-fraud",
          "tw-births",
          "tw-deaths",
          "tw-disputes",
          "tw-annual-crime",
          "tw-theft",
          "tw-violent",
          "tw-judicial-filed",
          "tw-judicial-closed",
          "tw-crashes",
          "tw-road-deaths",
          "tw-injuries",
        ].includes(k) && ["全台", "TWN"].includes(area);
      const adjustmentKey = priceCheck
        ? "tw-cpi"
        : perPopulation
          ? "tw-population"
          : null;
      const denominators = adjustmentKey
        ? (await read(adjustmentKey).catch(() => ({}))).TWN
        : null;
      if (job !== epoch) return;
      where.innerHTML = opts(areas(raw), area);
      const data = raw[area],
        dates = Object.keys(data),
        choices = dates.map((d) => [d, d]),
        last = dates.at(-1);
      const decade = (d) =>
        dates.find((a) => a >= String(+d.slice(0, 4) - 10) + d.slice(4)) ||
        dates[0];
      f.innerHTML = opts(
        choices,
        first && dates.includes(params.get("from"))
          ? params.get("from")
          : decade(last),
      );
      to.innerHTML = opts(
        choices,
        first && dates.includes(params.get("to")) ? params.get("to") : last,
      );
      function draw() {
        if (f.value > to.value) f.value = dates[0];
        const a = f.value,
          b = to.value,
          x = data[a],
          y = data[b],
          series = dates.filter((d) => d >= a && d <= b),
          arr = series.map((d) => data[d]);
        const alt = dates.filter((d) => d < b),
          start = alt.filter(
            (d) => Math.sign(y - data[d]) * Math.sign(y - x) < 0,
          ),
          prior = alt.filter((d) => d.endsWith(b.slice(4)));
        const definition =
          r.unit === "%" ? t("個百分點", "percentage points") : r.unit;
        const value = `${fmt(x)} → ${fmt(y)} ${r.unit}`,
          delta = fmt(y - x) + " " + definition + " · " + pct(x, y);
        const warning =
          series.length < 2
            ? t(
                "僅有一期，無法判斷變化。",
                "A single observation cannot show a change.",
              )
            : start.length
              ? t(
                  `若從 ${start.at(-1)} 開始，方向會相反。`,
                  `Starting in ${start.at(-1)} reverses the direction.`,
                )
              : t(
                  "可比較其他起點，確認數字對期間是否敏感。",
                  "Compare other starting dates to test sensitivity.",
                );
        el("auditCard").innerHTML =
          `<div class="auditInner"><small>${N[area]} · ${a} – ${b} · ${series.length} ${t("期", "periods")}</small><h2>${esc(r.title)}</h2><b>${value}</b>${series.length > 1 ? `<p>${delta}</p>` : ""}${spark(arr)}<p>${warning}</p>${source(k)}</div>`;
        const extra = el("adjustedValue");
        extra.hidden = true;
        if (denominators && a !== b) {
          const term = (d) =>
            d.length === 4 ? d + (priceCheck ? "-01" : "-12") : d;
          const left = denominators[term(a)],
            right = denominators[term(b)];
          if (left && right) {
            const startVal = (x * (priceCheck ? 100 : 100000)) / left,
              endVal = (y * (priceCheck ? 100 : 100000)) / right;
            const name = priceCheck
              ? t("扣除物價變化後", "After inflation")
              : t("換算每十萬人", "Per 100,000 people");
            const info = priceCheck
              ? t(
                  "以當月 CPI 換算基期購買力，最低工資採一月。",
                  "CPI at each date, using January for minimum pay.",
                )
              : t(
                  "採當月底戶籍人口。年度資料採年底人口，與官方年中人口計算的發生率可能不同。",
                  "Uses end-of-month or December registration counts. Official rates may use midyear populations.",
                );
            extra.innerHTML =
              "<h3>" +
              name +
              "</h3><b>" +
              fmt(startVal) +
              " → " +
              fmt(endVal) +
              " · " +
              pct(startVal, endVal) +
              "</b><p>" +
              info +
              "</p>" +
              source(adjustmentKey);
            extra.hidden = false;
          }
        }
        const bases = [
          ...new Set([alt[0], decade(b), prior.at(-1), start.at(-1), a]),
        ].filter((d) => d && d < b);
        el("alternates").innerHTML =
          `<div class="choices">${bases.map((d) => `<button data-from="${d}">${d} → ${b}　${pct(data[d], y)}</button>`).join("")}</div><p>${t("同一期末，逐一改變起點。短期波動和季節都可能影響結果。", "The end date stays fixed. Short-term changes and seasonal patterns can affect comparisons.")}</p>`;
        qa("[data-from]").forEach(
          (c) =>
            (c.onclick = () => {
              f.value = c.dataset.from;
              draw();
            }),
        );
        sync({ key: k, area, from: a, to: b });
        el("pngCard").onclick = () => {
          const canvas = document.createElement("canvas");
          canvas.width = 1400;
          canvas.height = 850;
          const ctx = canvas.getContext("2d"),
            gradient = ctx.createLinearGradient(0, 0, 1400, 850);
          gradient.addColorStop(0, "#e5f4ff");
          gradient.addColorStop(1, "#e5fbf2");
          ctx.fillStyle = gradient;
          ctx.fillRect(0, 0, 1400, 850);
          function text(y, s, size = 30, color = "#153c58") {
            ctx.fillStyle = color;
            ctx.font = "600 " + size + "px system-ui";
            ctx.fillText(s, 65, y, 1265);
          }
          text(
            74,
            "OSINT Lab    /    " + N[area] + "   ·   " + a + " — " + b,
            29,
            "#087c90",
          );
          text(164, r.title, 52);
          text(241, value, 42);
          if (arr.length > 1) text(302, delta, 34);
          const lo = Math.min(...arr),
            hi = Math.max(...arr);
          if (arr.length > 1) {
            ctx.beginPath();
            arr.forEach((v, i) =>
              ctx.lineTo(
                76 + (i * 1240) / (arr.length - 1),
                552 - (184 * (v - lo)) / (hi - lo || 1),
              ),
            );
            ctx.strokeStyle = "#0789a2";
            ctx.lineWidth = 5;
            ctx.stroke();
            text(350, "Max " + fmt(hi), 23);
            text(592, "Min " + fmt(lo), 23);
          }
          text(654, warning, 28);
          text(715, r.source + " · " + r.url, 23);
          text(775, location.href, 21);
          const aTag = document.createElement("a");
          aTag.download = k + ".png";
          aTag.href = canvas.toDataURL("image/png");
          aTag.click();
        };
      }
      f.onchange = to.onchange = draw;
      el("decade").onclick = () => {
        f.value = decade(to.value);
        draw();
      };
      el("fullSpan").onclick = () => {
        f.value = dates[0];
        to.value = last;
        draw();
      };
      draw();
    }
    el("shareAudit").onclick = () => share(location.href, el("copiedAudit"));
    where.onchange = kSelect.onchange = () =>
      load(false).catch(() => fail(el("auditCard")));
    load(true).catch(() => fail(el("auditCard")));
  }
})();
